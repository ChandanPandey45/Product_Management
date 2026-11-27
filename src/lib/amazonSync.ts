import { prisma } from '@/lib/prisma';
import { parseCsv } from '@/lib/csv';

export interface AmazonOrder {
  orderId: string;
  date: string; // YYYY-MM-DD ('' if unknown)
  total: number;
  items: string;
  status: string;
  url: string;
}

export function parseAmazonCsv(content: string): AmazonOrder[] {
  return parseCsv(content).map(row => {
    return {
      orderId: row['Order ID'] || '',
      date: row['Date'] || '',
      total: Number(row['Total']) || 0,
      items: row['Items'] || 'Amazon order',
      status: row['Status'] || '',
      url: row['URL'] || '',
    };
  }).filter(o => o.orderId);
}

export function inRange(o: AmazonOrder, from: string, to: string) {
  if (!o.date) return !from && !to;
  return (!from || o.date >= from) && (!to || o.date <= to);
}

const CATEGORY_RULES: [RegExp, string][] = [
  [/laptop|mouse|keyboard|cable|charger|usb|hdmi|monitor|router|adapter|headphone|webcam|pen ?drive|ssd|printer cartridge|toner|ink/i, 'Electronics & IT'],
  [/chair|table|desk|shelf|cabinet|organizer|furniture/i, 'Furniture & Breakroom'],
  [/detergent|cleaner|mop|broom|sanitizer|tissue|garbage|dustbin|phenyl|freshener|soap|wipes/i, 'Cleaning & Housekeeping'],
  [/tea|coffee|snack|biscuit|sugar|water bottle|mug|cup|kettle|dispenser/i, 'Pantry & Beverages'],
  [/bulb|plug|extension|tool|tape|drill|battery|screw|light/i, 'Utilities & Maintenance'],
];

export function guessCategory(items: string) {
  for (const [re, cat] of CATEGORY_RULES) if (re.test(items)) return cat;
  return 'Stationery & Paper';
}

/** Which of these Amazon order ids already have a ledger row. */
export async function savedAmazonIds(orderIds: string[]) {
  if (!orderIds.length) return new Set<string>();
  const found = await prisma.transaction.findMany({
    where: { OR: [{ refId: { in: orderIds.map(id => `AMZ-${id}`) } }, { invoiceNo: { in: orderIds } }] },
    select: { refId: true, invoiceNo: true },
  });
  return new Set(found.flatMap(t => [t.refId.replace(/^AMZ-/, ''), t.invoiceNo || '']));
}

/**
 * Saves only the orders the database does not have yet, past or new, under an
 * "Amazon Business" vendor. Saved rows are never updated or deleted.
 */
export async function addNewAmazonOrders(orders: AmazonOrder[], from = '', to = '') {
  if (orders.some(o => !o.orderId || !o.date || !Number.isFinite(o.total) || o.total <= 0 || !inRange(o, from, to))) {
    throw new Error('Amazon extraction contains an invalid order or an order outside the selected range.');
  }
  const saved = await savedAmazonIds(orders.map(o => o.orderId));
  const rows = orders.filter(o => !saved.has(o.orderId));
  if (!rows.length) return { inserted: 0, unchanged: orders.length };

  const vendor =
    (await prisma.vendor.findFirst({ where: { name: { contains: 'Amazon' } } })) ||
    (await prisma.vendor.create({
      data: { name: 'Amazon Business', contactPerson: 'Customer Service', phone: '', email: '', gstin: '', category: 'Stationery & Paper' },
    }));

  const ins = await prisma.transaction.createMany({
    skipDuplicates: true, // refId is unique, so a repeated order can never be saved twice
    data: rows.map(o => {
      const parts = o.items.split(' | ');
      return {
        refId: `AMZ-${o.orderId}`,
        type: 'EXPENSE',
        title: `Amazon: ${parts[0].slice(0, 70)}${parts.length > 1 ? ` +${parts.length - 1} more` : ''}`,
        category: guessCategory(o.items),
        vendorId: vendor.id,
        vendorName: vendor.name,
        amount: o.total,
        paidAmount: o.total,
        status: 'PAID',
        paymentMode: 'CREDIT_CARD',
        date: o.date,
        invoiceNo: o.orderId,
        notes: `Auto-synced from Amazon Business. Status: ${o.status || 'N/A'}. Items: ${o.items}`.slice(0, 1000),
        gstAmount: 0,
      };
    }),
  });
  return { inserted: ins.count, unchanged: orders.length - ins.count };
}
