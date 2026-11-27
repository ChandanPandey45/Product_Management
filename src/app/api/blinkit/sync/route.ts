import { NextResponse } from 'next/server';
import { exec, spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import util from 'util';
import http from 'http';
import os from 'os';
import { randomUUID } from 'crypto';
import { addNewBlinkitOrders, savedBlinkitRefs } from '@/lib/blinkitSync';
import { tryParseStoredPlacedDate } from '@/lib/dates';
import { mergeSyncCsv, validateSyncRange } from '@/lib/syncCsv';
import { parseCsv } from '@/lib/csv';
import { prisma, withDbRetry } from '@/lib/prisma';
import { preferDatabase } from '@/lib/syncSource';
import { acquireSyncLock } from '@/lib/automation';

const execPromise = util.promisify(exec);

// Helper to check if Chrome CDP port 9222 is active
function isCdpPortOpen(): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:9222/json/version', (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function parseRupeeAmount(val: string | undefined): number {
  if (!val) return 0;
  const cleaned = val.replace(/[^0-9.]/g, '').trim();
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : Math.abs(parsed);
}

export async function GET() {
  try {
    const blinkitDir = path.join(process.cwd(), 'Blinkit');
    const detailsCsvPath = path.join(blinkitDir, 'blinkit_order_details.csv');

    const newest = await withDbRetry(() => prisma.blinkitOrder
      .findFirst({ orderBy: { createdAt: 'desc' }, select: { createdAt: true } }))
      .catch(() => null); // database unreachable: fall back to the local CSV

    if (preferDatabase(detailsCsvPath, newest?.createdAt)) {
      // Deployed (e.g. Vercel) or synced by the browser extension: serve orders from the database.
      const dbOrders = await withDbRetry(() => prisma.blinkitOrder.findMany({ include: { items: true } }));
      // Newest first. Rows from older syncs store "placed on …" text, so compare parsed dates.
      const dateKey = (placed: string) => tryParseStoredPlacedDate(placed) || '';
      dbOrders.sort((a, b) => dateKey(b.orderDate).localeCompare(dateKey(a.orderDate)));
      const orders = dbOrders.map(o => ({
        orderId: o.orderId,
        cartId: '',
        blinkitOrder: o.orderId,
        placed: o.orderDate,
        payment: o.paymentMode,
        mrp: o.mrp || o.totalAmount,
        discount: o.discount || 0,
        itemTotal: o.totalAmount,
        billTotal: o.totalAmount,
        items: o.items.map(i => i.itemName).join(' | ') || 'Pantry Supplies',
        url: o.sourceUrl || '',
      }));
      return NextResponse.json({
        success: orders.length > 0,
        message: orders.length ? 'Loaded Blinkit orders from database.' : 'No Blinkit orders yet. Run a sync with the Tranzita Sync browser extension.',
        count: orders.length,
        orders,
        dbSavedCount: 0,
      });
    }

    const fileData = fs.readFileSync(detailsCsvPath, 'utf-8');
    const rawRows = parseCsv(fileData);

    const orders = rawRows.map(row => ({
      orderId: row['Order ID'] || '',
      cartId: row['Cart ID'] || '',
      blinkitOrder: row['Blinkit Order'] || row['Order ID'] || `BK-${Date.now()}`,
      placed: row['Placed'] || '',
      payment: row['Payment'] || 'Paid via Blinkit',
      mrp: parseRupeeAmount(row['MRP']),
      discount: parseRupeeAmount(row['Product Discount']),
      itemTotal: parseRupeeAmount(row['Item Total']),
      billTotal: parseRupeeAmount(row['Bill Total']),
      items: row['Items'] || 'Pantry Supplies',
      url: row['URL'] || '',
    }));

    return NextResponse.json({
      success: true,
      message: 'Fetched extracted Blinkit orders.',
      count: orders.length,
      dbSavedCount: 0,
      orders,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Error reading CSV data' },
      { status: 500 }
    );
  }
}

export const maxDuration = 60;

/** Order ids that are both in the local CSV and in the database: no need to read them again. */
async function savedOrderIds(detailsCsvPath: string) {
  if (!fs.existsSync(detailsCsvPath)) return [];
  const rows = parseCsv(fs.readFileSync(detailsCsvPath, 'utf-8'))
    .filter(row => row['Order ID'] && tryParseStoredPlacedDate(row.Placed));
  const refOf = (row: Record<string, string>) => row['Blinkit Order'] || row['Order ID'];
  const saved = await withDbRetry(() => savedBlinkitRefs(rows.map(refOf)));
  return rows.filter(row => saved.has(refOf(row))).map(row => row['Order ID']);
}

function parseOrdersCsv(detailsCsvPath: string) {
  if (!fs.existsSync(detailsCsvPath)) return [];
  const rawRows = parseCsv(fs.readFileSync(detailsCsvPath, 'utf-8'));
  return rawRows.map(row => ({
    orderId: row['Order ID'] || '',
    cartId: row['Cart ID'] || '',
    blinkitOrder: row['Blinkit Order'] || row['Order ID'] || `BK-${Date.now()}`,
    placed: row['Placed'] || '',
    payment: row['Payment'] || 'Paid via Blinkit',
    mrp: parseRupeeAmount(row['MRP']),
    discount: parseRupeeAmount(row['Product Discount']),
    itemTotal: parseRupeeAmount(row['Item Total']),
    billTotal: parseRupeeAmount(row['Bill Total']),
    items: row['Items'] || 'Pantry Supplies',
    url: row['URL'] || '',
  }));
}

function findChrome(): string | null {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    '/usr/bin/google-chrome-stable',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  return candidates.find(c => c && fs.existsSync(c)) || null;
}

async function ensureChrome(blinkitDir: string, log: string[]) {
  if (await isCdpPortOpen()) return true;
  const chrome = findChrome();
  if (!chrome) {
    log.push('Chrome not found. Set CHROME_PATH env var.');
    return false;
  }
  const child = spawn(
    chrome,
    [
      '--remote-debugging-port=9222',
      `--user-data-dir=${path.join(blinkitDir, 'blinkit_browser')}`,
      'https://blinkit.com/account/orders',
    ],
    { detached: true, stdio: 'ignore' }
  );
  child.unref();
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    if (await isCdpPortOpen()) return true;
  }
  log.push('Chrome started but debugging port 9222 did not open.');
  return false;
}

