import { NextResponse } from 'next/server';
import { withDbRetry } from '@/lib/prisma';
import { AmazonOrder, addNewAmazonOrders, inRange, savedAmazonIds } from '@/lib/amazonSync';
import { hasValidImportKey } from '@/lib/importAuth';
import { validateSyncRange } from '@/lib/syncCsv';

export const maxDuration = 60;

const text = (value: unknown, max = 500) => String(value ?? '').slice(0, max);
const fail = (message: string, status: number) =>
  NextResponse.json({ success: false, message }, { status });

// Receives scraped Amazon orders from the browser extension and adds the ones not saved yet.
export async function POST(request: Request) {
  if (!hasValidImportKey(request)) return fail('Wrong or missing import key.', 401);
  try {
    const body = await request.json();
    if (body?.ping) return NextResponse.json({ success: true, message: 'Connected.' });

    const { from, to } = validateSyncRange(body);
    const received: any[] = Array.isArray(body?.orders) ? body.orders : [];
    if (!received.length) return fail('No orders were received, so nothing was changed.', 400);
    const orders: AmazonOrder[] = received.map(o => ({
      orderId: text(o?.orderId, 40),
      date: text(o?.date, 10),
      total: Number(o?.total) || 0,
      items: text(o?.items, 4000) || 'Amazon order',
      status: text(o?.status, 200),
      url: text(o?.url, 600),
    }));
    const invalid = orders.some(o => !o.orderId || !/^\d{4}-\d{2}-\d{2}$/.test(o.date) || o.total <= 0 || !inRange(o, from, to));
    if (invalid || new Set(orders.map(o => o.orderId)).size !== orders.length) {
      return fail('Amazon extraction contains an invalid, duplicate or out-of-range order.', 400);
    }

    if (body.dryRun) {
      const saved = await withDbRetry(() => savedAmazonIds(orders.map(o => o.orderId)));
      const wouldInsert = orders.filter(o => !saved.has(o.orderId)).length;
      return NextResponse.json({
        success: true,
        dryRun: true,
        message: `Preview: ${wouldInsert} new orders would be added. ${orders.length - wouldInsert} are already saved and would stay unchanged. Nothing was changed.`,
        from, to, wouldInsert,
      });
    }

    const added = await withDbRetry(() => addNewAmazonOrders(orders, from, to));
    return NextResponse.json({
      success: true,
      message: `Amazon sync complete. Added ${added.inserted} new orders. ${added.unchanged} already saved were left unchanged.`,
      added,
      dbSavedCount: added.inserted,
    });
  } catch (e: any) {
    return fail(e?.message || 'Import failed', 400);
  }
}
