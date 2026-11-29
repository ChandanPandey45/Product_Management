'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, Copy, Dices, Search, SlidersHorizontal, Star } from 'lucide-react';
import { toast } from 'sonner';
import { useKhata } from '@/context/KhataContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { inr } from '@/components/charts/chart-utils';
import { BRANDS, FoodAccounts, funFridayRequest, type Addresses } from '@/components/funfriday/FoodAccounts';
import { SpendLog, type SpendDraft } from '@/components/funfriday/SpendLog';
import {
  DEFAULT_SETTINGS, DISH_TYPES, dishEmoji, isFunFriday, suggest, weekBudget,
  type Pick, type Restaurant, type Settings, type Suggestion,
} from '@/lib/funfriday/planner';
import { cn } from '@/lib/utils';

const SETTINGS_KEY = 'fun-friday-settings';
const PAGE_SIZE = 6;

type Saved = { settings: Settings; addresses: Addresses };

// Settings are a per-browser convenience; the page works if storage is blocked.
function loadSaved(): Saved {
  try {
    const raw = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || '{}');
    return { settings: { ...DEFAULT_SETTINGS, ...raw.settings }, addresses: raw.addresses ?? {} };
  } catch {
    return { settings: DEFAULT_SETTINGS, addresses: {} };
  }
}

const title = (s: string) => s.replace(/\b\w/g, c => c.toUpperCase());

/** A number box that applies its value when you leave it, so half-typed numbers never replan. */
function NumberField({ label, value, min, max, step = 1, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = Number(text);
    if (text.trim() === '' || !Number.isFinite(n)) { setText(String(value)); return; }
    const next = Math.min(max, Math.max(min, n));
    setText(String(next));
    onChange(next);
  };
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      <Input
        type="number" inputMode="decimal" min={min} max={max} step={step} value={text}
        onChange={e => setText(e.target.value)} onBlur={commit}
        onKeyDown={e => { if (e.key === 'Enter') commit(); }}
      />
    </label>
  );
}

function Stat({ label, value, sub, children }: { label: string; value: string; sub: string; children?: React.ReactNode }) {
  return (
    <Card className="space-y-1 p-5">
      <p className="text-xs font-bold text-muted-foreground">{label}</p>
      <p className="money text-2xl font-black text-foreground">{value}</p>
      <p className="text-[11px] font-medium text-muted-foreground">{sub}</p>
      {children}
    </Card>
  );
}

