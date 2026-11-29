// Server side of the Zomato and Swiggy connection, ported from the CrewCrave desktop app.
// It runs on this PC only: both services sign in through a localhost address.
//
// Only search tools are called. The services also offer cart and order tools, which spend money.

import { createServer, type Server } from 'http';
import { randomBytes } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { UnauthorizedError, type OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import type { Dish, Platform, Restaurant } from './planner';

export interface Address {
  id: string;
  label: string;
}

const SERVICES = {
  zomato: { brand: 'Zomato', url: 'https://mcp-server.zomato.com/mcp', callbackPort: 33418, unwrapData: false },
  swiggy: { brand: 'Swiggy', url: 'https://mcp.swiggy.com/food', callbackPort: 33419, unwrapData: true },
} as const;

// Sign-in tokens stay outside the project folder, so they can never be committed or deployed.
const SECRET_DIR = path.join(os.homedir(), '.tranzita-fun-friday');

function readSecret(name: string): any {
  try {
    return JSON.parse(fs.readFileSync(path.join(SECRET_DIR, `${name}.json`), 'utf-8'));
  } catch {
    return undefined;
  }
}

function writeSecret(name: string, value: unknown) {
  const file = path.join(SECRET_DIR, `${name}.json`);
  if (value === undefined) { fs.rmSync(file, { force: true }); return; }
  fs.mkdirSync(SECRET_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value), { mode: 0o600 });
}

class Provider implements OAuthClientProvider {
  /** False during silent reconnects, so a sign-in never starts unasked. */
  interactive = false;
  authorizationUrl = '';
  pendingState = '';
  private verifier = '';

  constructor(private platform: Platform, readonly redirectUrl: string) {}

  get clientMetadata() {
    return {
      client_name: 'CrewCrave',
      redirect_uris: [this.redirectUrl],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    };
  }
  state() {
    this.pendingState = randomBytes(16).toString('hex');
    return this.pendingState;
  }
  clientInformation() { return readSecret(`${this.platform}-client`); }
  saveClientInformation(info: unknown) { writeSecret(`${this.platform}-client`, info); }
  tokens() { return readSecret(`${this.platform}-tokens`); }
  saveTokens(tokens: unknown) { writeSecret(`${this.platform}-tokens`, tokens); }
  redirectToAuthorization(url: URL) {
    if (!this.interactive) throw new UnauthorizedError('Login required');
    this.authorizationUrl = url.toString();
  }
  saveCodeVerifier(verifier: string) { this.verifier = verifier; }
  codeVerifier() { return this.verifier; }
  invalidateCredentials(scope: string) {
    if (scope === 'all' || scope === 'tokens') writeSecret(`${this.platform}-tokens`, undefined);
    if (scope === 'all' || scope === 'client') writeSecret(`${this.platform}-client`, undefined);
  }
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

class FoodService {
  private client: Client | null = null;
  private provider: Provider;
  private callback: Server | null = null;
  error: string | null = null;

  constructor(private platform: Platform) {
    this.provider = new Provider(platform, `http://localhost:${SERVICES[platform].callbackPort}/callback`);
  }

  private get brand() { return SERVICES[this.platform].brand; }

  private transport() {
    return new StreamableHTTPClientTransport(new URL(SERVICES[this.platform].url), { authProvider: this.provider });
  }

  private async open(transport = this.transport()) {
    const client = new Client({ name: 'crewcrave', version: '0.1.0' });
    await client.connect(transport);
    return client;
  }

  /** Reconnects with saved tokens only. */
  async connectSilently() {
    if (this.client) return true;
    if (this.callback || !this.provider.tokens()) return false;
    this.provider.interactive = false;
    try {
      this.client = await this.open();
      return true;
    } catch {
      return false;
    }
  }

  /** Starts a sign-in and returns the page to open, or '' when already connected. */
  async login(): Promise<string> {
    if (await this.connectSilently()) return '';
    this.closeCallback();
    this.error = null;
    const code = await this.listenForCode();
    this.provider.interactive = true;
    this.provider.authorizationUrl = '';
    const transport = this.transport();
    try {
      this.client = await this.open(transport);
      this.closeCallback();
      return '';
    } catch (e) {
      if (!(e instanceof UnauthorizedError) || !this.provider.authorizationUrl) {
        this.closeCallback();
        throw e;
      }
    }
    // The rest happens after the person signs in; the page polls until it is done.
    const server = this.callback;
    code.received
      .then(async value => {
        await transport.finishAuth(value);
        this.client = await this.open();
      })
      .catch(e => { if (this.callback === server) this.error = e?.message || 'Login failed'; })
      .finally(() => {
        if (this.callback !== server) return; // a newer attempt has taken over
        this.provider.interactive = false;
        this.closeCallback();
      });
    return this.provider.authorizationUrl;
  }

