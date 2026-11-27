import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { randomUUID } from 'crypto';
import { prisma, withDbRetry } from '@/lib/prisma';
import { acquireSyncLock, ensureChrome, pythonFor, runPython } from '@/lib/automation';
import { AmazonOrder, parseAmazonCsv, addNewAmazonOrders } from '@/lib/amazonSync';
import { mergeSyncCsv, validateSyncRange } from '@/lib/syncCsv';
import { tryParsePlacedDate } from '@/lib/dates';
import { preferDatabase } from '@/lib/syncSource';

export const maxDuration = 60;

const csvPath = () => path.join(process.cwd(), 'Amazon', 'amazon_orders.csv');

export async function GET() {
  try {
    const newest = await withDbRetry(() => prisma.transaction
      .findFirst({ where: { refId: { startsWith: 'AMZ-' } }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } }))
      .catch(() => null); // database unreachable: fall back to the local CSV
    if (!preferDatabase(csvPath(), newest?.createdAt)) {
      const orders = parseAmazonCsv(fs.readFileSync(csvPath(), 'utf-8'));
      return NextResponse.json({ success: true, source: 'csv', count: orders.length, orders });
    }
    // Deployed or synced by the browser extension: read what is saved in the ledger.
    const txs = await withDbRetry(() => prisma.transaction.findMany({
      where: { refId: { startsWith: 'AMZ-' } },
      orderBy: { date: 'desc' },
    }));
    const orders: AmazonOrder[] = txs.map(t => ({
      orderId: t.invoiceNo || t.refId.replace('AMZ-', ''),
      date: t.date,
      total: t.amount,
      // The sync keeps the full item list and status in the notes; the title is a short form.
      items: t.notes?.match(/Items: ([\s\S]*)$/)?.[1] || t.title.replace(/^Amazon:\s*/, ''),
      status: t.notes?.match(/Status: (.*?)\. Items:/)?.[1].replace(/^N\/A$/, '') || '',
      url: t.refId.startsWith('AMZ-')
        ? `https://www.amazon.in/your-orders/order-details?orderID=${encodeURIComponent(t.refId.slice(4))}`
        : '',
    }));
    return NextResponse.json({ success: true, source: 'db', count: orders.length, orders });
  } catch (e: any) {
    return NextResponse.json({ success: false, message: e?.message || 'Failed to load Amazon orders', orders: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (process.env.VERCEL) return runSync(request); // returns the 501 "run locally" message
  const lock = acquireSyncLock('Amazon');
  if (!lock.ok) {
    return NextResponse.json({ success: false, message: lock.message, orders: [], stdout: '', stderr: '' }, { status: 409 });
  }
  try {
    return await runSync(request);
  } finally {
    lock.release();
  }
}

async function runSync(request: Request) {
  if (process.env.VERCEL) {
    return NextResponse.json(
      { success: false, message: 'This hosted app cannot open Chrome on your PC. Run the sync with the Tranzita Sync browser extension; the data then shows up here.', orders: [], count: 0, dbSavedCount: 0, stdout: '', stderr: '' },
      { status: 501 }
    );
  }
  let from: string;
  let to: string;
  try {
    ({ from, to } = validateSyncRange(await request.json()));
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid sync date range.' }, { status: 400 });
  }

  const dir = path.join(process.cwd(), 'Amazon');
  const notes: string[] = [];
  const profile = path.join(process.cwd(), 'Blinkit', 'blinkit_browser'); // shared automation profile

  if (!(await ensureChrome(profile, 'https://www.amazon.in/your-orders/orders', notes))) {
    return NextResponse.json({ success: false, message: notes.join(' '), orders: [], dbSavedCount: 0, stdout: '', stderr: notes.join(' ') });
  }

  const output = path.join(os.tmpdir(), `amazon-sync-${randomUUID()}.csv`);
  const run = await runPython(pythonFor(path.join(process.cwd(), 'Blinkit')), 'amazon.py', dir, 12 * 60 * 1000, {
    SYNC_FROM: from,
    SYNC_TO: to,
    SYNC_OUTPUT: output,
  });
  let databaseSaved = false;
  try {
    if (!run.ok || !fs.existsSync(output)) {
      return NextResponse.json({ success: false, message: 'Amazon extraction failed; database data was not changed.', stdout: run.stdout, stderr: run.stderr }, { status: 500 });
    }
    const fresh = fs.readFileSync(output, 'utf-8');
    const merged = mergeSyncCsv(
      fs.existsSync(csvPath()) ? fs.readFileSync(csvPath(), 'utf-8') : null,
      fresh, 'Order ID', ['Date', 'Total', 'Items'], row => tryParsePlacedDate(row.Date), from, to,
    );
    const orders = parseAmazonCsv(fresh);
    const added = await withDbRetry(() => addNewAmazonOrders(orders, from, to));
    databaseSaved = true;
    fs.writeFileSync(csvPath(), merged, 'utf-8');
    return NextResponse.json({
      success: true,
      message: `Amazon sync complete. Added ${added.inserted} new order${added.inserted === 1 ? '' : 's'}; ${added.unchanged} already saved ${added.unchanged === 1 ? 'was' : 'were'} left unchanged.`,
      count: orders.length,
      dbSavedCount: added.inserted,
      added,
      orders: parseAmazonCsv(merged),
      stdout: run.stdout,
      stderr: run.stderr,
    });
  } catch (e: any) {
    const prefix = databaseSaved ? 'New orders were saved, but updating local data failed' : 'Amazon sync failed';
    return NextResponse.json({ success: false, message: `${prefix}: ${e?.message || e}`, stdout: run.stdout, stderr: run.stderr }, { status: 500 });
  } finally {
    if (fs.existsSync(output)) fs.unlinkSync(output);
  }
}
