// Gyan Fresh (Gyan Dairy) orders, shared by the browser sync and the import route.
// The ledger keeps one expense row per delivery day.

export const GYAN_VENDOR = 'Gyan Fresh (Gyan Dairy)';
export const GYAN_REF_PREFIX = 'GYAN-';

export interface GyanDay {
  date: string; // delivery day, YYYY-MM-DD
  total: number; // rupees
  items: string; // "Toned Milk 500 ml x2 | Paneer 200 g x1"
}

/** One delivery day as the order history lists it. */
export interface GyanListDay {
  orderDate: string;
  totalAmount?: number;
  status?: string;
  orderIds: string[];
}

/** Ledger reference of one account's delivery day. */
export const gyanRef = (account: string, date: string) => `${GYAN_REF_PREFIX}${account}-${date}`;

export const isGyanEntry = (t: { invoiceNo?: string | null }) => !!t.invoiceNo?.startsWith(GYAN_REF_PREFIX);

/** The calendar day in India of a timestamp, or '' if it cannot be read. */
export function toIndiaDate(value: string | number | Date): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

const NOT_DELIVERED = /cancel|reject|fail|refund|un-?deliver|not.?deliver/i;

function productLabel(p: any) {
  const product = p?.productId;
  const name = String(product?.itemName || p?.productDetails || 'Item').trim();
  const pack = product?.quantity && product?.unit ? ` ${product.quantity} ${product.unit}` : '';
  return `${name}${pack}`;
}

/**
 * One day's spend from its list row and order detail. Cancelled or failed orders are left out;
 * null means nothing was spent that day.
 */
export function summarizeDay(row: GyanListDay, orders: any[]): GyanDay | null {
  if (!orders.length && NOT_DELIVERED.test(String(row.status || ''))) return null;
  const delivered = orders.filter(o => !NOT_DELIVERED.test(String(o?.status || '')));
  if (orders.length && !delivered.length) return null;

  const fromOrders = delivered.length ? delivered.reduce((sum, o) => sum + Number(o?.GrandTotal), 0) : NaN;
  const total = Math.round((Number.isFinite(fromOrders) ? fromOrders : Number(row.totalAmount)) * 100) / 100;
  const date = toIndiaDate(row.orderDate);
  if (!date || !(total > 0)) return null;

  const quantities = new Map<string, number>();
  delivered.flatMap(o => (Array.isArray(o?.allproduct) ? o.allproduct : [])).forEach(p => {
    const label = productLabel(p);
    quantities.set(label, (quantities.get(label) ?? 0) + (Number(p?.qty) || 1));
  });
  const items = Array.from(quantities, ([label, qty]) => `${label} x${qty}`).join(' | ')
    || 'Gyan Fresh order';

  return { date, total, items };
}
