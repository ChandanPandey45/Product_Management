// Blinkit scraping flow. It only talks to the browser through `page` (goto, run), so the
// same code runs in the extension and in the command-line test.
import {
  cleanText, pageReady, placedToDate, extractFromText, rupees,
  placedFromResponses, itemLines, scanOrderHistory, pageMatchesResponses,
} from './blinkit-parse.js';

const ORDERS_URL = 'https://blinkit.com/account/orders';

// ---- functions that run inside the Blinkit page (must be self-contained) ----
function drainCapture() {
  return window.__tzCapture ? window.__tzCapture.splice(0) : null;
}

function scrollEverything(distance) {
  const scrollable = [...document.querySelectorAll('div, main, section')].filter(el =>
    el.scrollHeight - el.clientHeight > 50 && /(auto|scroll)/.test(getComputedStyle(el).overflowY));
  for (const el of [document.scrollingElement, ...scrollable]) {
    el.scrollBy(0, distance);
    el.dispatchEvent(new Event('scroll', { bubbles: true }));
  }
  window.dispatchEvent(new Event('scroll'));
}

function readPage() {
  return { path: location.pathname, text: document.body ? document.body.innerText : '' };
}

// ---- order list ----
export async function listOrders({ page, from, to, log, sleep }) {
  const orders = new Map();
  let errors = [];
  let moreAvailable = false;

  const collect = async () => {
    const responses = await page.run(drainCapture);
    if (responses === null) return;
    for (const response of responses) {
      if (!response.url.includes('/v1/layout/order_history')) continue;
      if (response.status !== 200) {
        errors.push(`Order history returned HTTP ${response.status}`);
        continue;
      }
      try {
        const data = JSON.parse(response.body);
        scanOrderHistory(data, orders);
        moreAvailable = !!data?.response?.pagination?.next_url;
        errors = []; // a retried request succeeded
      } catch (e) {
        errors.push(`Unreadable order history response: ${e.message}`);
      }
    }
  };

  log('Opening your Blinkit orders…');
  await page.goto(ORDERS_URL);
  await sleep(5000);
  log('Waiting for orders. If Blinkit asks you to log in, do it in the Blinkit window.');
  for (let waited = 0; ; waited += 3) {
    await collect();
    if (orders.size) break;
    if (waited >= 180) throw new Error('No orders detected. Log in to Blinkit, then run the sync again.');
    await page.run(scrollEverything, 800);
    await sleep(3000);
  }

  let lastCount = 0;
  let unchanged = 0;
  let reachedOlder = false;
  let finished = false;
  for (let round = 1; round <= 150 && !finished; round++) {
    await page.run(scrollEverything, 2500);
    await sleep(2000);
    await collect();
    unchanged = orders.size === lastCount ? unchanged + 1 : 0;
    lastCount = orders.size;
    log(`Loading order list… ${orders.size} orders`);

    if (from && [...orders.values()].filter(o => o.date && o.date < from).length >= 3) {
      reachedOlder = finished = true;
    } else if ((errors.length || moreAvailable) && unchanged >= 2 && unchanged < 12) {
      // Blinkit has more to give (or a request failed): scroll up and down so it asks again.
      log(errors.length ? `Blinkit request failed (${errors.at(-1)}), retrying…` : 'Waiting for more orders…');
      await page.run(scrollEverything, -1500);
      await sleep(3000);
      await page.run(scrollEverything, 3000);
      await sleep(3000);
    } else if (unchanged >= 5) {
      finished = true;
    }
  }
  if (!finished) throw new Error('Order history did not finish loading within the scroll limit.');
  if (errors.length) throw new Error(`Could not reliably load order history: ${errors.join('; ')}`);
  if (!reachedOlder && moreAvailable) {
    throw new Error(`Blinkit stopped loading after ${orders.size} orders, before reaching ${from}. Keep the Blinkit window visible and run again.`);
  }

  return [...orders.values()].filter(o => !o.date || ((!from || o.date >= from) && (!to || o.date <= to)));
}

