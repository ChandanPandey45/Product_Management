import { NextResponse } from 'next/server';
import { prisma, withDbRetry } from '@/lib/prisma';

export async function GET() {
  try {
    const vendors = await withDbRetry(() => prisma.vendor.findMany({
      orderBy: { createdAt: 'desc' },
    }));
    return NextResponse.json({ success: true, data: vendors });
  } catch (error) {
    console.warn('DB read error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load vendors' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const vendor = await prisma.vendor.create({
      data: {
        name: body.name,
        contactPerson: body.contactPerson || '',
        phone: body.phone || '',
        email: body.email || '',
        gstin: body.gstin || '',
        category: body.category || 'General',
        totalBilled: Number(body.totalBilled || 0),
        totalPaid: Number(body.totalPaid || 0),
        pendingBalance: Number(body.pendingBalance || 0),
      },
    });
    return NextResponse.json({
      success: true,
      message: 'Vendor party added successfully',
      data: vendor,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to save vendor' },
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
    await prisma.vendor.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Vendor deleted successfully' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to delete vendor' },
      { status: 500 }
    );
  }
}