  private listenForCode(timeoutMs = 5 * 60_000) {
    return new Promise<{ received: Promise<string> }>((ready, failed) => {
      let resolve!: (code: string) => void;
      let reject!: (error: Error) => void;
      const received = new Promise<string>((res, rej) => { resolve = res; reject = rej; });
      received.catch(() => {});

      const server = createServer((req, res) => {
        const url = new URL(req.url ?? '/', this.provider.redirectUrl);
        if (url.pathname !== '/callback') { res.writeHead(404).end(); return; }
        const code = url.searchParams.get('code');
        const error = url.searchParams.get('error');
        if (code && url.searchParams.get('state') !== this.provider.pendingState) {
          res.writeHead(400).end('Login state mismatch');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' });
        res.end(`<!doctype html><meta charset="utf-8"><title>Fun Friday</title><body style="font-family:sans-serif;text-align:center;padding:64px 16px">
<h1>${code ? `${this.brand} is connected` : 'Login did not go through'}</h1>
<p>${code ? 'Close this tab and go back to Fun Friday.' : escapeHtml(error ?? 'No code returned')}</p>`);
        clearTimeout(timer);
        if (code) resolve(code); else reject(new Error(error ?? 'No authorization code returned'));
      });
      const timer = setTimeout(() => reject(new Error('Login timed out')), timeoutMs);
      server.on('close', () => clearTimeout(timer));
      server.once('error', (e: NodeJS.ErrnoException) => {
        clearTimeout(timer);
        failed(e.code === 'EADDRINUSE'
          ? new Error(`Port ${SERVICES[this.platform].callbackPort} is busy. Close the CrewCrave desktop app and try again.`)
          : e);
      });
      server.listen(SERVICES[this.platform].callbackPort, '127.0.0.1', () => {
        this.callback = server;
        ready({ received });
      });
    });
  }

  private closeCallback() {
    this.callback?.close();
    this.callback = null;
  }

  async logout() {
    this.closeCallback();
    await this.client?.close().catch(() => {});
    this.client = null;
    this.error = null;
    this.provider.invalidateCredentials('all');
  }

  async call(name: string, args: Record<string, unknown> = {}): Promise<any> {
    if (!(await this.connectSilently())) throw new Error(`Not logged in to ${this.brand}`);
    let result: any;
    try {
      result = await this.client!.callTool({ name, arguments: args });
    } catch (e) {
      // Drop the connection so the next call reconnects.
      this.client = null;
      if (e instanceof UnauthorizedError) throw new Error(`${this.brand} session expired. Log in again.`);
      throw e;
    }
    const text = result.content?.find((c: any) => c.type === 'text')?.text ?? '';
    if (result.isError) throw new Error(text || `${name} failed`);
    let data: any = result.structuredContent ?? text;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch { return data; }
    }
    if (data && typeof data === 'object' && 'result' in data && Object.keys(data).length === 1) data = data.result;
    if (data?.success === false) throw new Error(data.error?.message ?? data.message ?? `${name} failed`);
    if (SERVICES[this.platform].unwrapData && data && typeof data === 'object' && 'success' in data && 'data' in data) data = data.data;
    return data;
  }
}

// Kept across hot reloads, so a sign-in in progress is not lost.
const store = globalThis as unknown as { funFridayServices?: Record<Platform, FoodService> };
export const services = (store.funFridayServices ??= { zomato: new FoodService('zomato'), swiggy: new FoodService('swiggy') });

const clean = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();

export async function addresses(platform: Platform): Promise<Address[]> {
  if (platform === 'zomato') {
    const r = await services.zomato.call('get_saved_addresses_for_user');
    return (r.addresses ?? []).map((a: any) => ({ id: String(a.address_id), label: clean(a.location_name) || 'Saved address' }));
  }
  const out: Address[] = [];
  for (let page = 1; page <= 5; page++) {
    const r = await services.swiggy.call('get_addresses', { page });
    for (const a of r.addresses ?? []) {
      out.push({ id: String(a.id), label: clean([a.addressTag || a.addressCategory, a.addressLine].filter(Boolean).join(' · ')) || 'Saved address' });
    }
    if (!r.pagination?.hasMore) break;
  }
  return out;
}

function zomatoRestaurant(r: any): Restaurant {
  const dishes: Dish[] = (r.items ?? [])
    .filter((i: any) => i.variant_id && typeof i.price === 'number')
    .map((i: any) => ({ variantId: String(i.variant_id), name: i.name, price: i.price, isVeg: !!i.is_veg }));
  return {
    platform: 'zomato', resId: String(r.res_id), name: r.name, rating: Number(r.rating) || 0,
    votes: Number(r.votes) || 0, distanceKm: Number(r.distance) || 0, eta: r.eta ?? '',
    offer: r.res_offer || null, image: r.res_image || null, dishes,
  };
}

async function searchZomato(addressId: string, keyword: string, minRating: number) {
  const byId = new Map<string, Restaurant>();
  let postback: unknown = null;
  for (let page = 0; page < 5; page++) {
    const r: any = await services.zomato.call('get_restaurants_for_keyword', {
      address_id: addressId,
      keyword,
      ...(minRating > 0 ? { filter: { min_rating: minRating } } : {}),
      page_size: 15,
      ...(postback ? { postback_params: postback } : {}),
    });
    const results: any[] = r.results ?? [];
    for (const x of results) {
      if (x.serviceability_status === 'serviceable' && !byId.has(String(x.res_id))) byId.set(String(x.res_id), zomatoRestaurant(x));
    }
    postback = r.postback_params;
    if (!results.length || !postback) break;
  }
  return Array.from(byId.values());
}

function parseCount(s: unknown) {
  const m = String(s ?? '').match(/([\d.]+)\s*([KkMm]?)/);
  if (!m) return 0;
  return Math.round(Number(m[1]) * (/k/i.test(m[2]) ? 1e3 : /m/i.test(m[2]) ? 1e6 : 1));
}

/** Follows Swiggy's offset paging and returns every row of `field`. */
async function swiggyPages(tool: string, args: Record<string, unknown>, field: string, pages: number) {
  const rows: any[] = [];
  let offset: number | undefined;
  for (let page = 0; page < pages; page++) {
    const r = await services.swiggy.call(tool, { ...args, ...(offset ? { offset } : {}) });
    rows.push(...(r[field] ?? []));
    offset = Number(r.nextOffset) || undefined;
    if (!r.hasMore || !offset) break;
  }
  return rows;
}

async function searchSwiggy(addressId: string, query: string) {
  const [outlets, mixed, veg] = await Promise.all([
    swiggyPages('search_restaurants', { addressId, query }, 'restaurants', 3),
    swiggyPages('search_menu', { addressId, query }, 'items', 4),
    // A veg-only pass, so veg dishes aren't crowded out of the first pages.
    swiggyPages('search_menu', { addressId, query, vegFilter: 1 }, 'items', 2),
  ]);
  const meta = new Map<string, any>(outlets.filter(x => x.id).map(x => [String(x.id), x]));
  const byId = new Map<string, Restaurant>();
  const seen = new Set<string>();
  for (const item of [...mixed, ...veg]) {
    const id = item.restaurant_id && String(item.restaurant_id);
    if (!id || !item.menu_item_id || typeof item.price !== 'number' || item.inStock === 0) continue;
    if (seen.has(`${id}:${item.menu_item_id}`)) continue;
    seen.add(`${id}:${item.menu_item_id}`);
    const m = meta.get(id);
    // Swiggy asks callers to only recommend outlets marked OPEN.
    if (m?.availabilityStatus && m.availabilityStatus !== 'OPEN') continue;
    if (!byId.has(id)) {
      byId.set(id, {
        platform: 'swiggy', resId: id,
        name: clean(m ? m.name : item.restaurant_name).replace(/\s*\(Ad\)$/i, ''),
        rating: Number(m ? m.avgRating : item.rating) || 0,
        votes: parseCount((m ?? item).totalRatings),
        // An outlet missing from the outlet search has no distance; assume a typical nearby one.
        distanceKm: m ? Number(m.distanceKm) || 0 : 2,
        eta: m?.deliveryTimeRange ? String(m.deliveryTimeRange).toLowerCase() : m?.deliveryTimeMinutes ? `${m.deliveryTimeMinutes} min` : '',
        offer: m?.offer || null,
        image: m?.imageUrl || item.imageUrl || null,
        dishes: [],
      });
    }
    byId.get(id)!.dishes.push({ variantId: String(item.menu_item_id), name: clean(item.name), price: item.price, isVeg: item.isVeg === true });
  }
  return Array.from(byId.values());
}

export const searchOutlets = (platform: Platform, addressId: string, dishType: string, minRating: number) =>
  platform === 'zomato' ? searchZomato(addressId, dishType, minRating) : searchSwiggy(addressId, dishType);
