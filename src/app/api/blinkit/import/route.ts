import { NextResponse } from 'next/server';
import { prisma, withDbRetry } from '@/lib/prisma';
import {
  BlinkitLine, addNewBlinkitOrders, prepareBlinkitRows, savedBlinkitRefs, syncOrdersToDatabase,
} from '@/lib/blinkitSync';
import { hasValidImportKey } from '@/lib/importAuth';
import { validateSyncRange } from '@/lib/syncCsv';

export const maxDuration = 60;

const text = (value: unknown, max = 500) => String(value ?? '').slice(0, max);
const num = (value: unknown) => (Number.isFinite(Number(value)) ? Math.abs(Number(value)) : 0);
const fail = (message: string, status: number, extra: object = {}) =>
  NextResponse.json({ success: false, message, ...extra }, { status });

// Receives scraped Blinkit orders from the browser extension (or the older push.py).
// Only orders that are not saved yet are added; saved rows are never changed or deleted.
export async function POST(request: Request) {
  if (!hasValidImportKey(request)) return fail('Wrong or missing import key.', 401);
  try {
    const body = await request.json();
    if (body?.ping) {
      // The extension skips reading orders that are already saved.
      const saved = await withDbRetry(() => prisma.blinkitOrder.findMany({ select: { sourceUrl: true } }));
      const known = saved.map(o => o.sourceUrl?.match(/\/orders\/\d+\/(\d+)/)?.[1]).filter(Boolean);
      return NextResponse.json({ success: true, message: 'Connected.', known });
    }

    const received: any[] = Array.isArray(body?.orders) ? body.orders : [];
    if (body?.from === undefined) {
      const dbSavedCount = await syncOrdersToDatabase(received);
      return NextResponse.json({ success: true, received: received.length, dbSavedCount });
    }

    const { from, to } = validateSyncRange(body);
    if (!received.length) return fail('No orders were received, so nothing was changed.', 400);

    const orders = received.map(o => ({
      orderId: text(o?.orderId, 40),
      blinkitOrder: text(o?.blinkitOrder, 40),
      placed: text(o?.placed, 80),
      payment: text(o?.payment, 80),
      mrp: num(o?.mrp),
      discount: num(o?.discount),
      itemTotal: num(o?.itemTotal),
      billTotal: num(o?.billTotal),
      items: text(o?.items, 4000),
      url: text(o?.url, 300),
    }));
    const lines: BlinkitLine[] = (Array.isArray(body.lines) ? body.lines : [])
      .map((l: any) => ({
        orderId: text(l?.orderId, 40),
        name: text(l?.name, 300),
        pack: text(l?.pack, 80),
        qty: num(l?.qty),
        mrp: num(l?.mrp),
        paid: num(l?.paid),
      }))
      .filter((l: BlinkitLine) => l.orderId && l.name);

    const { rows, duplicatesSkipped } = prepareBlinkitRows(orders, from, to);
    if (body.dryRun) {
      const saved = await withDbRetry(() => savedBlinkitRefs(rows.map(r => r.refId)));
      const wouldInsert = rows.filter(r => !saved.has(r.refId)).length;
      return NextResponse.json({
        success: true,
        dryRun: true,
        message: `Preview: ${wouldInsert} new orders would be added. ${rows.length - wouldInsert} are already saved and would stay unchanged. Nothing was changed.`,
        from, to, wouldInsert, duplicatesSkipped, lines: lines.length,
      });
    }

    const added = await withDbRetry(() => addNewBlinkitOrders(orders, from, to, lines));
    return NextResponse.json({
      success: true,
      message: `Sync complete! Added ${added.inserted} new orders. ${added.unchanged} already saved were left unchanged.`,
      added,
      dbSavedCount: added.inserted,
    });
  } catch (e: any) {
    return fail(e?.message || 'Import failed', 400);
  }
}
