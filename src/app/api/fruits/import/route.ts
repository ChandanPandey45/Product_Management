import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { planFruitImport, prepareFruitImport } from '@/lib/fruitImport';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const days = prepareFruitImport(
      body && typeof body === 'object' && 'days' in body ? body.days : undefined
    );
    const result = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(1947218301)`;
      const existing = await tx.fruitLog.findMany({ include: { items: true } });
      const { newDays, matched } = planFruitImport(days, existing);
      const records = newDays.map(day => {
        const id = randomUUID();
        return { ...day, id, refId: `FRUIT-LOG-${id}` };
      });
      if (records.length) {
        await tx.fruitLog.createMany({
          data: records.map(({ id, date, dayOfWeek, dayTotal, paymentStatus }) =>
            ({ id, date, dayOfWeek, dayTotal, paymentStatus })),
        });
        await tx.fruitItem.createMany({
          data: records.flatMap(day => day.items.map(item => ({ ...item, fruitLogId: day.id }))),
        });
        await tx.transaction.createMany({
          data: records.map(day => {
            const summary = day.items.map(i => `${i.qty} ${i.unit} ${i.name}`).join(', ');
            return {
              refId: day.refId,
              type: 'EXPENSE',
              title: `Fruit Purchase (${day.date}): ${summary.slice(0, 60)}`,
              category: 'Pantry & Beverages',
              vendorName: 'Local Fruit Vendor',
              amount: day.dayTotal,
              paidAmount: day.paymentStatus === 'PAID' ? day.dayTotal : 0,
              status: day.paymentStatus,
              paymentMode: 'CASH',
              date: day.date,
              invoiceNo: null,
              notes: `Fruit Register entry. Status: ${day.paymentStatus}. Items: ${summary}`,
              gstAmount: 0,
            };
          }),
        });
      }
      const inserted = records.length
        ? await tx.fruitLog.findMany({ where: { id: { in: records.map(record => record.id) } }, include: { items: true } })
        : [];
      return { logs: [...matched, ...inserted], inserted: inserted.length, skipped: days.length - records.length };
    }, { maxWait: 20000, timeout: 60000 });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Fruit import failed.';
    console.error('Fruit import failed:', error);
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
