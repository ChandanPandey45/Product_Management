import { NextResponse } from 'next/server';
import { prisma, withDbRetry } from '@/lib/prisma';
import { toIsoDate } from '@/lib/fruitImport';

export async function GET() {
  try {
    const transactions = await withDbRetry(() => prisma.transaction.findMany({
      include: { vendor: true },
      orderBy: { createdAt: 'desc' },
    }));
    const data = transactions.map(t => ({ ...t, date: toIsoDate(t.date) }));
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.warn('DB read error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load transactions' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const transaction = await prisma.transaction.create({
      data: {
        refId: body.refId || `TXN-${Date.now()}`,
        type: body.type || 'EXPENSE',
        title: body.title,
        category: body.category,
        vendorId: body.vendorId || null,
        vendorName: body.vendorName || 'General Supplier',
        amount: Number(body.amount),
        paidAmount: Number(body.paidAmount ?? body.amount),
        status: body.status || 'PAID',
        paymentMode: body.paymentMode || 'UPI',
        date: body.date || new Date().toISOString().split('T')[0],
        invoiceNo: body.invoiceNo || null,
        notes: body.notes || null,
        gstAmount: Number(body.gstAmount || 0),
      },
    });
    return NextResponse.json({
      success: true,
      message: 'Transaction logged successfully',
      data: transaction,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to save transaction' },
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
    await prisma.transaction.deleteMany({
      where: { OR: [{ id }, { refId: id }] },
    });
    return NextResponse.json({ success: true, message: 'Transaction deleted successfully' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to delete transaction' },
      { status: 500 }
    );
  }
}
