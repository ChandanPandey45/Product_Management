import { NextResponse } from 'next/server';
import { withDbRetry } from '@/lib/prisma';
import { addNewGyanDays } from '@/lib/gyanSync';
import { hasValidImportKey } from '@/lib/importAuth';
import { toIndiaDate, type GyanDay } from '@/lib/gyan';

export const maxDuration = 60;

const fail = (message: string, status: number) => NextResponse.json({ success: false, message }, { status });

const isRealDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && toIndiaDate(`${value}T12:00:00+05:30`) === value;

// Receives Gyan Fresh delivery days read by the Gyan page in the user's browser.
// Only days that are not saved yet are added; saved rows are never changed or deleted.
export async function POST(request: Request) {
  if (!hasValidImportKey(request)) return fail('Wrong or missing import key.', 401);
  try {
    const body = await request.json();
    if (body?.ping) return NextResponse.json({ success: true, message: 'Connected.' });

    const account = String(body?.account ?? '');
    if (!/^[a-z0-9]{4,12}$/i.test(account)) return fail('Missing Gyan account reference.', 400);

    const received: any[] = Array.isArray(body?.days) ? body.days : [];
    if (!received.length || received.length > 100) return fail('Send between 1 and 100 days at a time.', 400);

    const today = toIndiaDate(new Date());
    const days: GyanDay[] = received.map(d => ({
      date: String(d?.date ?? ''),
      total: Number(d?.total),
      items: String(d?.items ?? '').slice(0, 900) || 'Gyan Fresh order',
    }));
    // A day is saved only once it is over: saved rows never change, so a half-finished day would stay wrong.
    if (days.some(d => !isRealDate(d.date) || d.date >= today || !(d.total > 0 && d.total < 1_000_000))) {
      return fail('The data contains an invalid day, so nothing was saved.', 400);
    }
    const unique = Array.from(new Map(days.map(d => [d.date, d])).values());

    const added = await withDbRetry(() => addNewGyanDays(account, unique));
    return NextResponse.json({ success: true, added });
  } catch (e: any) {
    console.error('Gyan import failed:', e);
    return fail('Could not save the Gyan Fresh orders. Please try again.', 500);
  }
}
