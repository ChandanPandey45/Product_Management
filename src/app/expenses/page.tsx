'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import {
  Search, Download, Plus, Trash2, ArrowLeft, X, ClipboardList, Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';

const CATEGORIES = [
  'ALL', 'Pantry & Beverages', 'Stationery & Paper',
  'Electronics & IT', 'Cleaning & Housekeeping',
  'Furniture & Breakroom', 'Utilities & Maintenance',
];

export default function ExpensesPage() {
  const { transactions, deleteTransaction } = useKhata();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');

  const filtered = useMemo(() => {
    let list = [...transactions];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.vendorName.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        (t.invoiceNo && t.invoiceNo.toLowerCase().includes(q))
      );
    }

    if (statusFilter !== 'ALL') list = list.filter(t => t.status === statusFilter);
    if (categoryFilter !== 'ALL') list = list.filter(t => t.category === categoryFilter);

    switch (sortBy) {
      case 'date_asc':   list.sort((a, b) => a.date.localeCompare(b.date)); break;
      case 'date_desc':  list.sort((a, b) => b.date.localeCompare(a.date)); break;
      case 'amount_asc': list.sort((a, b) => a.amount - b.amount); break;
      case 'amount_desc':list.sort((a, b) => b.amount - a.amount); break;
    }

    return list;
  }, [transactions, search, statusFilter, categoryFilter, sortBy]);

  const totalFiltered = filtered.reduce((s, t) => s + t.amount, 0);

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

        {/* ── Page Header ── */}
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Expense Ledger</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              Expense Ledger
              <span className="ml-2 text-base font-semibold text-muted-foreground">({filtered.length} entries)</span>
            </h1>
            <p className="section-sub mt-1">Complete record of all office supply purchases, payments & credits</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => alert('Exporting CSV...')}
              className="text-xs gap-2"
            >
              <Download className="w-4 h-4" /> Export CSV
            </Button>
            <Link href="/add-entry">
              <Button size="sm" className="text-xs gap-2 shadow-brand font-bold">
                <Plus className="w-4 h-4" /> Log Expense
              </Button>
            </Link>
          </div>
        </div>

        {/* ── Filters Bar ── */}
        <Card className="p-4 border-border">
          <div className="flex flex-col md:flex-row gap-3 items-start md:items-center">
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by title, vendor, invoice number..."
                className="pl-10"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Status Filter Tabs */}
            <div className="flex bg-muted p-1 rounded-xl text-xs font-bold gap-1 shrink-0 border border-border/50">
              {(['ALL', 'PAID', 'PENDING'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    statusFilter === s
                      ? 'bg-card shadow-xs text-primary font-extrabold border border-border/80'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {s === 'ALL' ? 'All' : s === 'PAID' ? '✓ Paid' : '⏳ Pending'}
                </button>
              ))}
            </div>

            {/* Category Dropdown */}
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="select text-xs w-full md:w-48 shrink-0"
            >
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="select text-xs w-full md:w-44 shrink-0"
            >
              <option value="date_desc">Latest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>
        </Card>

        {/* ── Summary Strip ── */}
        <div className="flex items-center justify-between bg-card border border-border/80 rounded-xl px-5 py-3 text-xs font-semibold shadow-xs">
          <span className="text-muted-foreground">{filtered.length} transactions matching filters</span>
          <span className="money text-sm font-black text-foreground">Total: ₹{totalFiltered.toLocaleString()}</span>
        </div>

        {/* ── Transactions Table ── */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ref ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center">Mode</TableHead>
              <TableHead className="text-center">Logs</TableHead>
              <TableHead className="text-right">Delete</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="py-16 text-center">
                  <div className="space-y-2">
                    <Search className="w-8 h-8 text-muted-foreground mx-auto" />
                    <p className="text-sm font-bold text-foreground">No transactions match your filters</p>
                    <button
                      onClick={() => { setSearch(''); setStatusFilter('ALL'); setCategoryFilter('ALL'); }}
                      className="text-xs text-primary font-bold hover:underline"
                    >
                      Clear filters
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell>
                    <span className="money text-xs font-black text-primary">{tx.id}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground text-xs">{tx.date}</TableCell>
                  <TableCell>
                    <p className="font-bold text-foreground text-sm">{tx.title}</p>
                    {tx.notes && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{tx.notes}</p>}
                    {tx.invoiceNo && <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">{tx.invoiceNo}</p>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{tx.category}</Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-foreground whitespace-nowrap">{tx.vendorName}</TableCell>
                  <TableCell className="text-right">
                    <span className="money font-black text-sm text-foreground">₹{tx.amount.toLocaleString()}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    {tx.status === 'PAID' ? (
                      <Badge variant="success">✓ Paid</Badge>
                    ) : (
                      <Badge variant="warning">⏳ Pending</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className="normal-case text-[10px]">
                      {tx.paymentMode.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Link href="/logs">
                      <Button variant="ghost" size="sm" className="h-8 px-2 text-xs text-primary gap-1">
                        <ClipboardList className="w-3.5 h-3.5" /> Logs
                      </Button>
                    </Link>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => {
                        if (confirm(`Delete transaction ${tx.id}?`)) deleteTransaction(tx.id);
                      }}
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
