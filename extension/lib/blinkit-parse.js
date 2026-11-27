// Pure text/JSON parsing, ported from Blinkit/python.py, details.py and item_lines.py.

const MONTHS = Object.fromEntries(
  ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].map((m, i) => [m, i + 1]));

export function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function calendarDate(year, month, day) {
  const d = new Date(year, month - 1, day);
  return d.getMonth() === month - 1 && d.getDate() === day ? isoDate(d) : null;
}

function daysAgo(n, now) {
  return isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n));
}

/** "placed on Tue, 01 Sep'26, 9:03 AM" | "placed today" | "placed yesterday" -> YYYY-MM-DD or null. */
export function placedToDate(text, now = new Date()) {
  const t = (text || '').toLowerCase();
  const m = t.match(/(\d{1,2})\s+([a-z]{3})[a-z]*'?\s*(\d{2,4})/);
  if (m && m[2] in MONTHS) {
    const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
    return calendarDate(year, MONTHS[m[2]], Number(m[1]));
  }
  if (t.includes('yesterday')) return daysAgo(1, now);
  if (t.includes('today')) return daysAgo(0, now);
  return null;
}

export function cleanText(value) {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

/** True once the order page has rendered both the bill and the "placed on" line. */
export function pageReady(text) {
  const t = text || '';
  return /bill\s*total\s*[:\-]?\s*\n?\s*₹?\s*\d/i.test(t) && /placed\s+(on|today|yesterday)/i.test(t);
}

function firstMatch(patterns, text) {
  for (const pattern of patterns) {
    const m = text.match(pattern);
    if (m) return cleanText(m[1]);
  }
  return '';
}

function extractItems(text) {
  const lines = text.split('\n').map(cleanText).filter(Boolean);
  const start = lines.findIndex(line => /\d+\s+items?\s+in\s+this\s+order/i.test(line));
  if (start < 0) return '';
  return lines.slice(start + 1, start + 20)
    .filter(line =>
      !/^(bill details|mrp|product discount|item total|delivery charges|bill total|order details)$/i.test(line)
      && !/^\d+\s*(pc|pcs|piece|pieces|x)\b/i.test(line)
      && !/^₹?\s*[\d,]+(?:\.\d+)?$/.test(line)
      && line.length > 2
      && !['download invoice', 'order summary'].includes(line.toLowerCase()))
    .slice(0, 20)
    .join(' | ');
}

export function extractFromText(rawText) {
  const text = cleanText(rawText);
  const money = label => [
    new RegExp(`${label}\\s*\\n\\s*(-?₹?\\s*[\\d,]+(?:\\.\\d+)?)`, 'i'),
    new RegExp(`${label}\\s*[:\\-]\\s*(-?₹?\\s*[\\d,]+(?:\\.\\d+)?)`, 'i'),
  ];
  return {
    blinkitOrder: firstMatch([/Order ID\s*[:\-]?\s*(ORD[A-Z0-9]+)/i, /\b(ORD[A-Z0-9]{5,})\b/i], text),
    payment: firstMatch([/Payment\s*\n\s*([^\n]+)/i, /Payment\s*[:\-]\s*([^\n]+)/i], text),
    placed: firstMatch([/Order placed\s*\n\s*([^\n]+)/i, /Order placed\s*[:\-]\s*([^\n]+)/i], text),
    mrp: firstMatch(money('\\bMRP'), text),
    discount: firstMatch(money('Product discount'), text),
    itemTotal: firstMatch(money('Item total'), text),
    billTotal: firstMatch(money('Bill total'), text),
    items: extractItems(text),
  };
}

export function rupees(value) {
  const n = parseFloat(String(value || '').replace(/[^0-9.]/g, ''));
  return Number.isNaN(n) ? 0 : Math.abs(n);
}

const PLACED_IN_JSON =
  /placed (on [A-Za-z]{3}, \d{1,2} [A-Za-z]{3}'\d{2}[^"\\]{0,12}|today[^"\\]{0,12}|yesterday[^"\\]{0,12})/;

export function placedFromResponses(bodies) {
  for (const body of bodies) {
    const m = (body || '').match(PLACED_IN_JSON);
    if (m) return `placed ${m[1]}`;
  }
  return '';
}

/**
 * When Blinkit fails to load an order, its page can show the previously viewed one.
 * The page is only trusted if its order number appears in this order's own API response.
 */
export function pageMatchesResponses(text, bodies) {
  const id = extractFromText(text).blinkitOrder;
  return !!id && bodies.some(body => body.includes(id));
}

/** One row per product in an order, read from the order_details API response. */
export function itemLines(bodies, orderId) {
  const text = bodies.join('\n')
    .replaceAll('\\"', '"').replaceAll('\\\\', '\\')
    .replaceAll('\\u0026', '&').replaceAll('\\u003c', '<').replaceAll('\\u003e', '>');
  const seen = new Set();
  const lines = [];
  for (const m of text.matchAll(/"title":\{"text":"([^"]+)"/g)) {
    const segment = text.slice(m.index, m.index + 700);
    const sub1 = segment.match(/"subtitle1":\{"text":"([^"]*)"/);
    const sub3 = segment.match(/"subtitle3":\{"text":"([^"]*)"/);
    if (!sub1 || !sub3) continue;
    const packQty = sub1[1].trim().match(/^(.*?)\s*x\s*(\d+)$/);
    if (!packQty) continue;
    const amounts = [...sub3[1].matchAll(/₹\s*([\d,]+(?:\.\d+)?)/g)].map(a => parseFloat(a[1].replaceAll(',', '')));
    if (!amounts.length) continue;
    const paid = amounts[amounts.length - 1];
    const key = JSON.stringify([m[1], sub1[1], paid]);
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push({
      orderId,
      name: m[1].trim(),
      pack: packQty[1].trim(),
      qty: Number(packQty[2]),
      mrp: amounts.length > 1 ? amounts[0] : paid,
      paid,
    });
  }
  return lines;
}

function findDateIn(value, now) {
  if (typeof value === 'string') {
    const m = value.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*'?\s*(\d{2,4})/);
    if (m && m[2].toLowerCase() in MONTHS) {
      const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
      return calendarDate(year, MONTHS[m[2].toLowerCase()], Number(m[1]));
    }
    const low = value.toLowerCase();
    if (low.includes('yesterday')) return daysAgo(1, now);
    if (low.includes('today')) return daysAgo(0, now);
    return null;
  }
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) {
      const found = findDateIn(child, now);
      if (found) return found;
    }
  }
  return null;
}

/** Adds every order found in one order_history response to `orders` (keyed "orderId_cartId"). */
export function scanOrderHistory(data, orders, now = new Date()) {
  const scan = node => {
    if (!node || typeof node !== 'object') return;
    const id = node.identity?.id;
    const m = typeof id === 'string' && id.match(/order_(\d+)_(\d+)/);
    if (m) orders.set(`${m[1]}_${m[2]}`, { orderId: m[1], cartId: m[2], date: findDateIn(node, now) });
    Object.values(node).forEach(scan);
  };
  scan(data);
}
