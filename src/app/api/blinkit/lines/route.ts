import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { parseCsv } from '@/lib/csv';
import { prisma, withDbRetry } from '@/lib/prisma';
import { preferDatabase } from '@/lib/syncSource';

export const dynamic = 'force-dynamic';

// Product-level lines (name, pack, qty, paid price). Saved in the database by the browser
// extension, or in a local CSV by the Python sync; whichever is newer wins.
export async function GET() {
  try {
    const file = path.join(process.cwd(), 'Blinkit', 'blinkit_item_lines.csv');
    const detailed = { packSize: { not: null } };
    const newest = await withDbRetry(() => prisma.blinkitOrderItem
      .findFirst({ where: detailed, orderBy: { createdAt: 'desc' }, select: { createdAt: true } }))
      .catch(e => {
        if (!fs.existsSync(file)) throw e; // nothing to fall back to: report the failure
        return null; // database unreachable: fall back to the local CSV
      });

    if (newest && preferDatabase(file, newest.createdAt)) {
      const items = await withDbRetry(() => prisma.blinkitOrderItem.findMany({
        where: detailed,
        include: { blinkitOrder: { select: { orderId: true, orderDate: true } } },
      }));
      const lines = items.map(i => ({
        orderId: i.blinkitOrder.orderId,
        date: i.blinkitOrder.orderDate,
        name: i.itemName,
        pack: i.packSize || '',
        qty: i.quantity,
        mrp: i.mrpTotal ?? i.totalPrice,
        paid: i.totalPrice,
      }));
      return NextResponse.json({ success: true, lines });
    }
    if (!fs.existsSync(file)) {
      return NextResponse.json({ success: true, lines: [], message: 'No item data yet. Run a Blinkit sync.' });
    }
    const lines = parseCsv(fs.readFileSync(file, 'utf-8')).map(r => ({
      orderId: r['Order ID'],
      date: r['Date'],
      name: r['Name'],
      pack: r['Pack'],
      qty: Number(r['Qty']) || 0,
      mrp: Number(r['MRP Total']) || 0,
      paid: Number(r['Paid Total']) || 0,
    }));
    return NextResponse.json({ success: true, lines });
  } catch (e: any) {
    return NextResponse.json({ success: false, lines: [], message: e?.message || 'Failed to read item lines' }, { status: 500 });
  }
}