// ---- one order page ----
async function readOrder({ page, order, log, sleep }) {
  const path = `/account/orders/${order.cartId}/${order.orderId}`;
  const url = `https://blinkit.com${path}`;
  const bodies = [];
  let text = '';
  const trusted = () => pageReady(text) && pageMatchesResponses(text, bodies);

  const poll = async seconds => {
    for (let i = 0; i < seconds; i++) {
      const responses = await page.run(drainCapture);
      for (const r of responses || []) {
        const requested = r.url.match(/\/v1\/layout\/order_details\/(\d+)/)?.[1];
        if (r.status === 200 && requested === order.orderId) bodies.push(r.body);
      }
      const shown = await page.run(readPage);
      if (shown?.path.startsWith(path)) text = cleanText(shown.text);
      if (trusted()) return;
      await sleep(1000);
    }
  };

  await page.goto(url);
  await poll(15);
  for (let attempt = 1; attempt <= 4 && !trusted(); attempt++) {
    log(`  Order did not load correctly, reloading (attempt ${attempt}/4)…`);
    await sleep(4000 * attempt);
    await page.goto(url);
    await poll(15);
  }
  if (!trusted()) throw new Error('Blinkit did not load this order correctly.');

  const found = extractFromText(text);
  const placed = placedToDate(found.placed) || placedToDate(placedFromResponses(bodies));
  if (!placed) throw new Error('Could not determine the order date.');

  return {
    row: {
      orderId: order.orderId,
      cartId: order.cartId,
      blinkitOrder: found.blinkitOrder || order.orderId,
      placed,
      payment: found.payment || 'Paid via Blinkit',
      mrp: rupees(found.mrp),
      discount: rupees(found.discount),
      itemTotal: rupees(found.itemTotal),
      billTotal: rupees(found.billTotal),
      items: found.items || 'Pantry Supplies',
      url,
    },
    lines: itemLines(bodies, order.orderId),
  };
}

/**
 * Returns every order in [from, to] with its product lines.
 * `checkpoint` ({ load, save }) remembers finished orders so a re-run only retries failures.
 */
export async function scrapeBlinkit({ page, from, to, log, sleep, checkpoint, progress = () => {}, known = [] }) {
  // `known` are order ids the app has already saved. A placed order never changes, so skip them.
  const saved = new Set(known);
  const listed = await listOrders({ page, from, to, log, sleep });
  const list = listed.filter(o => !saved.has(o.orderId));
  if (listed.length > list.length) log(`${listed.length - list.length} orders are already saved and will not be read again.`);
  const done = await checkpoint.load();
  const already = list.filter(o => done[o.orderId]).length;
  log(`${list.length} orders to check. ${already} already done, ${list.length - already} to read.`);

  const orders = [];
  const lines = [];
  const failed = [];
  let olderStreak = 0;

  for (const [index, order] of list.entries()) {
    progress(index + 1, list.length);
    try {
      let result = done[order.orderId];
      if (!result) {
        result = await readOrder({ page, order, log, sleep });
        if (!result.row.billTotal && !result.row.itemTotal && !result.row.mrp) {
          throw new Error('Could not determine the order amount.');
        }
        done[order.orderId] = result;
        await checkpoint.save(done);
        log(`[${index + 1}/${list.length}] ${result.row.placed}  ₹${result.row.billTotal}  ${result.lines.length} products`);
        await sleep(1000);
      }
      const { placed } = result.row;
      if (to && placed > to) continue;
      if (from && placed < from) {
        // Orders are newest first: stop after three older ones in a row.
        if (++olderStreak >= 3) break;
        continue;
      }
      olderStreak = 0;
      orders.push(result.row);
      lines.push(...result.lines);
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      // Orders are newest first: after an older one, a broken page cannot be inside the range.
      if (olderStreak > 0) {
        log(`[${index + 1}/${list.length}] order ${order.orderId} did not load; skipped because it is older than ${from}.`);
        continue;
      }
      failed.push(order.orderId);
      log(`[${index + 1}/${list.length}] order ${order.orderId} failed: ${e.message}`);
      await sleep(2000);
    }
  }

  if (failed.length) {
    throw new Error(`${failed.length} order(s) failed (${failed.join(', ')}). ${orders.length} others are saved here. Click sync again to retry only the failed ones. Nothing was uploaded.`);
  }
  return { orders, lines };
}
