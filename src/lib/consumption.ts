import { parsePlacedDate } from '@/lib/dates';

export interface BlinkitOrderLike {
  placed: string;
  items: string;
  billTotal?: number;
  itemTotal?: number;
  mrp?: number;
}

export interface ConsumptionLine {
  month: string; // YYYY-MM
  name: string;
  qty: number; // number of packs
  pack: string; // e.g. "1 ltr", "400 g"
}

const META =
  /^(Order id|ORD\d+|Cart ID|Payment|Paid|Deliver to|Order placed|FREE|Surge charge|Handling charge|Small cart fee|Refund details|Tranzita|Levana|Cyber Heights|Vibhuti|Gomti|Lucknow|10th Floor|1014|bill details|mrp|product discount|item total|delivery charges|bill total|order details)$/i;

function isMeta(s: string) {
  const t = s.trim();
  if (!t) return true;
  if (META.test(t)) return true;
  if (/^Paid\s+(via|Online|Card|UPI|Cash|Blinkit)/i.test(t)) return true;
  if (/^[+-]?₹\s?\d+/.test(t)) return true;
  if (/^placed\s+/i.test(t)) return true;
  return false;
}

/** "Name | 1 ltr x 9 | Name2 | 500 g x 1" -> [{name, pack, qty}] */
export function parseItemLines(items: string): { name: string; pack: string; qty: number }[] {
  const parts = (items || '').split('|').map(p => p.trim()).filter(p => !isMeta(p));
  const out: { name: string; pack: string; qty: number }[] = [];
  for (const part of parts) {
    const q = part.match(/^(.*?)\s*x\s*(\d+)$/i);
    if (q && out.length > 0 && out[out.length - 1].qty === 0) {
      out[out.length - 1].pack = q[1].trim();
      out[out.length - 1].qty = Number(q[2]);
    } else if (q && q[1] === '' && out.length > 0) {
      out[out.length - 1].qty = Number(q[2]);
    } else {
      out.push({ name: part, pack: '', qty: 0 });
    }
  }
  // Items without an explicit "x N" were bought once
  return out.map(o => ({ ...o, qty: o.qty || 1 }));
}

export function blinkitConsumption(orders: BlinkitOrderLike[]): ConsumptionLine[] {
  const lines: ConsumptionLine[] = [];
  orders.forEach(o => {
    const month = parsePlacedDate(o.placed).slice(0, 7);
    parseItemLines(o.items).forEach(l => lines.push({ month, ...l }));
  });
  return lines;
}

export function lastMonths(count: number): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return keys;
}

export function pctChange(curr: number, prev: number): number | null {
  if (!prev) return curr ? null : 0;
  return ((curr - prev) / prev) * 100;
}
