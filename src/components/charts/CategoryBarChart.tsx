'use client';

import React from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { inr, inrCompact } from './chart-utils';

interface Row {
  category: string;
  currentSpend: number;
  monthlyLimit: number;
}

function BarTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const r: Row = payload[0].payload;
  const pct = r.monthlyLimit ? Math.round((r.currentSpend / r.monthlyLimit) * 100) : 0;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-xl text-xs space-y-0.5">
      <p className="font-bold text-foreground">{r.category}</p>
      <p className="money text-sm text-foreground">{inr(r.currentSpend)}</p>
      <p className="text-muted-foreground font-medium">
        {pct}% of {inr(r.monthlyLimit)} budget
      </p>
    </div>
  );
}

// Single hue, sorted: categories are named on the axis, so identity needs no extra colour.
export function CategoryBarChart({ data, height = 260 }: { data: Row[]; height?: number }) {
  const rows = React.useMemo(() => [...data].sort((a, b) => b.currentSpend - a.currentSpend), [data]);
  const hasData = rows.some(r => r.currentSpend > 0);

  if (!hasData) {
    return (
      <div className="flex items-center justify-center text-xs text-muted-foreground font-medium" style={{ height }}>
        No expenses logged this month yet.
      </div>
    );
  }

  return (
    <div style={{ height }} role="img" aria-label="Spend by category this month">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 56, left: 0, bottom: 0 }} barCategoryGap={10}>
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="category"
            width={150}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
          />
          <Tooltip content={<BarTooltip />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
          <Bar dataKey="currentSpend" radius={[0, 4, 4, 0]} maxBarSize={18}>
            {rows.map(r => (
              <Cell key={r.category} fill="var(--series-1)" />
            ))}
            <LabelList
              dataKey="currentSpend"
              position="right"
              formatter={(v: any) => inrCompact(Number(v))}
              style={{ fill: 'hsl(var(--foreground))', fontSize: 11, fontWeight: 700 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
