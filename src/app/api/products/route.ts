import { NextResponse } from 'next/server';
import { PRODUCTS } from '@/data/productsData';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const search = searchParams.get('search');

  let list = [...PRODUCTS];

  if (category && category !== 'all') {
    list = list.filter((p) => p.categorySlug === category);
  }

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({ success: true, count: list.length, data: list });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return NextResponse.json({ success: true, message: 'Product created successfully', data: body });
  } catch (e) {
    return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
  }
}
