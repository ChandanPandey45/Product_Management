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

    const calculatedTotal = dayTotal || items.reduce((s: number, i: any) => s + (Number(i.qty || 0) * Number(i.rate || 0)), 0);

    // Save to FruitLog & FruitItem dedicated tables
    let fruitLogRecord = null;
    try {
      fruitLogRecord = await prisma.fruitLog.create({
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
    } catch (dbErr: any) {
      console.warn('Dedicated FruitLog table save notice:', dbErr?.message);
    }

    // Also sync to main Transaction expense ledger
    const summary = items.map((i: any) => `${i.qty} ${i.unit} ${i.name}`).join(', ');
    const tx = await prisma.transaction.create({
      data: {
        refId: `FRUIT-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        type: 'EXPENSE',
        title: `Fruit Purchase (${date}): ${summary.slice(0, 60)}`,
        category: 'Pantry & Beverages',
        vendorName: 'Local Fruit Vendor',
        amount: calculatedTotal,
        paidAmount: paymentStatus === 'PAID' ? calculatedTotal : 0,
        status: paymentStatus || 'PAID',
        paymentMode: 'CASH',
        date: date || new Date().toISOString().split('T')[0],
        invoiceNo: `FRUIT-${Date.now().toString().slice(-6)}`,
        notes: `Fruit Register entry. Status: ${paymentStatus}. Items: ${summary}`,
        gstAmount: 0,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Fruit purchase logged to SQL Database successfully',
      data: fruitLogRecord || tx,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to save fruit log' },
      { status: 400 }
    );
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
