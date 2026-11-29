'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import type { Platform } from '@/lib/funfriday/planner';

export const BRANDS: Record<Platform, string> = { zomato: 'Zomato', swiggy: 'Swiggy' };

export type Addresses = Partial<Record<Platform, string>>;

type Account = { connected: boolean; error: string | null };
type Status = { available: boolean; accounts?: Record<Platform, Account> };

export async function funFridayRequest(body: object) {
  const response = await fetch('/api/fun-friday', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new Error(data?.message || 'The request failed. Try again.');
  return data;
}

function AccountRow({ platform, account, address, onAddress, refresh }: {
  platform: Platform;
  account: Account;
  address: string;
  onAddress: (id: string) => void;
  refresh: () => Promise<void>;
}) {
  const brand = BRANDS[platform];
  const [list, setList] = useState<{ id: string; label: string }[] | null>(null);
  const [loginUrl, setLoginUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadAddresses = useCallback(() => {
    setError('');
    funFridayRequest({ action: 'addresses', platform })
      .then(data => setList(data.addresses))
      .catch(e => setError(e.message));
  }, [platform]);

  useEffect(() => {
    if (account.connected) { setLoginUrl(''); loadAddresses(); }
    else setList(null);
  }, [account.connected, loadAddresses]);

  // While the sign-in tab is open, check until it finishes.
  useEffect(() => {
    if (!loginUrl || account.connected || account.error) return;
    const timer = setInterval(refresh, 3000);
    return () => clearInterval(timer);
  }, [loginUrl, account.connected, account.error, refresh]);

  const run = async (action: 'connect' | 'disconnect') => {
    setBusy(true);
    setError('');
    try {
      const data = await funFridayRequest({ action, platform });
      setLoginUrl(data.url || '');
      if (action === 'disconnect') onAddress('');
      await refresh();
    } catch (e: any) {
      setError(e.message);
    }
    setBusy(false);
  };

  const message = error || account.error;

  return (
    <div className="space-y-3 rounded-2xl border border-border/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-black text-foreground">{brand}</p>
          <p className="text-xs font-semibold text-muted-foreground" role="status">
            {account.connected ? 'Connected' : loginUrl && !account.error ? 'Waiting for you to log in…' : 'Not connected'}
          </p>
        </div>
        {account.connected ? (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => run('disconnect')}>Disconnect</Button>
        ) : (
          <Button size="sm" disabled={busy} onClick={() => run('connect')}>{busy ? 'Starting…' : `Connect ${brand}`}</Button>
        )}
      </div>

      {loginUrl && !account.connected && !account.error && (
        <Button asChild variant="secondary" size="sm">
          <a href={loginUrl} target="_blank" rel="noreferrer">Open the {brand} login page</a>
        </Button>
      )}

      {account.connected && list && (list.length ? (
        <Select
          ariaLabel={`${brand} office address`}
          value={list.some(a => a.id === address) ? address : ''}
          onValueChange={onAddress}
          options={list.map(a => ({ value: a.id, label: a.label.length > 70 ? `${a.label.slice(0, 70)}…` : a.label }))}
        />
      ) : (
        <p className="text-xs text-muted-foreground">No saved addresses. Add the office address in the {brand} app.</p>
      ))}
      {account.connected && list?.length && !list.some(a => a.id === address) ? (
        <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Pick the office address above.</p>
      ) : null}

      {message && (
        <p role="alert" className="text-xs font-semibold text-destructive">
          {message}{' '}
          {account.connected && <button type="button" className="underline" onClick={loadAddresses}>Try again</button>}
        </p>
      )}
    </div>
  );
}

/** Zomato and Swiggy sign-in. Reports which accounts are ready to search. */
export function FoodAccounts({ addresses, onAddresses, onReady }: {
  addresses: Addresses;
  onAddresses: (next: Addresses) => void;
  /** The address to search with for each connected service. */
  onReady: (ready: Addresses) => void;
}) {
  const [status, setStatus] = useState<Status | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/fun-friday', { cache: 'no-store' });
      const data = await response.json();
      if (data.success) setStatus(data);
    } catch { /* the next check retries */ }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const ready: Addresses = {};
    (['zomato', 'swiggy'] as Platform[]).forEach(p => {
      if (status?.accounts?.[p].connected && addresses[p]) ready[p] = addresses[p];
    });
    onReady(ready);
  }, [status, addresses, onReady]);

  return (
    <Card className="space-y-4 p-6">
      <div>
        <h2 className="section-title">Food accounts</h2>
        <p className="section-sub mt-0.5">Connect once to find real combos near the office.</p>
      </div>
      {!status ? (
        <p className="text-xs font-semibold text-muted-foreground">Checking…</p>
      ) : !status.available || !status.accounts ? (
        <p className="text-sm font-semibold text-muted-foreground">
          Zomato and Swiggy search works only on the office PC: run the app there and open it at localhost.
          The budget and spend log work here as usual.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(['zomato', 'swiggy'] as Platform[]).map(p => (
            <AccountRow
              key={p}
              platform={p}
              account={status.accounts![p]}
              address={addresses[p] ?? ''}
              onAddress={id => onAddresses({ ...addresses, [p]: id })}
              refresh={refresh}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