// Blinkit/Chrome hiccups (HTTP 502, half-loaded page, closed tab) are usually temporary:
// re-check Chrome and retry the step once before reporting failure.
async function runScriptWithRetry(py: string, script: string, cwd: string, timeout: number, extraEnv: Record<string, string>, notes: string[], attempts = 2) {
  let last = { ok: false, stdout: '', stderr: '' };
  for (let i = 1; i <= attempts; i++) {
    if (!(await ensureChrome(cwd, notes))) return { ok: false, stdout: last.stdout, stderr: notes.join(' ') };
    const res = await runScript(py, script, cwd, timeout, extraEnv);
    if (res.ok) return { ok: true, stdout: (last.stdout ? `${last.stdout}\n[retry ${i}]\n` : '') + res.stdout, stderr: res.stderr };
    last = { ok: false, stdout: `${last.stdout}\n${res.stdout}`.trim(), stderr: res.stderr };
    await new Promise(r => setTimeout(r, 3000));
  }
  return last;
}

async function runScript(py: string, script: string, cwd: string, timeout: number, extraEnv: Record<string, string> = {}) {
  try {
    const res = await execPromise(`"${py}" "${script}"`, {
      cwd,
      timeout,
      maxBuffer: 20 * 1024 * 1024,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1', ...extraEnv },
    });
    return { ok: true, stdout: res.stdout, stderr: res.stderr || '' };
  } catch (err: any) {
    return { ok: false, stdout: err.stdout || '', stderr: err.stderr || err.message || '' };
  }
}

