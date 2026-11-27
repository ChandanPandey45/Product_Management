// Amazon order scraping, ported from Amazon/amazon.py.
const BASE = 'https://www.amazon.in';
const MONTHS = Object.fromEntries(
  ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].map((m, i) => [m, i + 1]));

const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** "20 November 2026" or "November 20, 2026" -> YYYY-MM-DD, else null. */
export function parseDate(text) {
  const t = (text || '').trim();
  let m = t.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})/);
  if (m && m[2].toLowerCase() in MONTHS) return iso(m[3], MONTHS[m[2].toLowerCase()], m[1]);
  m = t.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && m[1].toLowerCase() in MONTHS) return iso(m[3], MONTHS[m[1].toLowerCase()], m[2]);
  return null;
}

export function parseCard(card) {
  const placed = card.text.match(/ORDER PLACED\s*\n?\s*(.+)/i);
  const date = (placed && parseDate(placed[1])) || parseDate(card.text);
  const totalText = card.text.match(/TOTAL\s*\n?\s*(.+)/i)?.[1] || '';
  const amount = totalText.replaceAll('₹', ' ').match(/([\d,]+(?:\.\d+)?)/);
  const total = amount ? parseFloat(amount[1].replaceAll(',', '')) : 0;
  return {
    orderId: card.orderId,
    date,
    total,
    // Returned orders show ₹0.00; cancelled ones may show no total at all.
    nothingCharged: total === 0 && (!!amount || /cancelled/i.test(card.text)),
    items: card.titles.join(' | ') || 'Amazon order',
    status: card.status,
    url: card.url,
  };
}

// ---- runs inside the Amazon page. Text based on purpose: Amazon changes class names often. ----
function readOrdersPage() {
  // #orderCard is the Amazon Business layout; it also has empty placeholder cards.
  const selectors = ['.order-card', '.js-order-card', '.a-box-group.order', '[data-test-id="order-card"]', '#orderCard'];
  let cards = [];
  for (const selector of selectors) {
    cards = [...document.querySelectorAll(selector)].filter(card => (card.innerText || '').trim());
    if (cards.length) break;
  }
  // Amazon Business pages with "#pagination/N" links and ignores startIndex.
  const paged = !!document.querySelector('.a-pagination a[href^="#pagination/"]');
  return {
    paged,
    hasNext: paged && !!document.querySelector('.a-pagination li.a-last:not(.a-disabled) a'),
    href: location.href,
    ready: document.readyState === 'complete',
    login: /\/ap\/signin|\/ap\/cvf|captcha/i.test(location.href)
      || !!document.querySelector('input#ap_email, input#ap_password'),
    empty: /(no orders|haven.t placed any orders|\b0 orders)/i.test(document.body?.innerText || ''),
    broken: /something went wrong|enter the characters you see|service unavailable/i.test(document.body?.innerText || ''),
    cards: cards.map(card => {
      const text = card.innerText || '';
      const id = text.match(/(?:\d{3}|D\d{2})-\d{7}-\d{7}/); // D.. = digital orders
      const titles = [...card.querySelectorAll('.yohtmlc-product-title, a[href*="/dp/"], a[href*="/gp/product/"]')]
        .map(a => (a.innerText || '').trim()).filter(t => t.length > 3);
      const link = card.querySelector('a[href*="order-details"], a[href*="orderID"]');
      // In order of preference: a bare .a-text-bold is often the buyer's name.
      const status = ['.delivery-box__primary-text, .yohtmlc-shipment-status-primaryText',
        '.a-color-base.a-text-bold', '.a-text-bold'].map(s => card.querySelector(s)).find(Boolean);
      return {
        text: text.slice(0, 1500),
        orderId: id ? id[0] : '',
        titles: [...new Set(titles)],
        url: link ? link.href : '',
        status: status ? (status.innerText || '').trim() : '',
      };
    }),
  };
}

function clickNextPage() {
  document.querySelector('.a-pagination li.a-last:not(.a-disabled) a')?.click();
}

const idsOf = shown => (shown?.cards || []).map(card => card.orderId).filter(Boolean).join();

async function loadPage({ page, url, sleep }) {
  await page.goto(url);
  await sleep(2000);
  let shown = null;
  for (let waited = 0; waited < 20; waited++) {
    shown = await page.run(readOrdersPage);
    // The cards can arrive after the page itself has finished loading.
    if (shown && (idsOf(shown) || shown.login || (shown.ready && (shown.empty || shown.broken)))) return shown;
    await sleep(1000);
  }
  if (shown?.ready) return shown;
  throw new Error('The Amazon page did not finish loading.');
}

async function nextPage({ page, previous, sleep }) {
  await page.run(clickNextPage);
  for (let waited = 0; waited < 20; waited++) {
    await sleep(1000);
    const shown = await page.run(readOrdersPage);
    if (idsOf(shown) && idsOf(shown) !== idsOf(previous)) return shown;
  }
  throw new Error('Amazon did not load the next page of orders.');
}

async function openOrdersPage({ page, url, log, sleep }) {
  let shown = await loadPage({ page, url, sleep });
  if (!shown.login) return shown;
  log('Amazon needs you to log in (or solve a captcha) in the Amazon window. Waiting up to 3 minutes…');
  for (let waited = 0; waited < 180; waited += 3) {
    await sleep(3000);
    shown = await page.run(readOrdersPage).catch(() => null);
    if (shown && !shown.login) {
      shown = await loadPage({ page, url, sleep });
      if (!shown.login) return shown;
    }
  }
  throw new Error('Amazon login was not completed in time.');
}

export async function scrapeAmazon({ page, from, to, log, sleep }) {
  const found = new Map();
  const firstYear = Number(from.slice(0, 4));
  const seen = new Set();

  for (let year = Number(to.slice(0, 4)); year >= firstYear; year--) {
    let next = null; // the following page, when it was opened by clicking "Next"
    for (let start = 0; start <= 1000; start += 10) {
      log(`Amazon ${year}, orders from ${start + 1}…`);
      const url = `${BASE}/your-orders/orders?timeFilter=year-${year}&startIndex=${start}`;
      const shown = next || await openOrdersPage({ page, url, log, sleep });
      if (!shown.cards.length) {
        if (shown.broken) throw new Error('Amazon showed an error page. Try again in a few minutes.');
        if (start === 0 && !shown.empty) {
          throw new Error(`Cannot verify whether Amazon has orders for ${year}; the page layout may have changed.`);
        }
        break;
      }
      if (shown.cards.every(card => seen.has(card.orderId))) {
        throw new Error(`Amazon showed the same ${year} orders again; the page layout may have changed.`);
      }
      let older = 0;
      for (const card of shown.cards) {
        if (!card.orderId) throw new Error('An Amazon order card is missing its order ID.');
        const order = parseCard(card);
        if (!order.date) throw new Error(`Could not determine the date of order ${order.orderId}.`);
        seen.add(order.orderId);
        if (order.date > to) continue;
        if (order.date < from) { older++; continue; }
        if (order.nothingCharged) {
          log(`  ${order.orderId}  cancelled or returned, nothing charged`);
          continue;
        }
        if (order.total <= 0) throw new Error(`Could not determine the total of order ${order.orderId}.`);
        delete order.nothingCharged;
        found.set(order.orderId, order);
        log(`  ${order.orderId}  ${order.date}  ₹${order.total}`);
      }
      if (older >= shown.cards.length) break;
      if (shown.paged && !shown.hasNext) break; // that was the last page
      await sleep(1000);
      next = shown.paged ? await nextPage({ page, previous: shown, sleep }) : null;
    }
  }
  return { orders: [...found.values()] };
}
