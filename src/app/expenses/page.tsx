'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import {
  Search, Download, Plus, Trash2, ArrowLeft, X, ClipboardList, Apple, ShoppingBag, ChevronLeft, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Select } from '@/components/ui/select';
import { exportAllTransactionsExcel, exportFruitsAndPantryExcel } from '@/lib/excelExport';

const CATEGORIES = [
  'ALL', 'Pantry & Beverages', 'Stationery & Paper',
  'Electronics & IT', 'Cleaning & Housekeeping',
  'Furniture & Breakroom', 'Utilities & Maintenance',
];

export default function ExpensesPage() {
  const { transactions, deleteTransaction, isLoading } = useKhata();
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<{ id: string; title: string } | null>(null);
  const PAGE_SIZE = 25;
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
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Back to page 1 whenever filters change
  React.useEffect(() => { setPage(1); }, [search, statusFilter, categoryFilter, sortBy]);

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
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportFruitsAndPantryExcel(transactions)}
              className="text-xs gap-1.5 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-bold"
            >
              <Apple className="w-4 h-4 text-emerald-500" /> Export Fruits Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportAllTransactionsExcel(transactions)}
              className="text-xs gap-2 font-bold"
            >
              <Download className="w-4 h-4" /> Export All Excel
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
            <Select
              ariaLabel="Category"
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              className="w-full md:w-52 shrink-0"
              options={CATEGORIES.map(c => ({ value: c, label: c === 'ALL' ? 'All Categories' : c }))}
            />

            {/* Sort Dropdown */}
            <Select
              ariaLabel="Sort order"
              value={sortBy}
              onValueChange={v => setSortBy(v as typeof sortBy)}
              className="w-full md:w-44 shrink-0"
              options={[
                { value: 'date_desc', label: 'Latest First' },
                { value: 'date_asc', label: 'Oldest First' },
                { value: 'amount_desc', label: 'Highest Amount' },
                { value: 'amount_asc', label: 'Lowest Amount' },
              ]}
            />
          </div>
        </Card>

        {/* ── Summary Strip ── */}
        <div className="flex items-center justify-between bg-card border border-border/80 rounded-xl px-5 py-3 text-xs font-semibold shadow-xs">
          {isLoading ? <Skeleton className="h-5 w-full" /> : (<>
          <span className="text-muted-foreground">{filtered.length} transactions matching filters</span>
          <span className="money text-sm font-black text-foreground">Total: ₹{totalFiltered.toLocaleString('en-IN')}</span>
          </>)}
        </div>

        {/* ── Phone: card list (the wide table is desktop-only) ── */}
        <div className="md:hidden space-y-2.5">
          {isLoading
            ? [0, 1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
            : filtered.length === 0
              ? <p className="py-12 text-center text-sm font-bold text-foreground">No transactions match your filters</p>
              : pageRows.map(tx => (
                <div key={tx.id} className="rounded-2xl border border-border bg-card p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold text-foreground text-sm line-clamp-2 min-w-0" title={tx.title}>{tx.title}</p>
                    <span className="money font-black text-sm text-foreground whitespace-nowrap">₹{tx.amount.toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{tx.date} · {tx.vendorName}</p>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tx.status === 'PAID' ? <Badge variant="success">✓ Paid</Badge> : <Badge variant="warning">⏳ Pending</Badge>}
                      <Badge variant="secondary">{tx.category}</Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete transaction"
                      onClick={() => setToDelete({ id: tx.id, title: tx.title })}
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
        </div>

        {/* ── Transactions Table (tablet/desktop) ── */}
        <div className="hidden md:block">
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
            {isLoading ? (
              [0, 1, 2, 3, 4].map(i => (
                <TableRow key={i}>
                  <TableCell colSpan={10}><Skeleton className="h-8 w-full" /></TableCell>
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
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
              pageRows.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell>
                    <span className="money text-xs font-black text-primary whitespace-nowrap" title={tx.id}>{tx.id.length > 14 ? `${tx.id.slice(0, 8)}…` : tx.id}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground text-xs">{tx.date}</TableCell>
                  <TableCell className="max-w-[26rem]">
                    <p className="font-bold text-foreground text-sm line-clamp-2" title={tx.title}>{tx.title}</p>
                    {tx.notes && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{tx.notes}</p>}
                    {tx.invoiceNo && <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">{tx.invoiceNo}</p>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{tx.category}</Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-foreground whitespace-nowrap">{tx.vendorName}</TableCell>
                  <TableCell className="text-right">
                    <span className="money font-black text-sm text-foreground">₹{tx.amount.toLocaleString('en-IN')}</span>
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
                      onClick={() => setToDelete({ id: tx.id, title: tx.title })}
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

        {/* ── Pagination ── */}
        {filtered.length > PAGE_SIZE && (
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="gap-1">
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </Button>
              <span className="text-foreground">Page {currentPage} / {totalPages}</span>
              <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} className="gap-1">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={!!toDelete}
          title="Delete this transaction?"
          description={<>&quot;{toDelete?.title}&quot; ({toDelete?.id}) will be permanently removed from the ledger.</>}
          onCancel={() => setToDelete(null)}
          onConfirm={() => { if (toDelete) deleteTransaction(toDelete.id); setToDelete(null); }}
        />
      </div>
    </div>
  );
}