export async function POST(request: Request) {
  if (process.env.VERCEL) return runSync(request); // returns the 501 "run locally" message
  const lock = acquireSyncLock('Blinkit');
  if (!lock.ok) {
    return NextResponse.json({ success: false, message: lock.message, stdout: '', stderr: '' }, { status: 409 });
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
  // Optional date range: { from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' }
  let from: string;
  let to: string;
  try {
    ({ from, to } = validateSyncRange(await request.json()));
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid sync date range.' }, { status: 400 });
  }
  const output = path.join(os.tmpdir(), `blinkit-sync-${randomUUID()}.csv`);
  const skipFile = `${output}.skip`;
  const rangeEnv = { BLINKIT_FROM: from, BLINKIT_TO: to, SYNC_OUTPUT: output, SYNC_SKIP_FILE: skipFile };

  const blinkitDir = path.join(process.cwd(), 'Blinkit');
  const detailsCsvPath = path.join(blinkitDir, 'blinkit_order_details.csv');
  const venvPython = process.platform === 'win32'
    ? path.join(blinkitDir, 'blinkit-venv', 'Scripts', 'python.exe')
    : path.join(blinkitDir, 'blinkit-venv', 'bin', 'python');
  const py = fs.existsSync(venvPython) ? venvPython : (process.platform === 'win32' ? 'python' : 'python3');

  let stdout = '';
  let stderr = '';
  const notes: string[] = [];

  const chromeReady = await ensureChrome(blinkitDir, notes);
  if (!chromeReady) {
    return NextResponse.json({
      success: false,
      message: notes.join(' '),
      count: 0, dbSavedCount: 0, orders: [], stdout, stderr: notes.join(' '),
    });
  }

  try {
    fs.writeFileSync(skipFile, (await savedOrderIds(detailsCsvPath)).join('\n'), 'utf-8');
  } catch (e: any) {
    // Without the database we cannot tell what is new, and could not save it either.
    return NextResponse.json({ success: false, message: `Blinkit sync failed: ${e?.message || e} Nothing was changed.`, stdout, stderr }, { status: 500 });
  }

  // Step 1: python.py -> blinkit_orders.csv (order list)
  const step1 = await runScriptWithRetry(py, 'python.py', blinkitDir, 5 * 60 * 1000, rangeEnv, notes);
  stdout += `===== python.py =====
${step1.stdout}
`;
  if (step1.stderr) stderr += `[python.py] ${step1.stderr}
`;

  // Step 2: details.py -> blinkit_order_details.csv (only if step 1 succeeded)
  let step2ok = false;
  let step2Error = '';
  if (step1.ok) {
    // details.py keeps a checkpoint of finished orders, so each retry only redoes the failed ones.
    const step2 = await runScriptWithRetry(py, 'details.py', blinkitDir, 10 * 60 * 1000, rangeEnv, notes, 3);
    stdout += `===== details.py =====
${step2.stdout}
`;
    if (step2.stderr) stderr += `[details.py] ${step2.stderr}
`;
    step2ok = step2.ok;
    step2Error = step2.stderr;
  } else {
    stderr += 'details.py skipped because python.py failed.';
  }

  let databaseSaved = false;
  try {
    if (!step1.ok || !step2ok || !fs.existsSync(output)) {
      const stage = !step1.ok ? 'python.py' : 'details.py';
      const errorOutput: string = !step1.ok ? step1.stderr : step2Error;
      const lastStdout = (!step1.ok ? step1.stdout : '').split(/\r?\n/).map((line: string) => line.trim()).filter(Boolean).slice(-2).join(' ');
      const lines: string[] = errorOutput.split(/\r?\n/).map((line: string) => line.trim()).filter(Boolean);
      if (!step1.ok && lastStdout) lines.push(lastStdout);
      const detail = step1.ok && step2ok
        ? 'The extraction output file was not created.'
        : lines.length ? lines[lines.length - 1] : 'The extractor exited without an error message.';
      const message = `Blinkit extraction failed (${stage}): ${detail} Database data was not changed.`;
      console.error(message);
      return NextResponse.json({ success: false, message, stdout, stderr }, { status: 500 });
    }
    const fresh = fs.readFileSync(output, 'utf-8');
    const merged = mergeSyncCsv(
      fs.existsSync(detailsCsvPath) ? fs.readFileSync(detailsCsvPath, 'utf-8') : null,
      fresh, 'Order ID', ['Placed', 'Bill Total', 'Items'], row => tryParseStoredPlacedDate(row.Placed), from, to,
    );
    const orders = parseOrdersCsv(output);
    const added = await withDbRetry(() => addNewBlinkitOrders(orders, from, to));
    databaseSaved = true;
    fs.writeFileSync(detailsCsvPath, merged, 'utf-8');
    // Whole sync succeeded: the temporary per-order checkpoint is no longer needed.
    try { fs.unlinkSync(path.join(blinkitDir, 'blinkit_progress.json')); } catch { /* none */ }
    const step3 = await runScript(py, 'item_lines.py', blinkitDir, 2 * 60 * 1000);
    stdout += `===== item_lines.py =====\n${step3.stdout}\n`;
    if (!step3.ok) {
      return NextResponse.json({ success: false, message: 'New orders were saved, but rebuilding product insights failed.', added, stdout, stderr: [stderr, step3.stderr].filter(Boolean).join('\n') }, { status: 500 });
    }
    return NextResponse.json({
      success: true,
      message: added.inserted
        ? `Sync complete! Added ${added.inserted} new order${added.inserted > 1 ? 's' : ''}. Saved orders were not changed.`
        : 'Sync complete. No new orders; saved orders were not changed.',
      count: orders.length,
      dbSavedCount: added.inserted,
      added,
      orders: parseOrdersCsv(detailsCsvPath),
      stdout,
      stderr,
    });
  } catch (e: any) {
    const prefix = databaseSaved ? 'New orders were saved, but updating local data failed' : 'Blinkit sync failed';
    return NextResponse.json({ success: false, message: `${prefix}: ${e?.message || e}`, stdout, stderr }, { status: 500 });
  } finally {
    if (fs.existsSync(output)) fs.unlinkSync(output);
    if (fs.existsSync(skipFile)) fs.unlinkSync(skipFile);
  }
}
