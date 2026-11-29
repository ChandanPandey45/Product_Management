import { NextResponse } from 'next/server';
import { addresses, searchOutlets, services } from '@/lib/funfriday/food';
import type { Platform } from '@/lib/funfriday/planner';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const PLATFORMS: Platform[] = ['zomato', 'swiggy'];
const fail = (message: string, status: number) => NextResponse.json({ success: false, message }, { status });

// These routes use the food account signed in on this PC, so they answer only this PC.
function isThisPc(request: Request) {
  if (process.env.VERCEL) return false;
  try {
    const { hostname } = new URL(`http://${request.headers.get('host')}`);
    return ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  } catch {
    return false;
  }
}

// Stops another website open in the same browser from driving these routes.
function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!request.headers.get('content-type')?.startsWith('application/json')) return false;
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  if (!isThisPc(request)) return NextResponse.json({ success: true, available: false });
  const entries = await Promise.all(PLATFORMS.map(async p =>
    [p, { connected: await services[p].connectSilently(), error: services[p].error }] as const));
  return NextResponse.json({ success: true, available: true, accounts: Object.fromEntries(entries) });
}

export async function POST(request: Request) {
  if (!isThisPc(request)) return fail('Food search works only on the office PC, at localhost.', 403);
  if (!isSameOrigin(request)) return fail('Request refused.', 403);
  try {
    const body = await request.json();

    if (body?.action === 'search') {
      const dishType = String(body.dishType ?? '').trim().toLowerCase().slice(0, 60);
      if (!dishType) return fail('Pick a dish first.', 400);
      const minRating = Math.min(5, Math.max(0, Number(body.minRating) || 0));
      const chosen = PLATFORMS.filter(p => typeof body.addresses?.[p] === 'string' && body.addresses[p]);
      if (!chosen.length) return fail('Connect Zomato or Swiggy and pick the office address first.', 400);
      const notes: string[] = [];
      const found = await Promise.all(chosen.map(async p => {
        try {
          return await searchOutlets(p, body.addresses[p], dishType, minRating);
        } catch (e: any) {
          notes.push(`${p === 'zomato' ? 'Zomato' : 'Swiggy'} search failed: ${e?.message || e}`);
          return [];
        }
      }));
      return NextResponse.json({ success: true, restaurants: found.flat(), notes });
    }

    const platform = PLATFORMS.find(p => p === body?.platform);
    if (!platform) return fail('Unknown food service.', 400);
    if (body.action === 'connect') {
      return NextResponse.json({ success: true, url: await services[platform].login() });
    }
    if (body.action === 'disconnect') {
      await services[platform].logout();
      return NextResponse.json({ success: true });
    }
    if (body.action === 'addresses') {
      return NextResponse.json({ success: true, addresses: await addresses(platform) });
    }
    return fail('Unknown action.', 400);
  } catch (e: any) {
    console.error('Fun Friday request failed:', e?.message || e);
    return fail(e?.message || 'The food service did not answer.', 502);
  }
}
