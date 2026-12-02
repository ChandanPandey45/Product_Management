import { NextResponse } from 'next/server';
import { prisma, withDbRetry } from '@/lib/prisma';

export async function GET() {
  try {
    const logs = await withDbRetry(() => prisma.fruitLog.findMany({
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    }));
    return NextResponse.json({ success: true, data: logs });
  } catch (error: any) {
    console.warn('DB read error for fruitLog:', error?.message);
    return NextResponse.json({ success: false, message: 'Failed to load fruit logs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { date, dayOfWeek, items, dayTotal, paymentStatus } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Items array is required' },
        { status: 400 }
      );
    }
    if (paymentStatus !== undefined && paymentStatus !== 'PAID' && paymentStatus !== 'PENDING') {
      return NextResponse.json({ success: false, message: 'Invalid payment status.' }, { status: 400 });
    }

    const calculatedTotal = dayTotal || items.reduce((s: number, i: any) => s + (Number(i.qty || 0) * Number(i.rate || 0)), 0);

    const fruitLogRecord = await prisma.$transaction(async db => {
      const log = await db.fruitLog.create({
        data: {
          date: date || new Date().toISOString().split('T')[0],
          dayOfWeek: dayOfWeek || null,
          dayTotal: calculatedTotal,
          paymentStatus: paymentStatus || 'PAID',
          items: {
            create: items.map((it: any) => ({
              name: it.name,
              qty: Number(it.qty || 1),
              unit: it.unit || 'Kg',
              rate: Number(it.rate || 0),
              total: Number(it.total || Number(it.qty || 1) * Number(it.rate || 0)),
            })),
          },
        },
        include: { items: true },
      });
      const summary = items.map((i: any) => `${i.qty} ${i.unit} ${i.name}`).join(', ');
      await db.transaction.create({
        data: {
          refId: `FRUIT-LOG-${log.id}`,
          type: 'EXPENSE',
          title: `Fruit Purchase (${date}): ${summary.slice(0, 60)}`,
          category: 'Pantry & Beverages',
          vendorName: 'Local Fruit Vendor',
          amount: calculatedTotal,
          paidAmount: (paymentStatus || 'PAID') === 'PAID' ? calculatedTotal : 0,
          status: paymentStatus || 'PAID',
          paymentMode: 'CASH',
          date: date || new Date().toISOString().split('T')[0],
          invoiceNo: `FRUIT-${Date.now().toString().slice(-6)}`,
          notes: `Fruit Register entry. Status: ${paymentStatus}. Items: ${summary}`,
          gstAmount: 0,
        },
      });
      return log;
    });

    return NextResponse.json({
      success: true,
      message: 'Fruit purchase logged to SQL Database successfully',
      data: fruitLogRecord,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to save fruit log' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || !('ids' in body) || !('paymentStatus' in body) ||
        !Array.isArray(body.ids) || body.ids.length === 0 ||
        !body.ids.every((id: unknown) => typeof id === 'string' && id.length > 0) ||
        new Set(body.ids).size !== body.ids.length ||
        (body.paymentStatus !== 'PAID' && body.paymentStatus !== 'PENDING')) {
      return NextResponse.json({ success: false, message: 'Valid fruit IDs and payment status are required.' }, { status: 400 });
    }

    const ids: string[] = body.ids;
    const paymentStatus = body.paymentStatus;
    await prisma.$transaction(async db => {
      const logs = await db.fruitLog.findMany({ where: { id: { in: ids } } });
      if (logs.length !== ids.length) throw new Error('Some fruit entries are not saved in the database. Reload or import them first.');
      await db.fruitLog.updateMany({ where: { id: { in: ids } }, data: { paymentStatus } });
      for (const log of logs) {
        await db.transaction.updateMany({
          where: { refId: `FRUIT-LOG-${log.id}` },
          data: { status: paymentStatus, paidAmount: paymentStatus === 'PAID' ? log.dayTotal : 0 },
        });
      }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to update fruit payment status:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to update fruit payment status.',
    }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID parameter is required' }, { status: 400 });
    }

    try {
      await prisma.fruitLog.delete({ where: { id } });
    } catch (e) {
      console.warn('FruitLog table delete notice:', e);
    }

    return NextResponse.json({ success: true, message: 'Fruit log entry deleted' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to delete fruit log' },
      { status: 500 }
    );
  }
}
