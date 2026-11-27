'use client';

import React, { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dailySpend } from '@/lib/dailySpend';
import { inr, inrCompact } from './chart-utils';

const axisTick = { fill: 'var(--chart-axis)', fontSize: 11 };

function DayTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const day = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-xl text-xs space-y-0.5">
      <p className="font-bold text-muted-foreground">{day.fullDate}</p>
      <p className="money text-sm text-foreground">{inr(day.total)}</p>
      <p className="font-medium text-muted-foreground">{day.count} {day.count === 1 ? 'order' : 'orders'}</p>
    </div>
  );
}

/** One bar per calendar day, so gaps between orders show as gaps. */
export function DailySpendChart({ entries, height = 240, label }: {
  /** `date` is YYYY-MM-DD; entries without one are left out. */
  entries: { date: string; amount: number }[];
  height?: number;
  label: string;
}) {
  const days = useMemo(() => dailySpend(entries), [entries]);

  if (!days.some(d => d.total > 0)) {
    return (
      <div className="flex items-center justify-center text-xs text-muted-foreground font-medium" style={{ height }}>
        No spending recorded in this period.
      </div>
    );
  }

  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={days} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={1}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={16} tick={axisTick} />
          <YAxis width={52} tickLine={false} axisLine={false} tickFormatter={inrCompact} tick={axisTick} />
          <Tooltip content={<DayTooltip />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
          <Bar dataKey="total" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
