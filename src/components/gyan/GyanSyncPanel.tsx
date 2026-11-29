'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, LogOut, RefreshCw, Square } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useKhata } from '@/context/KhataContext';
import { inr } from '@/components/charts/chart-utils';
import { gyanRef, summarizeDay, toIndiaDate, type GyanDay, type GyanListDay } from '@/lib/gyan';
import {
  GYAN_PAGE_SIZE, GyanError, getOrder, getPastDays, getProfile, resendOtp, sendOtp, verifyOtp,
} from '@/lib/gyanApi';

const TOKEN_KEY = 'gyan-session-token';
const IMPORT_KEY = 'gyan-import-key';
const MAX_PAGES = 500;
const SAVE_BATCH = 50;

// Browser storage is only a convenience here: the panel works without it.
const read = (key: string) => {
  try { return window.localStorage.getItem(key) || ''; } catch { return ''; }
};
const write = (key: string, value: string) => {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch { /* storage blocked */ }
};

type Profile = Awaited<ReturnType<typeof getProfile>>;

async function postImport(key: string, body: object) {
  const response = await fetch('/api/gyan/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-import-key': key },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new Error(data?.message || 'The app could not save the orders.');
  return data;
}

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block w-full space-y-1.5 sm:w-64">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function GyanSyncPanel() {
  const { transactions, isLoading, refreshTransactions } = useKhata();
  const [token, setToken] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [phone, setPhone] = useState('');
  const [tempToken, setTempToken] = useState('');
  const [otp, setOtp] = useState('');
  const [importKey, setImportKey] = useState('');
  const [from, setFrom] = useState('');
  const [busy, setBusy] = useState<'login' | 'read' | 'save' | null>(null);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [found, setFound] = useState<GyanDay[] | null>(null);
  const stop = useRef(false);

  useEffect(() => {
    setToken(read(TOKEN_KEY));
    setImportKey(read(IMPORT_KEY));
    return () => { stop.current = true; };
  }, []);

  const signOut = (message = '') => {
    write(TOKEN_KEY, '');
    setToken('');
    setProfile(null);
    setFound(null);
    setProgress('');
    setError(message);
  };

  const report = (e: unknown) => {
    if (e instanceof GyanError && e.status === 403) signOut('Your Gyan Fresh login expired. Log in again.');
    else setError(e instanceof Error ? e.message : String(e));
  };

  useEffect(() => {
    if (!token) return;
    let active = true;
    getProfile(token).then(p => { if (active) setProfile(p); }).catch(e => { if (active) report(e); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per session token
  }, [token]);

  const login = async (action: () => Promise<void>) => {
    setBusy('login');
    setError('');
    try { await action(); } catch (e) { report(e); }
    setBusy(null);
  };

  const requestOtp = (event: React.FormEvent) => {
    event.preventDefault();
    const digits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (digits.length !== 10) { setError('Enter your 10-digit mobile number.'); return; }
    login(async () => {
      setTempToken(await sendOtp(digits));
      toast.success('OTP sent. Check your SMS.');
    });
  };

  const confirmOtp = (event: React.FormEvent) => {
    event.preventDefault();
    login(async () => {
      const session = await verifyOtp(tempToken, otp.trim());
      write(TOKEN_KEY, session);
      setToken(session);
      setTempToken('');
      setOtp('');
    });
  };

  // Keeps one account's days apart from another's in the ledger.
  const account = (profile?._id || profile?.phone || '').slice(-6);

  const findNew = async () => {
    stop.current = false;
    setBusy('read');
    setError('');
    setFound(null);
    const days: GyanDay[] = [];
    let complete = false;
    try {
      // Check the key first, so a wrong one fails before minutes of reading.
      await postImport(importKey.trim(), { ping: true });
      write(IMPORT_KEY, importKey.trim());

      const saved = new Set(transactions.map(t => t.invoiceNo));
      const today = toIndiaDate(new Date());
      const wanted = new Map<string, GyanListDay>();
      const seen = new Set<string>();

      for (let page = 0; page < MAX_PAGES && !stop.current; page++) {
        setProgress(`Reading your order list, page ${page + 1}…`);
        const rows = await getPastDays(token, page);
        if (rows.length && !rows.some(row => toIndiaDate(row.orderDate))) {
          throw new Error('Gyan Fresh sent the order list in a form this page cannot read.');
        }
        let unseen = 0;
        rows.forEach(row => {
          const date = toIndiaDate(row.orderDate);
          if (!date) return;
          const fresh = (row.orderIds.length ? row.orderIds : [date]).filter(key => !seen.has(key));
          if (!fresh.length) return;
          fresh.forEach(key => seen.add(key));
          unseen++;
          // Today and later are not finished yet.
          if (date >= today || (from && date < from) || saved.has(gyanRef(account, date))) return;
          // A day split over two pages is put back together.
          const earlier = wanted.get(date);
          wanted.set(date, earlier ? {
            ...earlier,
            totalAmount: (earlier.totalAmount || 0) + (row.totalAmount || 0),
            orderIds: Array.from(new Set([...earlier.orderIds, ...row.orderIds])),
          } : row);
        });
        const oldest = toIndiaDate(rows[rows.length - 1]?.orderDate ?? '');
        if (rows.length < GYAN_PAGE_SIZE || !unseen || (from && oldest && oldest < from)) break;
      }

      let done = 0;
      for (const row of Array.from(wanted.values())) {
        if (stop.current) break;
        setProgress(`Reading day ${++done} of ${wanted.size}…`);
        const orders: any[] = [];
        for (const id of row.orderIds) {
          if (stop.current) break;
          orders.push(...await getOrder(token, id));
        }
        if (stop.current) break; // never keep a half-read day: saved days are not corrected later
        const day = summarizeDay(row, orders);
        if (day) days.push(day);
      }
      complete = true;
    } catch (e) {
      report(e);
    }
    // Days read before a stop or an error are still worth saving.
    if (days.length || (complete && !stop.current)) setFound(days.sort((a, b) => b.date.localeCompare(a.date)));
    setProgress(stop.current ? 'Stopped.' : '');
    setBusy(null);
  };

  const save = async () => {
    if (!found?.length) return;
    setBusy('save');
    setError('');
    let inserted = 0;
    try {
      for (let i = 0; i < found.length; i += SAVE_BATCH) {
        setProgress(`Saving ${Math.min(i + SAVE_BATCH, found.length)} of ${found.length} days…`);
        const data = await postImport(importKey.trim(), { account, days: found.slice(i, i + SAVE_BATCH) });
        inserted += data.added.inserted;
      }
      setFound(null);
      toast.success(`Added ${inserted} new ${inserted === 1 ? 'day' : 'days'} to Expenses`);
    } catch (e) {
      report(e);
    }
    try {
      await refreshTransactions();
    } catch {
      toast.error('Could not reload the ledger. Refresh the page to see the new entries.');
    }
    setProgress('');
    setBusy(null);
  };

  const total = found?.reduce((sum, d) => sum + d.total, 0) ?? 0;

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}

      {!token ? (
        <div className="space-y-4">
          <div>
            <h2 className="section-title">Log in to Gyan Fresh</h2>
            <p className="section-sub mt-0.5">
              Use the number registered in the Gyan Fresh app. Your login stays in this browser only.
            </p>
          </div>
          <form onSubmit={requestOtp} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field label="Mobile number">
              <Input inputMode="numeric" autoComplete="tel-national" placeholder="10-digit number" value={phone} onChange={e => setPhone(e.target.value)} />
            </Field>
            <Button type="submit" disabled={!!busy || !phone.trim()}>{tempToken ? 'Send a new OTP' : 'Send OTP'}</Button>
          </form>
          {tempToken && (
            <form onSubmit={confirmOtp} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <Field label="OTP from SMS">
                <Input inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={e => setOtp(e.target.value)} />
              </Field>
              <Button type="submit" disabled={!!busy || !otp.trim()}>Log in</Button>
              <Button
                type="button"
                variant="outline"
                disabled={!!busy}
                onClick={() => login(async () => { await resendOtp(tempToken, 'call'); toast.success('You will get a call with the OTP.'); })}
              >
                Get OTP on a call
              </Button>
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="section-title">{profile ? profile.fullName || 'Signed in' : 'Checking your login…'}</h2>
              <p className="section-sub mt-0.5">
                {profile?.walletAmount !== undefined ? `Gyan wallet balance ${inr(profile.walletAmount)}` : 'Gyan Fresh'}
              </p>
            </div>
            <Button variant="outline" size="sm" className="gap-1.5" disabled={!!busy} onClick={() => signOut()}>
              <LogOut className="h-3.5 w-3.5" /> Forget login
            </Button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <Field label="Import from date (empty = all)">
              <Input type="date" value={from} max={toIndiaDate(new Date())} disabled={!!busy} onChange={e => { setFrom(e.target.value); setFound(null); }} />
            </Field>
            <Field label="Import key (IMPORT_SECRET)">
              <Input type="password" autoComplete="off" value={importKey} disabled={!!busy} onChange={e => setImportKey(e.target.value)} />
            </Field>
            <Button className="gap-2" onClick={findNew} disabled={!!busy || !account || isLoading || !importKey.trim()}>
              <RefreshCw className="h-4 w-4" /> Find new orders
            </Button>
            {busy === 'read' && (
              <Button variant="outline" className="gap-2" onClick={() => { stop.current = true; }}>
                <Square className="h-3.5 w-3.5" /> Stop
              </Button>
            )}
          </div>
        </div>
      )}

      {progress && <p role="status" className="text-xs font-semibold text-muted-foreground">{progress}</p>}

      {found && (
        <div className="space-y-3 rounded-2xl border border-border/70 p-4">
          {found.length === 0 ? (
            <p role="status" className="text-sm font-semibold text-foreground">No new orders. Everything up to yesterday is already saved.</p>
          ) : (
            <>
              <p className="text-sm font-bold text-foreground">
                {found.length} new {found.length === 1 ? 'day' : 'days'} · <span className="money">{inr(total)}</span>. Check the amounts, then save.
              </p>
              <ul className="max-h-64 divide-y divide-border/70 overflow-y-auto text-xs">
                {found.map(d => (
                  <li key={d.date} className="flex items-start gap-3 py-2">
                    <span className="w-24 shrink-0 font-bold text-muted-foreground">{shortDate(d.date)}</span>
                    <span className="min-w-0 flex-1 break-words text-foreground">{d.items}</span>
                    <span className="money shrink-0 font-black text-foreground">{inr(d.total)}</span>
                  </li>
                ))}
              </ul>
              <Button className="gap-2" onClick={save} disabled={!!busy}>
                <Download className="h-4 w-4" /> Save {found.length} {found.length === 1 ? 'day' : 'days'} to Expenses
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
