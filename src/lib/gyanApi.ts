// Client for the API behind the Gyan Fresh app. It is unofficial (rebuilt from the Android app),
// so it can change without notice. It allows browser calls, so requests go straight from this
// browser and the session token never reaches our server.
//
// Only login and read-only history calls belong here: other endpoints spend wallet money.
// The unofficial docs also list getMyPastOrdersUpdated and orderDetailsUpdated, but the live
// server answers "Page not found" for both (checked November 2026).

import type { GyanListDay } from '@/lib/gyan';

const BASE_URL = 'https://api.gyandairy.com/api/user/v12';
export const GYAN_PAGE_SIZE = 20;

export class GyanError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

interface Options {
  token?: string;
  query?: Record<string, string | number>;
  form?: Record<string, string>;
}

async function call(path: string, { token, query, form }: Options = {}): Promise<any> {
  const url = new URL(`${BASE_URL}/${path}`);
  Object.entries(query ?? {}).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  const headers: Record<string, string> = { lang: 'en' };
  if (token) headers.token = token;

  let body: any;
  try {
    const response = await fetch(url, {
      method: form ? 'POST' : 'GET',
      headers,
      body: form ? new URLSearchParams(form) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(30000),
    });
    body = await response.json();
  } catch {
    throw new GyanError('Could not reach Gyan Fresh. Check your internet connection and try again.');
  }
  // HTTP is 200 even for failures: the real result is in the body.
  if (body?.status !== 200) throw new GyanError(body?.message || 'Gyan Fresh refused the request.', body?.status);
  return body;
}

/** Texts an OTP to a registered number. Returns the temporary token used to verify it. */
export async function sendOtp(phone: string): Promise<string> {
  await call('checkAccount', { form: { email: '', countryCode: '+91', phone } });
  const { data } = await call('login', { form: { phone } });
  if (!data?.token) throw new GyanError('Gyan Fresh did not start the login. Try again.');
  return data.token;
}

export async function resendOtp(tempToken: string, otpMode: 'text' | 'call') {
  await call('resendOtp', { token: tempToken, query: { otpMode } });
}

/** Returns the long-lived session token. */
export async function verifyOtp(tempToken: string, otp: string): Promise<string> {
  const { data } = await call('verifyOpt', { token: tempToken, form: { otp } });
  if (!data?.token) throw new GyanError('Gyan Fresh did not sign you in. Try again.');
  return data.token;
}

export async function getProfile(token: string): Promise<{ _id?: string; fullName?: string; phone?: string; walletAmount?: number }> {
  return (await call('getProfile', { token })).data ?? {};
}

/** One page of delivery days, newest first. `page` starts at 0. */
export async function getPastDays(token: string, page: number): Promise<GyanListDay[]> {
  const { data } = await call('getmyPastOrdersByDate', { token, query: { offset: page, limit: GYAN_PAGE_SIZE } });
  const rows: any[] = Array.isArray(data) ? data : [];
  return rows.map(row => ({
    orderDate: row?.deliveryDate,
    totalAmount: Number(row?.GrandTotal),
    status: row?.status,
    // An order can be listed once per product: read each one only once, or it would count twice.
    orderIds: Array.from(new Set<string>((Array.isArray(row?.orders) ? row.orders : []).map((o: any) => o?._id).filter(Boolean))),
  }));
}

/** One order with its products. Throws rather than returning nothing, so no day is saved short. */
export async function getOrder(token: string, orderId: string): Promise<any[]> {
  const { data } = await call(`orderDetails/${encodeURIComponent(orderId)}`, { token });
  const orders = (Array.isArray(data) ? data : [data]).filter(Boolean);
  if (!orders.length) throw new GyanError('Gyan Fresh did not return the details of an order. Try again.');
  return orders;
}
