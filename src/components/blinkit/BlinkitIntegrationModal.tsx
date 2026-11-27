'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { useKhata } from '@/context/KhataContext';
import {
  Zap, Upload, FileText, CheckCircle2, X, AlertCircle, Plus,
  Copy, Sparkles, ShoppingBag, Play, RefreshCw, Terminal, Trash2, Download,
  Search, ChevronDown, ChevronUp, Package, Clock, Calendar
} from 'lucide-react';
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { exportFruitsAndPantryExcel, exportBlinkitOrdersExcel } from '@/lib/excelExport';
import { ProductThumb } from '@/components/blinkit/ProductThumb';
import { SYNC_START_DATE, localIsoDate } from '@/lib/syncCsv';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export interface SyncedOrder {
  orderId: string;
  cartId: string;
  blinkitOrder: string;
  placed: string;
  payment: string;
  mrp: number;
  discount: number;
  itemTotal: number;
  billTotal: number;
  items: string;
  url: string;
}

export interface ParsedBlinkitItem {
  name: string;
  qty?: string;
  orderId?: string;
  placed?: string;
}

function isMetadataStr(str: string): boolean {
  if (!str) return true;
  const s = str.trim();
  if (s.length === 0) return true;
  if (/^(Order id|ORD\d+|Cart ID|Payment|Paid|Deliver to|Order placed|FREE|\+₹|-₹|Surge charge|Handling charge|Small cart fee|Refund details|Tranzita|Levana|Cyber Heights|Vibhuti|Gomti|Lucknow|10th Floor|1014|bill details|mrp|product discount|item total|delivery charges|bill total|order details)$/i.test(s)) return true;
  if (/^Paid\s+(via|Online|Card|UPI|Cash|Blinkit)/i.test(s)) return true;
  if (/^[+-]?₹\d+/i.test(s)) return true;
  if (/^placed\s+/i.test(s)) return true;
  return false;
}

function isQtyPart(str: string): boolean {
  const s = str.trim();
  if (/^(?:\d+\s*(?:kg|g|l|ml|ltr|pack|pkt|units?|doz|pcs)?\s*)?x\s*\d+$/i.test(s)) return true;
  if (/^\d+\s*(?:kg|g|l|ml|ltr|pack|pkt|units?|doz|pcs)\s*x\s*\d+$/i.test(s)) return true;
  return false;
}

// Clean raw CSV item strings for display and parse into structured items with attached quantities
function parseItemsFromSummary(itemsStr: string, orderId?: string, placed?: string): ParsedBlinkitItem[] {
  if (!itemsStr) return [{ name: 'Blinkit Office Pantry Supplies', orderId, placed }];

  const rawParts = itemsStr
    .split('|')
    .map(i => i.trim())
    .filter(i => !isMetadataStr(i));

  if (rawParts.length === 0) return [{ name: 'Blinkit Office Pantry Supplies', orderId, placed }];

  const result: ParsedBlinkitItem[] = [];

  for (const part of rawParts) {
    if (isQtyPart(part) && result.length > 0) {
      result[result.length - 1].qty = part;
    } else {
      const qtyMatch = part.match(/^(\d+\s*(?:x|kg|g|l|ml|pack|pkt|units?|doz)?)\s+(.+)/i);
      if (qtyMatch) {
        result.push({ qty: qtyMatch[1].trim(), name: qtyMatch[2].trim(), orderId, placed });
      } else {
        result.push({ name: part, orderId, placed });
      }
    }
  }

  return result;
}

