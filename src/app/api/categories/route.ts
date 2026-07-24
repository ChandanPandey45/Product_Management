import { NextResponse } from 'next/server';
import { CATEGORIES } from '@/data/productsData';

export async function GET() {
  return NextResponse.json({ success: true, count: CATEGORIES.length, data: CATEGORIES });
}
