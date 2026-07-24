import { NextResponse } from 'next/server';
import { INITIAL_VENDORS } from '@/data/khataData';

export async function GET() {
  return NextResponse.json({
    success: true,
    data: INITIAL_VENDORS,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return NextResponse.json({
      success: true,
      message: 'Vendor party added successfully',
      data: body,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Invalid payload' },
      { status: 400 }
    );
  }
}