export function BlinkitIntegrationModal({ isOpen, onClose }: Props) {
  const { addTransaction, addVendor, vendors, refreshTransactions } = useKhata();
  const [activeTab, setActiveTab] = useState<'PYTHON' | 'ITEMS' | 'QUICK' | 'PARSE' | 'AUTO'>('PYTHON');
  const [successMsg, setSuccessMsg] = useState('');

  // Python Sync State
  const [isRunningScript, setIsRunningScript] = useState(false);
  const [rangeFrom, setRangeFrom] = useState(SYNC_START_DATE);
  const [rangeTo, setRangeTo] = useState(() => localIsoDate(new Date()));

  const isoDate = localIsoDate;
  const applyPreset = (preset: 'all' | '7d' | '30d' | 'month' | 'lastMonth') => {
    const now = new Date();
    if (preset === 'all') { setRangeFrom(SYNC_START_DATE); setRangeTo(isoDate(now)); return; }
    if (preset === '7d' || preset === '30d') {
      const start = new Date(now);
      start.setDate(now.getDate() - (preset === '7d' ? 6 : 29));
      setRangeFrom(isoDate(start)); setRangeTo(isoDate(now)); return;
    }
    if (preset === 'month') {
      setRangeFrom(isoDate(new Date(now.getFullYear(), now.getMonth(), 1)));
      setRangeTo(isoDate(now)); return;
    }
    setRangeFrom(isoDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)));
    setRangeTo(isoDate(new Date(now.getFullYear(), now.getMonth(), 0)));
  };
  const rangeInvalid = !!rangeFrom && !!rangeTo && rangeFrom > rangeTo;
  const [scriptLogs, setScriptLogs] = useState<string>('');
  const [syncedOrders, setSyncedOrders] = useState<SyncedOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  // Search & Expanded Item View State
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogSearchQuery, setCatalogSearchQuery] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<SyncedOrder | null>(null);

  // Quick Form state
  const [amount, setAmount] = useState('');
  const [itemsText, setItemsText] = useState('');
  const [orderId, setOrderId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'CREDIT_CARD' | 'NET_BANKING' | 'CASH'>('UPI');

  // Parser state
  const [rawText, setRawText] = useState('');
  const [parsedData, setParsedData] = useState<{
    amount?: number;
    orderId?: string;
    items?: string;
    date?: string;
  } | null>(null);

  // Load existing CSV data on modal mount or tab switch
  useEffect(() => {
    if (isOpen && (activeTab === 'PYTHON' || activeTab === 'ITEMS')) {
      fetchExistingSyncedData();
    }
  }, [isOpen, activeTab]);

  const fetchExistingSyncedData = async () => {
    setIsLoadingOrders(true);
    try {
      const res = await fetch('/api/blinkit/sync');
      const data = await res.json();
      if (data.success && data.orders) {
        setSyncedOrders(data.orders);
      }
    } catch (err) {
      console.error('Failed to fetch Blinkit CSV data:', err);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  // Helper to find or create Blinkit vendor
  const getBlinkitVendorId = () => {
    let blinkitVendor = vendors.find(
      v => v.name.toLowerCase().includes('blinkit') || v.name.toLowerCase().includes('grofers')
    );
    if (!blinkitVendor) {
      const newVendorId = `v-blinkit-${Date.now()}`;
      addVendor({
        name: 'Blinkit (Grofers India)',
        contactPerson: 'Corporate Support',
        phone: '1800-208-8888',
        email: 'info@blinkit.com',
        gstin: '07AAACG9999Z1Z5',
        category: 'Pantry & Beverages',
      });
      return newVendorId;
    }
    return blinkitVendor.id;
  };

  // Aggregated Item Catalog for Dedicated Items Preview Tab
  const aggregatedItemsCatalog = useMemo(() => {
    const itemMap = new Map<string, { name: string; occurrences: number; ordersCount: number; sampleQty?: string; lastOrdered?: string }>();

    syncedOrders.forEach(order => {
      const parsedList = parseItemsFromSummary(order.items, order.blinkitOrder, order.placed);
      parsedList.forEach(item => {
        const key = item.name.toLowerCase().trim();
        if (!key) return;

        if (!itemMap.has(key)) {
          itemMap.set(key, {
            name: item.name,
            occurrences: 1,
            ordersCount: 1,
            sampleQty: item.qty || '1',
            lastOrdered: order.placed || 'Recent',
          });
        } else {
          const existing = itemMap.get(key)!;
          existing.occurrences += 1;
          existing.ordersCount += 1;
          if (item.qty) existing.sampleQty = item.qty;
          if (order.placed) existing.lastOrdered = order.placed;
        }
      });
    });

    return Array.from(itemMap.values()).sort((a, b) => b.occurrences - a.occurrences);
  }, [syncedOrders]);

  // Filtered Aggregated Catalog
  const filteredCatalogItems = useMemo(() => {
    if (!catalogSearchQuery.trim()) return aggregatedItemsCatalog;
    const q = catalogSearchQuery.toLowerCase();
    return aggregatedItemsCatalog.filter(i => i.name.toLowerCase().includes(q));
  }, [aggregatedItemsCatalog, catalogSearchQuery]);

  // Filtered Orders for search
  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return syncedOrders;
    const q = searchQuery.toLowerCase();
    return syncedOrders.filter(order => {
      const matchesId = order.blinkitOrder.toLowerCase().includes(q) || order.orderId.toLowerCase().includes(q);
      const matchesItems = order.items.toLowerCase().includes(q);
      const matchesDate = order.placed.toLowerCase().includes(q);
      return matchesId || matchesItems || matchesDate;
    });
  }, [syncedOrders, searchQuery]);

  // Financial Stats
  const totalBlinkitSpend = useMemo(() => {
    return syncedOrders.reduce((sum, o) => sum + (o.billTotal || o.itemTotal || o.mrp || 0), 0);
  }, [syncedOrders]);

  const totalBlinkitSavings = useMemo(() => {
    return syncedOrders.reduce((sum, o) => sum + (o.discount || (o.mrp > o.billTotal ? o.mrp - o.billTotal : 0)), 0);
  }, [syncedOrders]);

  // 1-CLICK AUTOMATED SYNC WORKFLOW
  const handleFullSyncWorkflow = async () => {
    setScriptLogs('🚀 Initializing Blinkit Extraction Engine...\nConnecting to Chrome CDP session...\n');
    setSuccessMsg('');
    setIsRunningScript(true);

    try {
      const res = await fetch('/api/blinkit/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: rangeFrom, to: rangeTo }),
      });
      const data = await res.json();

      let logOutput = `=== BLINKIT EXTRACTION SUMMARY ===\n`;
      if (data.stdout) logOutput += `[STDOUT]\n${data.stdout}\n`;
      if (data.stderr) {
        logOutput += `[ERROR]\n${data.stderr}\n`;
      }
      logOutput += `\n[STATUS]: ${data.message || 'Execution complete.'}`;

      setScriptLogs(logOutput);
      if (data.success) toast.success(data.message || 'Blinkit sync complete');
      else toast.error(data.message || 'Blinkit sync failed');

      if (data.success) {
        if (Array.isArray(data.orders)) setSyncedOrders(data.orders);
        setSuccessMsg(data.message);
        try {
          await refreshTransactions();
        } catch (error) {
          console.error('Failed to refresh ledger after Blinkit sync:', error);
          toast.error('Sync succeeded, but the ledger could not be refreshed.');
        }
      }
    } catch (error: any) {
      setScriptLogs(prev => prev + `\n❌ Sync Failed: ${error?.message || error}`);
      toast.error('Blinkit sync request failed');
    } finally {
      setIsRunningScript(false);
    }
  };

  const handleClearOutput = () => {
    setScriptLogs('');
    setSuccessMsg('');
  };

  // Quick Submit
  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;

    const vId = getBlinkitVendorId();
    const numAmt = parseFloat(amount);

    addTransaction({
      type: 'EXPENSE',
      title: itemsText ? `Blinkit Order: ${itemsText}` : 'Blinkit Office Supplies',
      category: 'Pantry & Beverages',
      vendorId: vId,
      vendorName: 'Blinkit (Grofers India)',
      amount: numAmt,
      paidAmount: numAmt,
      status: 'PAID',
      paymentMode,
      date,
      invoiceNo: orderId ? `BK-${orderId.replace(/[^0-9A-Z]/gi, '')}` : `BK-${Date.now().toString().slice(-6)}`,
      notes: `Logged via Blinkit Quick Entry. Items: ${itemsText || 'Pantry Supplies'}`,
      gstAmount: 0,
    });

    setSuccessMsg('Blinkit order logged successfully!');
    setTimeout(() => {
      setSuccessMsg('');
      onClose();
    }, 1400);
  };

  // Smart Parser
  const parseRawText = (text: string) => {
    setRawText(text);
    const amtMatch = text.match(/(?:₹|Rs\.?|INR)\s*([0-9,]+(?:\.\d{1,2})?)/i);
    const extractedAmt = amtMatch ? parseFloat(amtMatch[1].replace(/,/g, '')) : undefined;
    const orderMatch = text.match(/(?:order\s*#?|id\s*#?|bk-?)\s*([A-Z0-9]{5,15})/i);
    const extractedOrderId = orderMatch ? orderMatch[1] : undefined;

    const lines = text
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0 && !l.match(/total|paid|delivered|thank|order|invoice/i));
    const extractedItems = lines.slice(0, 4).join(', ');

    setParsedData({
      amount: extractedAmt,
      orderId: extractedOrderId,
      items: extractedItems || 'Pantry Supplies',
      date: new Date().toISOString().split('T')[0],
    });
  };

  const handleParsedSubmit = () => {
    if (!parsedData?.amount) return;
    const vId = getBlinkitVendorId();

    addTransaction({
      type: 'EXPENSE',
      title: `Blinkit Order: ${parsedData.items}`,
      category: 'Pantry & Beverages',
      vendorId: vId,
      vendorName: 'Blinkit (Grofers India)',
      amount: parsedData.amount,
      paidAmount: parsedData.amount,
      status: 'PAID',
      paymentMode: 'UPI',
      date: parsedData.date || date,
      invoiceNo: parsedData.orderId ? `BK-${parsedData.orderId}` : `BK-${Date.now().toString().slice(-6)}`,
      notes: `Parsed from Blinkit SMS/Invoice.`,
      gstAmount: 0,
    });

    setSuccessMsg('Blinkit Order parsed & saved into Expense Ledger!');
    setTimeout(() => {
      setSuccessMsg('');
      onClose();
    }, 1400);
  };

  const copyIngestEmail = async () => {
    try {
      await navigator.clipboard.writeText('blinkit-sync-tranzita@khata.app');
      toast.success('Email copied to clipboard');
    } catch {
      toast.error('Could not copy. Select and copy it manually.');
    }
  };

  const tabs = [
    { id: 'PYTHON' as const, label: '1-Click Sync', icon: <Zap className="w-4 h-4 fill-current" /> },
    { id: 'ITEMS' as const, label: `Items (${aggregatedItemsCatalog.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'QUICK' as const, label: 'Quick Entry', icon: <Plus className="w-4 h-4" /> },
    { id: 'PARSE' as const, label: 'SMS Reader', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'AUTO' as const, label: 'Email Sync', icon: <Upload className="w-4 h-4" /> },
  ];

  const labelCls = 'block text-xs font-bold text-foreground mb-1.5';
  const brandBtn = 'bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black shadow-md shadow-yellow-500/20';

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={o => { if (!o) onClose(); }}
        className="max-w-4xl p-0 overflow-hidden flex flex-col"
      >
        {/* Header */}
        <DialogHeader className="m-0 mb-0 p-5 pr-14 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 text-slate-950 space-y-0 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-slate-950 text-yellow-400 flex items-center justify-center font-black text-2xl shadow-lg shrink-0" aria-hidden>
              b
            </div>
            <div className="min-w-0 space-y-0.5 text-left">
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-slate-950 text-xl font-black">Blinkit Sync</DialogTitle>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-950 text-yellow-400 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                  <Zap className="w-3 h-3 fill-current" /> 10 minute express
                </span>
              </div>
              <DialogDescription className="text-slate-900/80 text-xs font-semibold">
                Automated order extraction, items catalog and database integration
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Tabs */}
        <div role="tablist" aria-label="Blinkit integration sections" className="flex border-b border-border bg-muted/50 p-1.5 gap-1 text-xs font-bold shrink-0 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 whitespace-nowrap py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                activeTab === t.id
                  ? 'bg-yellow-400 text-slate-950 shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-background/60'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Status banner */}
        {successMsg && (
          <div role="status" className="mx-4 mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 text-emerald-700 dark:text-emerald-300 text-xs font-bold animate-fade-in shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button type="button" aria-label="Dismiss message" onClick={() => setSuccessMsg('')} className="p-1 hover:bg-emerald-500/20 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 min-h-0" role="tabpanel">

          {/* TAB: 1-click sync */}
          {activeTab === 'PYTHON' && (
            <div className="space-y-6">
              <section className="p-4 sm:p-5 rounded-2xl bg-card border border-yellow-500/30 shadow-sm space-y-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-56 h-56 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" aria-hidden />

                <div className="flex items-start justify-between gap-3 relative">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-yellow-400 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                      <Zap className="w-5 h-5 fill-current" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-base text-foreground">Automated extraction engine</h4>
                      <p className="text-xs text-muted-foreground">
                        Opens a Chrome window (keep it open, sign in to Blinkit if asked), reads your orders, item names and bill totals, then saves them to the database.
                      </p>
                    </div>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={handleClearOutput} className="gap-1.5 shrink-0">
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </Button>
                </div>

                {/* Date range */}
                <fieldset className="relative rounded-xl bg-muted/50 border border-border p-4 space-y-3" disabled={isRunningScript}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <legend className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> Date range
                    </legend>
                    <div className="flex flex-wrap gap-1.5">
                      {([
                        ['all', 'Jun 2026 → now'],
                        ['7d', 'Last 7 days'],
                        ['30d', 'Last 30 days'],
                        ['month', 'This month'],
                        ['lastMonth', 'Last month'],
                      ] as const).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => applyPreset(key)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-background border border-border hover:border-yellow-500/60 hover:bg-yellow-400/10 text-foreground transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-bold text-muted-foreground">From</span>
                      <Input
                        type="date"
                        value={rangeFrom}
                        max={rangeTo || undefined}
                        onChange={e => setRangeFrom(e.target.value)}
                        aria-invalid={rangeInvalid}
                        className="text-xs font-semibold"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-bold text-muted-foreground">To</span>
                      <Input
                        type="date"
                        value={rangeTo}
                        min={rangeFrom || undefined}
                        onChange={e => setRangeTo(e.target.value)}
                        aria-invalid={rangeInvalid}
                        className="text-xs font-semibold"
                      />
                    </label>
                  </div>
                  <p role={rangeInvalid ? 'alert' : undefined} className={`text-[11px] font-medium ${rangeInvalid ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {rangeInvalid
                      ? '“From” must be on or before “To”.'
                      : 'Only orders not saved yet are added. Saved orders are never changed or removed.'}
                  </p>
                </fieldset>

                <Button
                  type="button"
                  onClick={handleFullSyncWorkflow}
                  disabled={isRunningScript || rangeInvalid}
                  className={`w-full h-12 text-sm gap-2 relative ${brandBtn}`}
                >
                  {isRunningScript ? (
                    <><RefreshCw className="w-5 h-5 animate-spin" /> Running python.py &amp; saving to database...</>
                  ) : (
                    <><Play className="w-5 h-5 fill-slate-950" /> {rangeFrom || rangeTo ? 'Sync selected date range' : 'Sync all Blinkit orders now'}</>
                  )}
                </Button>
              </section>

              {/* Summary strip */}
              {syncedOrders.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-card border border-border space-y-1">
                    <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Total spend</span>
                    <p className="money font-black text-xl text-amber-600 dark:text-yellow-400">₹{totalBlinkitSpend.toLocaleString('en-IN')}</p>
                    <p className="text-[11px] text-muted-foreground">{syncedOrders.length} orders extracted</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-card border border-emerald-500/30 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 tracking-wider">Instant savings</span>
                    <p className="money font-black text-xl text-emerald-600 dark:text-emerald-400">₹{totalBlinkitSavings.toLocaleString('en-IN')}</p>
                    <p className="text-[11px] text-muted-foreground">Product discounts applied</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-card border border-border space-y-1">
                    <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Delivery speed</span>
                    <p className="font-bold text-base text-foreground flex items-center gap-1.5 mt-1">
                      <Clock className="w-4 h-4 text-amber-500" /> ~10 mins average
                    </p>
                    <p className="text-[11px] text-muted-foreground">Instant office delivery</p>
                  </div>
                </div>
              )}

              {/* Logs */}
              {scriptLogs && (
                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2 font-mono text-xs shadow-inner">
                  <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2 text-[11px]">
                    <span className="flex items-center gap-2 font-bold text-yellow-400">
                      <Terminal className="w-3.5 h-3.5" /> Execution logs (python.py)
                    </span>
                    <button type="button" onClick={handleClearOutput} className="text-slate-400 hover:text-white text-[10px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
                      Clear logs
                    </button>
                  </div>
                  <pre className="text-slate-300 whitespace-pre-wrap max-h-40 overflow-y-auto leading-relaxed text-[11px]" aria-live="polite">
                    {scriptLogs}
                  </pre>
                </div>
              )}

              {/* Orders */}
              {isLoadingOrders && syncedOrders.length === 0 && (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
                </div>
              )}

              {syncedOrders.length > 0 && (
                <div className="space-y-4 pt-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="w-5 h-5 text-amber-500" />
                      <h4 className="font-bold text-base text-foreground">
                        Orders &amp; purchased items ({filteredOrders.length})
                      </h4>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <div className="relative flex-1 sm:w-60">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" aria-hidden />
                        <Input
                          type="text"
                          aria-label="Search orders"
                          placeholder="Search items, order ID..."
                          className="pl-8 h-9 text-xs"
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                        />
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => exportBlinkitOrdersExcel(syncedOrders)}
                        className={`gap-1.5 ${brandBtn}`}
                        title="Export all Blinkit synced orders to Excel"
                      >
                        <Download className="w-3.5 h-3.5" /> Excel
                      </Button>
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="py-10 text-center space-y-1 rounded-2xl border border-dashed border-border">
                      <p className="font-bold text-foreground text-sm">No orders match your search</p>
                      <p className="text-xs text-muted-foreground">Try a different item name, order ID or date.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                      {filteredOrders.map((order, idx) => {
                        const isExpanded = expandedOrderId === order.orderId;
                        const parsedItems = parseItemsFromSummary(order.items);
                        const billAmt = order.billTotal || order.itemTotal || order.mrp || 0;
                        const savings = order.discount || (order.mrp > billAmt ? order.mrp - billAmt : 0);
                        const panelId = `modal-receipt-${order.orderId || idx}`;

                        return (
                          <div
                            key={order.orderId || idx}
                            className={`rounded-2xl border transition-all duration-200 overflow-hidden bg-card ${
                              isExpanded ? 'border-yellow-400/60 shadow-md' : 'border-border hover:border-yellow-500/40'
                            }`}
                          >
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-controls={panelId}
                              onClick={() => setExpandedOrderId(isExpanded ? null : order.orderId)}
                              className="w-full text-left p-3.5 sm:p-4 flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="hidden sm:flex w-10 h-10 rounded-xl bg-yellow-400/20 text-amber-500 border border-yellow-400/30 items-center justify-center shrink-0">
                                  <ShoppingBag className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono font-black text-amber-600 dark:text-yellow-400 text-sm">
                                      {order.blinkitOrder || `BK-${order.orderId}`}
                                    </span>
                                    <Badge variant="outline" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] font-bold uppercase gap-1">
                                      <CheckCircle2 className="w-3 h-3" /> Delivered
                                    </Badge>
                                    {savings > 0 && (
                                      <Badge variant="outline" className="bg-yellow-400/20 text-amber-700 dark:text-yellow-300 border-yellow-400/30 text-[10px] font-bold">
                                        Saved ₹{savings}
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-xs text-muted-foreground font-medium truncate mt-1">
                                    {parsedItems.map(i => (i.qty ? `${i.qty} ${i.name}` : i.name)).join(' • ')}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <div className="text-right">
                                  <div className="money font-black text-foreground text-base">₹{billAmt.toLocaleString('en-IN')}</div>
                                  <span className="text-[10px] text-muted-foreground font-semibold block">{order.placed || 'Delivered'}</span>
                                </div>
                                <span className="p-1.5 rounded-lg bg-muted text-foreground" aria-hidden>
                                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </span>
                              </div>
                            </button>

                            {isExpanded && (
                              <div id={panelId} className="border-t border-border bg-muted/40 p-4 space-y-4 animate-fade-in">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                  Purchased items ({parsedItems.length})
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {parsedItems.map((item, itemIdx) => (
                                    <div key={itemIdx} className="p-2 rounded-xl bg-card border border-border flex items-center justify-between gap-2.5">
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <ProductThumb name={item.name} className="w-8 h-8 rounded-lg object-cover border border-border shrink-0 bg-muted" />
                                        <span className="text-xs font-bold text-foreground truncate">{item.name}</span>
                                      </div>
                                      {item.qty && (
                                        <span className="px-2 py-0.5 rounded bg-yellow-400/20 text-amber-700 dark:text-yellow-300 font-mono text-[10px] font-black shrink-0">
                                          {item.qty}
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>

                                <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground font-medium">
                                    {order.mrp > 0 && <span>MRP: <strong className="text-foreground money">₹{order.mrp}</strong></span>}
                                    {order.discount > 0 && <span className="text-emerald-600 dark:text-emerald-400">Discount: <strong className="money">₹{order.discount}</strong></span>}
                                    <span>Payment: <strong className="text-foreground">{order.payment || 'UPI'}</strong></span>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setSelectedReceiptOrder(order)}
                                    className="gap-1.5 border-yellow-500/40 text-amber-700 dark:text-yellow-400"
                                  >
                                    <FileText className="w-3.5 h-3.5" /> Full invoice details
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: items inventory */}
          {activeTab === 'ITEMS' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card border border-yellow-500/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-yellow-400 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-foreground">Item catalog &amp; inventory preview</h4>
                    <p className="text-xs text-muted-foreground">
                      Aggregated breakdown of items across your Blinkit purchase history
                    </p>
                  </div>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" aria-hidden />
                  <Input
                    type="text"
                    aria-label="Search item catalog"
                    placeholder="Search item catalog..."
                    className="pl-9 text-xs"
                    value={catalogSearchQuery}
                    onChange={e => setCatalogSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {isLoadingOrders && syncedOrders.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
                </div>
              ) : filteredCatalogItems.length === 0 ? (
                <div className="py-12 text-center space-y-2 rounded-2xl border border-dashed border-border">
                  <div className="mx-auto w-12 h-12 rounded-2xl bg-yellow-400/15 text-amber-500 flex items-center justify-center">
                    <Package className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-foreground text-sm">No items found in catalog</p>
                  <p className="text-xs text-muted-foreground">Run a 1-click sync to extract items from your Blinkit account.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[500px] overflow-y-auto pr-1">
                  {filteredCatalogItems.map(item => (
                    <div
                      key={item.name}
                      className="p-3.5 rounded-2xl bg-card border border-border hover:border-yellow-500/50 transition-all flex flex-col justify-between gap-3 group overflow-hidden"
                    >
                      <div className="flex items-center gap-3">
                        <ProductThumb name={item.name} alt={item.name} className="w-14 h-14 rounded-xl object-cover border border-border shrink-0 group-hover:scale-105 transition-transform bg-muted shadow-sm" />
                        <div className="space-y-1 min-w-0 flex-1">
                          <span className="font-bold text-xs text-foreground line-clamp-2 group-hover:text-amber-500 transition-colors block">
                            {item.name}
                          </span>
                          <span className="inline-block px-2 py-0.5 rounded-md bg-yellow-400/20 text-amber-700 dark:text-yellow-300 font-mono text-[10px] font-black">
                            {item.occurrences} {item.occurrences === 1 ? 'order' : 'orders'}
                          </span>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-border flex items-center justify-between gap-2 text-[11px] text-muted-foreground font-medium">
                        <span>Pack: <strong className="text-foreground">{item.sampleQty}</strong></span>
                        <span className="truncate">Last: <strong className="text-foreground">{item.lastOrdered}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: quick entry */}
          {activeTab === 'QUICK' && (
            <form onSubmit={handleQuickSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bk-amount" className={labelCls}>Total order amount (₹) *</label>
                  <Input
                    id="bk-amount"
                    required
                    type="number" step="0.01" min="1"
                    placeholder="e.g. 450"
                    className="font-mono font-bold text-base"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="bk-order" className={labelCls}>Blinkit order ID (optional)</label>
                  <Input
                    id="bk-order"
                    type="text"
                    placeholder="e.g. 849201"
                    className="font-mono text-sm"
                    value={orderId}
                    onChange={e => setOrderId(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bk-items" className={labelCls}>Items summary</label>
                <Input
                  id="bk-items"
                  type="text"
                  placeholder="e.g. 2x Amul Milk, Nescafe Coffee, Sugar & Biscuits"
                  className="text-sm"
                  value={itemsText}
                  onChange={e => setItemsText(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span id="bk-pay-label" className={labelCls}>Payment mode</span>
                  <Select
                    value={paymentMode}
                    onValueChange={v => setPaymentMode(v as typeof paymentMode)}
                    ariaLabel="Payment mode"
                    options={[
                      { value: 'UPI', label: 'UPI (GPay / PhonePe / Paytm)' },
                      { value: 'CREDIT_CARD', label: 'Corporate credit card' },
                      { value: 'NET_BANKING', label: 'Net banking' },
                      { value: 'CASH', label: 'Petty cash' },
                    ]}
                  />
                </div>
                <div>
                  <label htmlFor="bk-date" className={labelCls}>Order date</label>
                  <Input
                    id="bk-date"
                    type="date"
                    className="text-xs"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="p-3 bg-yellow-400/10 rounded-xl border border-yellow-400/25 text-xs text-foreground flex items-center gap-2 font-medium">
                <ShoppingBag className="w-4 h-4 shrink-0 text-amber-500" />
                <span>Categorizes under <strong>Pantry &amp; Beverages</strong> and updates the <strong>Blinkit party account</strong>.</span>
              </div>

              <Button type="submit" disabled={!amount} className={`w-full h-11 text-xs ${brandBtn}`}>
                Log Blinkit order now
              </Button>
            </form>
          )}

          {/* TAB: SMS reader */}
          {activeTab === 'PARSE' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="bk-sms" className={labelCls}>Paste Blinkit order SMS or email invoice text</label>
                <textarea
                  id="bk-sms"
                  rows={5}
                  className="input text-xs font-mono resize-none"
                  placeholder={'Paste SMS text here, e.g.:\nYour Blinkit order #98421 of Rs. 540 for 2x Milk, Coffee, Tea bags was delivered.'}
                  value={rawText}
                  onChange={e => parseRawText(e.target.value)}
                />
              </div>

              {parsedData && parsedData.amount ? (
                <div className="p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/30 space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">Extracted details</span>
                    <Badge variant="outline" className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] font-bold gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Ready to log
                    </Badge>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div><dt className="inline text-muted-foreground">Total amount: </dt><dd className="inline"><strong className="money font-black text-foreground">₹{parsedData.amount}</strong></dd></div>
                    <div><dt className="inline text-muted-foreground">Order ID: </dt><dd className="inline"><strong className="font-mono text-amber-600 dark:text-yellow-400">{parsedData.orderId || 'Auto-generated'}</strong></dd></div>
                    <div className="sm:col-span-2"><dt className="inline text-muted-foreground">Items: </dt><dd className="inline"><strong className="text-foreground">{parsedData.items}</strong></dd></div>
                  </dl>
                  <Button type="button" onClick={handleParsedSubmit} className="w-full h-10 text-xs bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black">
                    Confirm &amp; save to database
                  </Button>
                </div>
              ) : rawText ? (
                <div role="alert" className="p-3 bg-destructive/10 border border-destructive/30 rounded-xl text-xs text-destructive flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Could not detect an amount in the text. Make sure it contains &quot;Rs. 500&quot; or &quot;₹500&quot;.</span>
                </div>
              ) : (
                <div className="p-6 text-center rounded-2xl border border-dashed border-border text-xs text-muted-foreground">
                  Details are extracted automatically as you paste.
                </div>
              )}
            </div>
          )}

          {/* TAB: email sync */}
          {activeTab === 'AUTO' && (
            <div className="p-5 bg-card rounded-2xl border border-border space-y-3">
              <div className="flex items-center gap-2 font-bold text-foreground text-sm">
                <Upload className="w-4 h-4 text-amber-500" /> Auto-forward email integration
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Set up a 1-minute Gmail forwarding rule so every Blinkit invoice email gets parsed and logged automatically into your database.
              </p>
              <div className="bg-muted/60 p-3.5 rounded-xl border border-border space-y-2">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Your dedicated ingestion email</p>
                <div className="flex items-center justify-between gap-2 bg-background px-3 py-2 rounded-lg font-mono text-xs text-amber-700 dark:text-yellow-400 font-bold border border-yellow-500/25">
                  <span className="truncate">blinkit-sync-tranzita@khata.app</span>
                  <button
                    type="button"
                    aria-label="Copy email address"
                    onClick={copyIngestEmail}
                    className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </Dialog>

      {/* Full receipt dialog */}
      <Dialog
        open={!!selectedReceiptOrder}
        onOpenChange={o => { if (!o) setSelectedReceiptOrder(null); }}
        className="max-w-md"
      >
        {selectedReceiptOrder && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b border-border pb-4 pr-8">
              <div className="w-10 h-10 rounded-xl bg-yellow-400 text-slate-950 flex items-center justify-center font-black text-xl shrink-0" aria-hidden>
                b
              </div>
              <div className="min-w-0">
                <DialogTitle>Blinkit order invoice</DialogTitle>
                <p className="text-xs text-amber-600 dark:text-yellow-400 font-mono font-bold mt-1 truncate">
                  {selectedReceiptOrder.blinkitOrder || `BK-${selectedReceiptOrder.orderId}`}
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-muted/50 border border-border">
                <span className="text-muted-foreground">Order placed</span>
                <span className="font-bold text-foreground text-right">{selectedReceiptOrder.placed || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-muted/50 border border-border">
                <span className="text-muted-foreground">Payment status &amp; mode</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-right">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {selectedReceiptOrder.payment || 'PAID'}
                </span>
              </div>
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Item breakdown</span>
                <div className="p-3 rounded-xl bg-muted/50 border border-border font-mono text-[11px] leading-relaxed text-foreground break-words max-h-48 overflow-y-auto">
                  {selectedReceiptOrder.items}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-between">
                <span className="font-bold text-foreground">Grand total billed</span>
                <span className="money-lg font-black text-amber-600 dark:text-yellow-400 text-lg">
                  ₹{(selectedReceiptOrder.billTotal || selectedReceiptOrder.itemTotal || selectedReceiptOrder.mrp).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <Button type="button" variant="outline" onClick={() => setSelectedReceiptOrder(null)} className="w-full text-xs">
              Close invoice
            </Button>
          </div>
        )}
      </Dialog>
    </>
  );
}