function Outlet({ pick, veg }: { pick: Pick; veg: boolean }) {
  const r = pick.restaurant;
  return (
    <div className="flex gap-3 rounded-xl border border-border/70 p-3">
      {r.image && (
        <img src={r.image} alt="" referrerPolicy="no-referrer" loading="lazy" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-black text-foreground" title={r.name}>{r.name}</span>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-foreground">
            <Star className="h-3 w-3 fill-current text-amber-500" aria-hidden />{r.rating.toFixed(1)}
          </span>
        </p>
        <p className="text-[11px] font-semibold text-muted-foreground">
          {BRANDS[r.platform]} · {r.distanceKm.toFixed(1)} km{r.eta && ` · ${r.eta}`}
        </p>
        <p className="flex items-start gap-1.5 text-xs font-semibold text-foreground">
          <span className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-sm', veg ? 'bg-emerald-600' : 'bg-rose-600')} aria-hidden />
          <span><span className="sr-only">{veg ? 'Veg: ' : 'Non-veg: '}</span>{pick.dish.name}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          {pick.perPerson > 1 && `${pick.perPerson} per person · `}
          {pick.quantity} × {inr(pick.dish.price)} = <b className="text-foreground">{inr(pick.subtotal)}</b>
        </p>
        {r.offer && <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">{r.offer}</p>}
      </div>
    </div>
  );
}

const orderText = (dish: string, s: Suggestion) => [
  `Fun Friday: ${title(dish)}`,
  ...[s.veg, ...(s.nonVeg ? [s.nonVeg] : [])].map(p =>
    `${p.quantity} x ${p.dish.name} from ${p.restaurant.name} (${BRANDS[p.restaurant.platform]}) = ${inr(p.subtotal)}`),
  `Estimated total with charges: ${inr(s.estimatedTotal)}`,
].join('\n');

export default function FunFridayPage() {
  const { transactions, isLoading } = useKhata();
  const [saved, setSaved] = useState<Saved | null>(null);
  const [vegOnly, setVegOnly] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dish, setDish] = useState('');
  const [custom, setCustom] = useState('');
  const [spinning, setSpinning] = useState('');
  const [ready, setReady] = useState<Addresses>({});
  const [results, setResults] = useState<{ dish: string; restaurants: Restaurant[]; notes: string[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [lowered, setLowered] = useState('');
  const [draft, setDraft] = useState<SpendDraft | null>(null);
  const spin = useRef<ReturnType<typeof setTimeout>>();
  const searchId = useRef(0);

  useEffect(() => {
    setSaved(loadSaved());
    return () => clearTimeout(spin.current);
  }, []);

  useEffect(() => {
    if (!saved) return;
    try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(saved)); } catch { /* storage blocked */ }
  }, [saved]);

  const entries = useMemo(() => transactions.filter(t => t.type === 'EXPENSE' && isFunFriday(t)), [transactions]);
  const settings = saved?.settings ?? DEFAULT_SETTINGS;
  const budget = useMemo(() => weekBudget(settings, entries), [settings, entries]);
  const combos = useMemo(
    () => (results ? suggest(results.restaurants, results.dish, settings, budget, vegOnly) : null),
    [results, settings, budget, vegOnly]
  );

  const change = (patch: Partial<Settings>) =>
    setSaved(s => s && { ...s, settings: { ...s.settings, ...patch } });

  const connected = Object.keys(ready).length > 0;

  const search = async (type: string) => {
    const id = ++searchId.current;
    setDish(type);
    setError('');
    setResults(null);
    setLimit(PAGE_SIZE);
    if (!connected) return;
    setSearching(true);
    try {
      const data = await funFridayRequest({ action: 'search', dishType: type, addresses: ready, minRating: settings.minRating });
      if (id === searchId.current) setResults({ dish: type, restaurants: data.restaurants, notes: data.notes });
    } catch (e: any) {
      if (id === searchId.current) setError(e.message);
    }
    if (id === searchId.current) setSearching(false);
  };

  // Hops along the dishes, slowing down, and searches for the one it stops on.
  const surprise = () => {
    const keys = DISH_TYPES.map(d => d.key);
    const winner = Math.floor(Math.random() * keys.length);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = calm ? 0 : keys.length + winner;
    const hop = (step: number) => {
      if (step >= steps) { setSpinning(''); search(keys[winner]); return; }
      setSpinning(keys[step % keys.length]);
      spin.current = setTimeout(() => hop(step + 1), 50 + 200 * (step / steps) ** 3);
    };
    clearTimeout(spin.current);
    hop(0);
  };

  const lowerBudget = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Math.round(Number(lowered));
    if (lowered.trim() === '' || !(amount >= 0)) return;
    // Only this Friday and later ones are worth keeping.
    const kept = Object.fromEntries(Object.entries(settings.budgetOverrides).filter(([d]) => d >= budget.friday));
    change({ budgetOverrides: { ...kept, [budget.friday]: amount } });
    setLowered('');
  };

  const restoreBudget = () => {
    const { [budget.friday]: _removed, ...rest } = settings.budgetOverrides;
    change({ budgetOverrides: rest });
  };

  const copy = async (s: Suggestion) => {
    try {
      await navigator.clipboard.writeText(orderText(results!.dish, s));
      toast.success('Order list copied');
    } catch {
      toast.error('Could not copy the order');
    }
  };

  const ordered = (s: Suggestion) => {
    const platforms = Array.from(new Set([s.veg, ...(s.nonVeg ? [s.nonVeg] : [])].map(p => BRANDS[p.restaurant.platform])));
    setDraft({
      amount: String(s.estimatedTotal),
      vendor: platforms.length === 1 ? platforms[0] : 'Other',
      note: `${title(results!.dish)} for ${settings.headcount}`,
    });
    document.getElementById('fun-friday-spend')?.scrollIntoView({ behavior: 'smooth' });
    toast.info('Change the amount to what you actually paid, then save.');
  };

  const nonVeg = settings.headcount - settings.vegCount;
  const used = Math.min(100, (budget.spentThisMonth / Math.max(1, settings.monthlyBudget)) * 100);
  const fridayLabel = new Date(`${budget.friday}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const loaded = saved && !isLoading;
  const monthName = new Date(`${budget.month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long' });

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Fun Friday</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">What&apos;s for Fun Friday? 🎉</h1>
            <p className="section-sub mt-1">
              {settings.headcount} people · {vegOnly ? 'all veg' : `${settings.vegCount} veg, ${nonVeg} non-veg`} · {inr(settings.minPerPerson)}–{inr(settings.maxPerPerson)} per person
            </p>
          </div>
          <Button variant="outline" className="gap-2 self-start md:self-auto" aria-expanded={settingsOpen} aria-controls="fun-friday-settings" onClick={() => setSettingsOpen(o => !o)}>
            <SlidersHorizontal className="h-4 w-4" /> Budget settings
            <ChevronDown className={cn('h-4 w-4 transition-transform', settingsOpen && 'rotate-180')} />
          </Button>
        </header>

        {!loaded ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading Fun Friday">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-[116px] rounded-2xl" />)}
            </div>
            <Skeleton className="h-[260px] rounded-2xl" />
          </div>
        ) : (
          <>
            {settingsOpen && (
              <Card id="fun-friday-settings" className="space-y-4 p-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                  <NumberField label="Monthly budget (₹)" value={settings.monthlyBudget} min={0} max={10_000_000} step={500} onChange={n => change({ monthlyBudget: n })} />
                  <NumberField label="Min per person (₹)" value={settings.minPerPerson} min={1} max={settings.maxPerPerson} onChange={n => change({ minPerPerson: n })} />
                  <NumberField label="Max per person (₹)" value={settings.maxPerPerson} min={settings.minPerPerson} max={10_000} onChange={n => change({ maxPerPerson: n })} />
                  <NumberField label="Extra charges (%)" value={settings.chargesBufferPct} min={0} max={100} onChange={n => change({ chargesBufferPct: n })} />
                  <NumberField label="Min outlet rating" value={settings.minRating} min={0} max={5} step={0.1} onChange={n => change({ minRating: n })} />
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={settings.separateOutlets} onChange={e => change({ separateOutlets: e.target.checked })} />
                  Order veg and non-veg from separate outlets
                </label>
                <p className="text-xs text-muted-foreground">Settings are saved in this browser.</p>
              </Card>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label={`Budget for Friday, ${fridayLabel}`} value={inr(budget.thisWeek)} sub={`About ${inr(budget.perPersonCap)} per person, charges included`}>
                {budget.overridden ? (
                  <button type="button" onClick={restoreBudget} className="text-xs font-bold text-primary hover:underline">Lowered by hand. Undo</button>
                ) : (
                  <form onSubmit={lowerBudget} className="flex gap-2 pt-1">
                    <Input type="number" min="0" value={lowered} onChange={e => setLowered(e.target.value)} placeholder="Spend less this week" aria-label="Lower budget for this Friday" className="h-8 text-xs" />
                    <Button type="submit" size="sm" variant="secondary" disabled={!lowered.trim()}>Set</Button>
                  </form>
                )}
              </Stat>
              <Stat label={`Spent in ${monthName}`} value={inr(budget.spentThisMonth)} sub={`of ${inr(settings.monthlyBudget)} monthly budget`}>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Monthly budget used" aria-valuenow={Math.round(used)} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${used}%` }} />
                </div>
              </Stat>
              <Stat label={`Left in ${monthName}`} value={inr(budget.remainingThisMonth)} sub="Unspent money rolls over" />
              <Stat label="Fridays left" value={`${budget.fridaysRemaining} of ${budget.fridaysTotal}`} sub={`In ${monthName}`} />
            </div>

            <Card className="space-y-5 p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="section-title">Pick a dish</h2>
                  <p className="section-sub mt-0.5">Choose one, type your own, or let luck decide.</p>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-32"><NumberField label="Attending" value={settings.headcount} min={1} max={500} onChange={n => change({ headcount: Math.round(n), vegCount: Math.min(settings.vegCount, Math.round(n)) })} /></div>
                  {!vegOnly && <div className="w-28"><NumberField label="Veg" value={settings.vegCount} min={0} max={settings.headcount} onChange={n => change({ vegCount: Math.round(n) })} /></div>}
                  <Button variant={vegOnly ? 'default' : 'outline'} aria-pressed={vegOnly} onClick={() => setVegOnly(v => !v)}>Veg only</Button>
                  <Button className="gap-2" onClick={surprise} disabled={!!spinning || searching}>
                    <Dices className="h-4 w-4" /> Surprise us
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                {DISH_TYPES.map(d => {
                  const active = spinning ? spinning === d.key : dish === d.key;
                  return (
                    <button
                      key={d.key} type="button" aria-pressed={active} disabled={!!spinning} onClick={() => search(d.key)}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-2xl border p-3 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active ? 'scale-105 border-primary bg-primary/10 text-primary' : 'border-border/70 text-foreground hover:border-primary/40 hover:bg-muted/40'
                      )}
                    >
                      <span className="text-2xl" aria-hidden>{d.emoji}</span>
                      {title(d.key)}
                    </button>
                  );
                })}
              </div>

              <form className="flex flex-col gap-2 sm:flex-row" onSubmit={e => { e.preventDefault(); if (custom.trim()) search(custom.trim().toLowerCase()); }}>
                <Input value={custom} maxLength={60} onChange={e => setCustom(e.target.value)} placeholder="Or type any dish, e.g. paneer tikka" aria-label="Other dish" />
                <Button type="submit" variant="outline" className="gap-2" disabled={!custom.trim() || searching}><Search className="h-4 w-4" /> Find combos</Button>
              </form>
            </Card>

            {dish && (
              <section className="space-y-4" aria-live="polite">
                <h2 className="section-title">{dishEmoji(dish)} {title(dish)}{combos && ` · ${combos.suggestions.length} ${combos.suggestions.length === 1 ? 'combo' : 'combos'} within budget`}</h2>
                {!connected && !results && (
                  <Card className="p-6 text-sm font-semibold text-muted-foreground">
                    Great choice. To see outlets and prices, connect Zomato or Swiggy below and pick the office address, then choose the dish again.
                  </Card>
                )}
                {searching && (
                  <div className="space-y-3" aria-busy="true">
                    <p className="text-sm font-semibold text-muted-foreground">Searching nearby outlets. This can take a minute…</p>
                    <Skeleton className="h-40 rounded-2xl" />
                  </div>
                )}
                {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
                {results?.notes.map(n => <p key={n} className="text-sm font-semibold text-amber-600 dark:text-amber-400">{n}</p>)}
                {combos && combos.suggestions.length === 0 && (
                  <Card className="p-6 text-sm font-semibold text-muted-foreground">
                    {combos.matchedCount
                      ? `Found ${combos.matchedCount} matching items, but none fit ${inr(settings.minPerPerson)}–${inr(settings.maxPerPerson)} per person within this Friday's budget. Adjust the budget settings or pick another dish.`
                      : 'No outlet nearby lists this dish with a high enough rating. Try another one.'}
                  </Card>
                )}
                {combos && combos.suggestions.length > 0 && (
                  <>
                    {combos.vegOnly && !vegOnly && nonVeg > 0 && (
                      <p className="text-sm font-semibold text-muted-foreground">No non-veg version was found, so these give everyone the veg dish.</p>
                    )}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {combos.suggestions.slice(0, limit).map((s, i) => (
                        <Card key={s.id} className={cn('space-y-3 p-4', i === 0 && 'border-primary/60')}>
                          {i === 0 && <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">Best match</p>}
                          <Outlet pick={s.veg} veg />
                          {s.nonVeg && <Outlet pick={s.nonVeg} veg={false} />}
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs font-semibold text-muted-foreground">
                              Estimated <span className="money text-lg font-black text-foreground">{inr(s.estimatedTotal)}</span> of {inr(budget.thisWeek)}
                            </p>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => copy(s)}><Copy className="h-3.5 w-3.5" /> Copy order</Button>
                              <Button size="sm" onClick={() => ordered(s)}>We ordered this</Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                    {combos.suggestions.length > limit && <Button variant="outline" onClick={() => setLimit(limit + PAGE_SIZE)}>Show more combos</Button>}
                    <p className="text-xs text-muted-foreground">Place the order in the Zomato or Swiggy app. Prices and charges there are final.</p>
                  </>
                )}
              </section>
            )}

            <FoodAccounts
              addresses={saved.addresses}
              onAddresses={addresses => setSaved(s => s && { ...s, addresses })}
              onReady={setReady}
            />

            <SpendLog entries={entries} draft={draft} />
          </>
        )}
      </div>
    </div>
  );
}
