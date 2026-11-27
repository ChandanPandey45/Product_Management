'use client';

import React from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { inr, inrCompact, monthlySpend } from './chart-utils';

interface Props {
  transactions?: { type: string; date: string; amount: number }[];
  months?: number;
  height?: number;
  /** Ready-made points. When given, they are plotted instead of the last `months` months. */
  points?: { label: string; total: number }[];
  /** Bars suit day-by-day values, where a smoothed line would suggest spend between days. */
  variant?: 'area' | 'bar';
}

function TrendTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-xl text-xs">
      <p className="font-bold text-muted-foreground">{label}</p>
      <p className="money text-sm text-foreground">{inr(payload[0].value)}</p>
    </div>
  );
}

export function SpendTrendChart({ transactions = [], months = 6, height = 240, points, variant = 'area' }: Props) {
  const data = React.useMemo(() => points ?? monthlySpend(transactions, months), [points, transactions, months]);
  const hasData = data.some(d => d.total > 0);

  if (!hasData) {
    return (
      <div className="flex items-center justify-center text-xs text-muted-foreground font-medium" style={{ height }}>
        {points ? 'No spending recorded in this period.' : `No spending recorded in the last ${months} months.`}
      </div>
    );
  }

  return (
    <div style={{ height }} role="img" aria-label={points ? 'Spend over the selected period' : `Monthly spend for the last ${months} months`}>
      <ResponsiveContainer width="100%" height="100%">
        {variant === 'bar' ? (
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={12} tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
          <YAxis
            width={52}
            tickLine={false}
            axisLine={false}
            tickFormatter={inrCompact}
            tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
          />
          <Tooltip content={<TrendTooltip />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
          <Bar dataKey="total" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
        ) : (
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--series-1)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--series-1)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
          <YAxis
            width={52}
            tickLine={false}
            axisLine={false}
            tickFormatter={inrCompact}
            tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
          />
          <Tooltip content={<TrendTooltip />} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '3 3' }} />
          <Area
            type="monotone"
            dataKey="total"
            stroke="var(--series-1)"
            strokeWidth={2}
            fill="url(#spendFill)"
            dot={{ r: 4, fill: 'var(--series-1)', stroke: 'hsl(var(--card))', strokeWidth: 2 }}
            activeDot={{ r: 5, stroke: 'hsl(var(--card))', strokeWidth: 2 }}
          />
        </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
