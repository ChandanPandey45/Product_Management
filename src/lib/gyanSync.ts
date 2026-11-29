import { prisma } from '@/lib/prisma';
import { GYAN_VENDOR, gyanRef, type GyanDay } from '@/lib/gyan';

/**
 * Saves only the delivery days the ledger does not have yet. Saved rows are never updated or
 * deleted.
 */
export async function addNewGyanDays(account: string, days: GyanDay[]) {
  const rows = days.map(d => ({ ...d, refId: gyanRef(account, d.date) }));
  const found = await prisma.transaction.findMany({
    where: { refId: { in: rows.map(r => r.refId) } },
    select: { refId: true },
  });
  const saved = new Set(found.map(t => t.refId));
  const fresh = rows.filter(r => !saved.has(r.refId));
  if (!fresh.length) return { inserted: 0, unchanged: rows.length };

  const vendor =
    (await prisma.vendor.findFirst({ where: { name: GYAN_VENDOR } })) ||
    (await prisma.vendor.create({
      data: { name: GYAN_VENDOR, contactPerson: 'Customer Service', phone: '', email: '', gstin: '', category: 'Pantry & Beverages' },
    }));

  const { count } = await prisma.transaction.createMany({
    skipDuplicates: true, // refId is unique, so a repeated day can never be saved twice
    data: fresh.map(r => {
      const parts = r.items.split(' | ');
      return {
        refId: r.refId,
        type: 'EXPENSE',
        title: `Gyan Fresh: ${parts[0].slice(0, 70)}${parts.length > 1 ? ` +${parts.length - 1} more` : ''}`,
        category: 'Pantry & Beverages',
        vendorId: vendor.id,
        vendorName: vendor.name,
        amount: r.total,
        paidAmount: r.total,
        status: 'PAID', // deliveries are paid from the prepaid Gyan wallet
        paymentMode: 'UPI',
        date: r.date,
        invoiceNo: r.refId,
        notes: `Auto-synced from Gyan Fresh. Items: ${r.items}`,
        gstAmount: 0,
      };
    }),
  });
  return { inserted: count, unchanged: rows.length - count };
}
