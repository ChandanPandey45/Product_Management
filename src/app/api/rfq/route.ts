import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rfqNumber = `RFQ-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    return NextResponse.json({
      success: true,
      message: 'RFQ Quote request received successfully.',
      rfqNumber,
      data: body,
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: 'Invalid RFQ payload' }, { status: 400 });
  }
}
