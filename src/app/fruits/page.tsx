'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useKhata } from '@/context/KhataContext';
import {
  ArrowLeft, Download, Plus, Trash2, Apple, Calendar,
  Check, Sparkles, RefreshCw, Layers, Upload, FileSpreadsheet, ReceiptText,
  CheckCircle2, AlertCircle, X, Search, Filter, RotateCcw, TrendingUp, ShoppingBag, DollarSign, Clock, Database
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchJsonWithRetry } from '@/lib/fetchWithRetry';
import { excelSerialDate, fruitItemsKey, normalizeFruitDate } from '@/lib/fruitImport';
import { toast } from 'sonner';
import { downloadCSV } from '@/lib/excelExport';
import * as XLSX from 'xlsx';

export interface FruitItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  rate: number;
  total: number;
}

export interface FruitDayLog {
  id: string;
  date: string;
  dayOfWeek?: string;
  items: FruitItem[];
  dayTotal: number;
  paymentStatus: 'PAID' | 'PENDING';
}

const STORAGE_KEY = 'tranzita_fruit_logs_v5';
const DEFAULT_PAID_CUTOFF_DATE = '2026-08-10'; // 10-Aug-2026

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function parseFlexibleDate(val: any): { dateFormatted: string; dayOfWeek: string; jsDate: Date | null; isValid: boolean } {
  if (val === undefined || val === null) return { dateFormatted: '', dayOfWeek: '', jsDate: null, isValid: false };

  let jsDate: Date | null = null;

  if (val instanceof Date && !isNaN(val.getTime())) {
    jsDate = val;
  }

  const numVal = typeof val === 'number' ? val : (typeof val === 'string' && /^\d{5}$/.test(val.trim()) ? parseFloat(val.trim()) : NaN);
  if (!isNaN(numVal) && numVal > 35000 && numVal < 60000) {
    jsDate = excelSerialDate(numVal);
  }

  if (!jsDate) {
    const origStr = String(val).trim();
    if (!origStr) return { dateFormatted: '', dayOfWeek: '', jsDate: null, isValid: false };

    const cleanedStr = origStr.replace(/\s*[\-\/\.]\s*/g, '-').replace(/\s+/g, ' ').trim();
    const parts = cleanedStr.split(/[\-\s\/\.]+/);

    if (parts.length >= 3) {
      let [dayPart, monthPart, yearPart] = parts;
      const monthLower = monthPart.toLowerCase();

      if (MONTH_MAP[monthLower] !== undefined) {
        const monthIdx = MONTH_MAP[monthLower];
        const dayNum = parseInt(dayPart, 10) || 1;
        const yearNum = parseInt(yearPart, 10) || new Date().getFullYear();

        const candidate = new Date(yearNum, monthIdx, dayNum);
        if (!isNaN(candidate.getTime()) && candidate.getFullYear() > 1990) {
          jsDate = candidate;
        }
      } else {
        const dNum = parseInt(dayPart, 10);
        const mNum = parseInt(monthPart, 10);
        const yNum = parseInt(yearPart, 10);

        if (dNum > 0 && dNum <= 31 && mNum > 0 && mNum <= 12 && yNum >= 2020) {
          const candidate = new Date(yNum, mNum - 1, dNum);
          if (!isNaN(candidate.getTime())) {
            jsDate = candidate;
          }
        }
      }
    }

    if (!jsDate) {
      const candidate = new Date(cleanedStr);
      if (!isNaN(candidate.getTime()) && candidate.getFullYear() > 1990) {
        jsDate = candidate;
      }
    }
  }

  if (jsDate && !isNaN(jsDate.getTime()) && jsDate.getFullYear() > 1990) {
    return {
      ...formatDateResult(jsDate),
      jsDate,
      isValid: true,
    };
  }

  return { dateFormatted: '', dayOfWeek: '', jsDate: null, isValid: false };
}

function formatDateResult(jsDate: Date) {
  const day = String(jsDate.getDate()).padStart(2, '0');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = monthNames[jsDate.getMonth()];
  const year = jsDate.getFullYear();
  const dateFormatted = `${day}-${month}-${year}`;
  const dayOfWeek = jsDate.toLocaleDateString('en-US', { weekday: 'long' });
  return { dateFormatted, dayOfWeek };
}

function isDateOnOrBeforeCutoff(dateStr: string, cutoffStr: string = DEFAULT_PAID_CUTOFF_DATE): boolean {
  const parsedLog = parseFlexibleDate(dateStr);
  const parsedCutoff = parseFlexibleDate(cutoffStr);

  if (parsedLog.jsDate && parsedCutoff.jsDate) {
    return parsedLog.jsDate.getTime() <= parsedCutoff.jsDate.getTime();
  }
  return true;
}

function getUpcomingDay(targetDay: 1 | 3) {
  const d = new Date();
  const currentDay = d.getDay(); // 0 = Sun, 1 = Mon, 3 = Wed
  let diff = targetDay - currentDay;
  if (diff < 0) diff += 7;
  d.setDate(d.getDate() + diff);
  return d.toISOString().split('T')[0];
}

function parseNumber(val: any): number {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).replace(/[^0-9.]/g, '').trim();
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

export default function FruitsPage() {
  const router = useRouter();
  const { refreshTransactions } = useKhata();
  const [logs, setLogs] = useState<FruitDayLog[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSyncingDb, setIsSyncingDb] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDayFilter, setSelectedDayFilter] = useState<'ALL' | 'Monday' | 'Wednesday'>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');

  // Generate Slip / Bill for Pending Fruit Dues
  const handleGenerateSlipForPending = () => {
    const targetLogs = logs.filter(l => l.paymentStatus === 'PENDING');

    if (targetLogs.length === 0) {
      toast.info('No pending entries. All fruit purchases are already marked as paid.');
      return;
    }

    // Sort logs by date
    const sortedLogs = [...targetLogs].sort((a, b) => {
      const pA = parseFlexibleDate(a.date).jsDate?.getTime() || 0;
      const pB = parseFlexibleDate(b.date).jsDate?.getTime() || 0;
      return pA - pB;
    });

    const rawItems: Array<{ name: string; qty: number; unit?: string; rate: number; total?: number }> = [];
    sortedLogs.forEach(log => {
      log.items.forEach(it => {
        rawItems.push({
          name: it.name,
          qty: it.qty,
          unit: it.unit || 'Kg',
          rate: it.rate,
          total: it.total,
        });
      });
    });

    // Group items by name + rate + unit
    const itemGroupMap = new Map<string, { itemName: string; quantity: number; unit: string; rate: number; total: number }>();
    rawItems.forEach(it => {
      const name = (it.name || '').trim();
      const rate = Number(it.rate) || 0;
      const unit = (it.unit || 'Kg').trim();
      const key = `${name.toLowerCase()}_${rate}_${unit.toLowerCase()}`;

      if (itemGroupMap.has(key)) {
        const existing = itemGroupMap.get(key)!;
        existing.quantity += Number(it.qty) || 0;
        existing.total += Number(it.total || (it.qty * rate)) || 0;
      } else {
        itemGroupMap.set(key, {
          itemName: name,
          quantity: Number(it.qty) || 0,
          unit: unit,
          rate: rate,
          total: Number(it.total || (it.qty * rate)) || 0,
        });
      }
    });

    let sNoCounter = 1;
    const slipItemsList = Array.from(itemGroupMap.values()).map(it => ({
      id: `item-${Date.now()}-${Math.random()}`,
      sNo: `${sNoCounter++}.`,
      itemName: it.itemName,
      quantity: it.quantity,
      unit: it.unit,
      rate: it.rate,
      total: Math.round(it.total * 100) / 100,
    }));

    const todayStr = (() => {
      const d = new Date();
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    })();

    localStorage.setItem('tranzita_pending_slip_items', JSON.stringify({
      vendorName: 'RajNath Fruits Shop',
      invoiceType: 'INVOICE',
      invoiceDate: todayStr,
      topDateNotes: '',
      items: slipItemsList,
    }));

    router.push('/slip');
  };

  // New Log Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [logDate, setLogDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [items, setItems] = useState<Array<{ name: string; qty: number; unit: string; rate: number }>>([
    { name: 'Banana', qty: 5, unit: 'Dozen', rate: 70 },
    { name: 'Pear', qty: 5, unit: 'Kg', rate: 100 },
    { name: 'Papaya', qty: 5, unit: 'Kg', rate: 60 },
  ]);

  // Excel Import Modal State
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [formErrors, setFormErrors] = useState<{ form?: string; rows: Record<number, { name?: string; qty?: string; rate?: string }> }>({ rows: {} });
  const [importErrorMsg, setImportErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved fruit logs from SQL Database + localStorage
  useEffect(() => {
    const controller = new AbortController();
    async function loadFruitData() {
      let localLogs: FruitDayLog[] = [];
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          localLogs = JSON.parse(saved);
        }
      } catch (e) {
        console.error('Failed to load fruit logs from local:', e);
      }

      // Fetch from SQL database API /api/fruits
      try {
        // With nothing saved locally, keep the skeleton up and retry until the database answers.
        const resData = localLogs.length
          ? await fetch('/api/fruits').then(r => r.json())
          : await fetchJsonWithRetry('/api/fruits', { signal: controller.signal });
        {
          if (resData.success && Array.isArray(resData.data) && resData.data.length > 0) {
            const dbLogs: FruitDayLog[] = resData.data.map((log: any) => ({
              id: log.id,
              date: log.date,
              dayOfWeek: log.dayOfWeek || '',
              dayTotal: log.dayTotal,
              paymentStatus: log.paymentStatus || 'PAID',
              items: (log.items || []).map((it: any) => ({
                id: it.id,
                name: it.name,
                qty: it.qty,
                unit: it.unit,
                rate: it.rate,
                total: it.total,
              })),
            }));

            // Merge local and DB logs cleanly
            const logMap = new Map<string, FruitDayLog>();
            dbLogs.forEach(l => logMap.set(l.id, l));
            localLogs.forEach(l => {
              if (!logMap.has(l.id)) logMap.set(l.id, l);
            });

            setLogs(Array.from(logMap.values()));
            setIsLoaded(true);
            return;
          }
        }
      } catch (dbErr) {
        if (controller.signal.aborted) return;
        console.warn('Could not fetch DB fruit logs:', dbErr);
      }

      setLogs(localLogs);
      setIsLoaded(true);
    }

    loadFruitData();
    return () => controller.abort();
  }, []);

  // Save to localStorage whenever logs state updates
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
    }
  }, [logs, isLoaded]);

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (selectedDayFilter !== 'ALL') {
        if (log.dayOfWeek?.toLowerCase() !== selectedDayFilter.toLowerCase()) return false;
      }

      if (selectedStatusFilter !== 'ALL') {
        if (log.paymentStatus !== selectedStatusFilter) return false;
      }

      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase();
        const matchesDate = log.date.toLowerCase().includes(q) || (log.dayOfWeek || '').toLowerCase().includes(q);
        const matchesItem = log.items.some(item => item.name.toLowerCase().includes(q) || item.unit.toLowerCase().includes(q));
        return matchesDate || matchesItem;
      }

      return true;
    });
  }, [logs, selectedDayFilter, selectedStatusFilter, searchQuery]);

  // Financial Metrics
  const grandTotal = useMemo(() => {
    return filteredLogs.reduce((sum, log) => sum + log.dayTotal, 0);
  }, [filteredLogs]);

  const paidTotal = useMemo(() => {
    return filteredLogs.filter(l => l.paymentStatus === 'PAID').reduce((sum, log) => sum + log.dayTotal, 0);
  }, [filteredLogs]);

  const pendingTotal = useMemo(() => {
    return filteredLogs.filter(l => l.paymentStatus === 'PENDING').reduce((sum, log) => sum + log.dayTotal, 0);
  }, [filteredLogs]);

  const totalItemCount = useMemo(() => {
    return filteredLogs.reduce((sum, log) => sum + log.items.length, 0);
  }, [filteredLogs]);

  const updatePaymentStatus = async (ids: string[], paymentStatus: 'PAID' | 'PENDING') => {
    if (!ids.length || isSyncingDb) return false;
    setIsSyncingDb(true);
    try {
      const response = await fetch('/api/fruits', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, paymentStatus }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Failed to update fruit payment status.');
      const changed = new Set(ids);
      setLogs(prev => prev.map(log => changed.has(log.id) ? { ...log, paymentStatus } : log));
      try {
        await refreshTransactions();
      } catch (error) {
        console.error('Failed to refresh transactions:', error);
        toast.warning('Payment status saved, but the expense ledger could not be refreshed.');
      }
      return true;
    } catch (error) {
      console.error('Failed to update fruit payment status:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update fruit payment status.');
      return false;
    } finally {
      setIsSyncingDb(false);
    }
  };

  const togglePaymentStatus = (id: string) => {
    const log = logs.find(l => l.id === id);
    if (log) void updatePaymentStatus([id], log.paymentStatus === 'PAID' ? 'PENDING' : 'PAID');
  };

  const markPaidUpTo10Aug = async () => {
    const ids = logs.filter(l => l.paymentStatus === 'PENDING' &&
      parseFlexibleDate(l.date).isValid && isDateOnOrBeforeCutoff(l.date, DEFAULT_PAID_CUTOFF_DATE)).map(l => l.id);
    if (!ids.length) {
      toast.info('No unpaid fruit purchases up to 10-Aug-2026.');
      return;
    }
    if (await updatePaymentStatus(ids, 'PAID')) {
      toast.success('All fruit purchases up to 10-Aug-2026 are marked as paid.');
    }
  };

  // Handle adding new item row in form
  const handleAddItemRow = () => {
    setItems(prev => [...prev, { name: '', qty: 1, unit: 'Kg', rate: 0 }]);
  };

  // Handle removing item row
  const handleRemoveItemRow = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  // Pre-fill Standard Fruit Order Template (Banana, Pear, Papaya)
  const applyStandardFruitPreset = () => {
    setItems([
      { name: 'Banana', qty: 5, unit: 'Dozen', rate: 70 },
      { name: 'Pear', qty: 5, unit: 'Kg', rate: 100 },
      { name: 'Papaya', qty: 5, unit: 'Kg', rate: 60 },
    ]);
  };

  // Quick Open Modal for Monday or Wednesday
  const openFormForDay = (targetDay: 1 | 3) => {
    const targetDate = getUpcomingDay(targetDay);
    setLogDate(targetDate);
    applyStandardFruitPreset();
    setFormErrors({ rows: {} });
    setIsFormOpen(true);
  };

  // Submit new day log
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validItems = items.filter(it => it.name.trim().length > 0);
    const rowErrors: Record<number, { name?: string; qty?: string; rate?: string }> = {};
    items.forEach((it, idx) => {
      const filled = it.name.trim().length > 0;
      if (!filled && (Number(it.rate) > 0)) rowErrors[idx] = { ...rowErrors[idx], name: 'Enter a fruit name' };
      if (filled && !(Number(it.qty) > 0)) rowErrors[idx] = { ...rowErrors[idx], qty: 'Qty must be above 0' };
      if (filled && !(Number(it.rate) > 0)) rowErrors[idx] = { ...rowErrors[idx], rate: 'Enter a rate' };
    });
    if (validItems.length === 0) {
      setFormErrors({ form: 'Add at least one fruit item.', rows: rowErrors });
      return;
    }
    if (Object.keys(rowErrors).length > 0) {
      setFormErrors({ rows: rowErrors });
      return;
    }
    setFormErrors({ rows: {} });

    const formattedItems: FruitItem[] = validItems.map((it, idx) => ({
      id: `it-${Date.now()}-${idx}`,
      name: it.name.trim(),
      qty: Number(it.qty || 1),
      unit: it.unit || 'Kg',
      rate: Number(it.rate || 0),
      total: Number(it.qty || 1) * Number(it.rate || 0),
    }));

    const dayTotal = formattedItems.reduce((s, i) => s + i.total, 0);
    const dateParsed = parseFlexibleDate(logDate);
    const dateLabel = dateParsed.dateFormatted || logDate;
    const paymentStatus: 'PAID' | 'PENDING' = isDateOnOrBeforeCutoff(dateLabel, DEFAULT_PAID_CUTOFF_DATE) ? 'PAID' : 'PENDING';

    if (isSyncingDb) return;
    setIsSyncingDb(true);
    try {
      const response = await fetch('/api/fruits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: dateLabel,
          dayOfWeek: dateParsed.dayOfWeek,
          dayTotal,
          paymentStatus,
          items: formattedItems,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Failed to save fruit purchase.');
      }
      setLogs(prev => [result.data, ...prev]);
      setIsFormOpen(false);
      toast.success(`Fruit log saved for ${dateLabel} (₹${dayTotal.toLocaleString('en-IN')}).`);
      try {
        await refreshTransactions();
      } catch (error) {
        console.error('Failed to refresh transactions:', error);
        toast.warning('Fruit log saved, but the expense ledger could not be refreshed.');
      }
    } catch (apiErr) {
      console.error('Failed to save fruit purchase:', apiErr);
      toast.error(apiErr instanceof Error ? apiErr.message : 'Failed to save fruit purchase.');
    } finally {
      setIsSyncingDb(false);
    }
  };

  // ── Smart Excel / CSV File Import Handler ──────────────────
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportErrorMsg('');

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array', cellDates: false, raw: false });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rawRows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      if (rawRows.length === 0) {
        throw new Error('The uploaded file contains no data.');
      }

      const importedDayLogsMap: Map<string, { dayOfWeek: string; items: FruitItem[] }> = new Map();
      let currentDateFormatted = '';
      let currentDayOfWeek = '';

      for (let i = 0; i < rawRows.length; i++) {
        const row = rawRows[i];
        if (!row || row.length === 0) continue;

        const firstColVal = row[0];
        const secondColVal = row[1];

        const firstColStr = String(firstColVal || '').trim();
        const secondColStr = String(secondColVal || '').trim();

        if (firstColStr.match(/Weekly|Menus|Header|Daily|Plate/i) || secondColStr.match(/Menus|Plate/i)) {
          continue;
        }

        if (secondColStr.toLowerCase() === 'items' || secondColStr.toLowerCase() === 'fruit' || secondColStr.toLowerCase() === 'unit') {
          continue;
        }

        if (firstColVal !== undefined && firstColVal !== null && firstColStr.length > 0) {
          const parsed = parseFlexibleDate(firstColVal);
          if (parsed.isValid) {
            currentDateFormatted = parsed.dateFormatted;
            currentDayOfWeek = parsed.dayOfWeek;
          }
        }

        const fruitName = secondColStr || (firstColStr.match(/[a-zA-Z]/) && !firstColStr.match(/\d{4}/) && !firstColStr.match(/Total|Sum|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday/i) ? firstColStr : '');
        if (!fruitName || fruitName.match(/Total|Sum|Grand Total|Menus|Weekly|Date|Fruit|Items|Unit/i)) {
          continue;
        }

        const qty = parseNumber(row[2]) || 1;
        const unit = String(row[3] || 'Kg').trim() || 'Kg';
        const rate = parseNumber(row[4]) || 0;
        const subtotal = parseNumber(row[5]) || (qty * rate);

        if (rate === 0 && subtotal === 0) {
          continue;
        }

        if (!currentDateFormatted) {
          const todayParsed = parseFlexibleDate(new Date());
          currentDateFormatted = todayParsed.dateFormatted;
          currentDayOfWeek = todayParsed.dayOfWeek;
        }

        const itemObj: FruitItem = {
          id: `imp-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 4)}`,
          name: fruitName,
          qty,
          unit,
          rate,
          total: subtotal > 0 ? subtotal : qty * rate,
        };

        if (!importedDayLogsMap.has(currentDateFormatted)) {
          importedDayLogsMap.set(currentDateFormatted, { dayOfWeek: currentDayOfWeek, items: [] });
        }
        importedDayLogsMap.get(currentDateFormatted)!.items.push(itemObj);
      }

      if (importedDayLogsMap.size === 0) {
        throw new Error('Could not parse fruit purchase records from file. Please ensure dates are in Column A and Fruits in Column B.');
      }

      const newLogs: FruitDayLog[] = [];

      for (const [dateKey, data] of Array.from(importedDayLogsMap.entries())) {
        const dayTotal = data.items.reduce((s, it) => s + it.total, 0);
        const paymentStatus: 'PAID' | 'PENDING' = isDateOnOrBeforeCutoff(dateKey, DEFAULT_PAID_CUTOFF_DATE) ? 'PAID' : 'PENDING';

        const logObj: FruitDayLog = {
          id: `flog-imp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          date: dateKey,
          dayOfWeek: data.dayOfWeek,
          items: data.items,
          dayTotal,
          paymentStatus,
        };

        newLogs.push(logObj);
      }

      const response = await fetch('/api/fruits/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: newLogs }),
      });
      const result = await response.json();
      if (!response.ok || !result.success || !Array.isArray(result.logs)) {
        throw new Error(result.message || 'Could not save fruit purchases to the database.');
      }

      const savedLogs: FruitDayLog[] = result.logs.map((log: FruitDayLog) => ({
        ...log,
        dayOfWeek: log.dayOfWeek || '',
      }));
      const savedIds = new Set(savedLogs.map(log => log.id));
      const savedKeys = new Set(savedLogs.map(log =>
        JSON.stringify([normalizeFruitDate(log.date), fruitItemsKey(log.items), log.paymentStatus])
      ));
      setLogs(prev => [
        ...savedLogs,
        ...prev.filter(log => !savedIds.has(log.id) &&
          !(log.id.startsWith('flog-') && savedKeys.has(
            JSON.stringify([normalizeFruitDate(log.date), fruitItemsKey(log.items), log.paymentStatus])
          ))),
      ]);
      toast.success(`Saved ${result.inserted} new purchase dates; ${result.skipped} already existed and were left unchanged.`);
      setIsImportOpen(false);
      try {
        await refreshTransactions();
      } catch (error) {
        console.error('Failed to refresh vendor balances after fruit import:', error);
        toast.warning('Fruit purchases saved. Reload the page to refresh vendor balances.');
      }
    } catch (err: any) {
      setImportErrorMsg(err?.message || 'Failed to parse Excel file. Please check your sheet formatting.');
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Delete day log
  const handleDeleteLog = async (id: string) => {
    try {
      const response = await fetch(`/api/fruits?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Could not delete fruit purchase.');
      setLogs(prev => prev.filter(l => l.id !== id));
      toast.success('Fruit purchase entry deleted.');
      try {
        await refreshTransactions();
      } catch (error) {
        console.error('Failed to refresh vendor balances after fruit deletion:', error);
        toast.warning('Fruit purchase deleted. Reload the page to refresh vendor balances.');
      }
    } catch (error) {
      console.error('Failed to delete fruit purchase:', error);
      toast.error(error instanceof Error ? error.message : 'Could not delete fruit purchase.');
    }
  };

  // Clear all fruit logs
  const handleClearAllLogs = () => {
    setLogs([]);
    localStorage.removeItem(STORAGE_KEY);
    toast.success('All fruit purchase entries cleared.');
  };

  // Export structured Excel/CSV matching user screenshot
  const exportFruitRegisterExcel = () => {
    const headers = ['Date', 'Day', 'Item / Fruit Name', 'Quantity', 'Unit', 'Rate (INR)', 'Subtotal (INR)', 'Day Total (INR)', 'Payment Status'];
    const rows: (string | number)[][] = [];

    logs.forEach(log => {
      log.items.forEach((item, idx) => {
        const isLastItem = idx === log.items.length - 1;
        rows.push([
          idx === 0 ? log.date : '',
          idx === 0 ? (log.dayOfWeek || '') : '',
          item.name,
          item.qty,
          item.unit,
          item.rate,
          item.total,
          isLastItem ? `₹ ${log.dayTotal} /-` : '',
          idx === 0 ? log.paymentStatus : '',
        ]);
      });
    });

    const dateStr = new Date().toISOString().split('T')[0];
    downloadCSV(`Fruits_Purchase_Register_${dateStr}.csv`, headers, rows);
    toast.success('Fruit register exported.');
  };

  const nextMondayDate = getUpcomingDay(1);
  const nextWednesdayDate = getUpcomingDay(3);

  const pendingCount = filteredLogs.filter(l => l.paymentStatus === 'PENDING').length;
  const paidCountF = filteredLogs.length - pendingCount;
  const hasFilters = searchQuery.trim() !== '' || selectedDayFilter !== 'ALL' || selectedStatusFilter !== 'ALL';
  const formTotal = items.reduce((s, i) => s + (Number(i.qty || 0) * Number(i.rate || 0)), 0);
  const unitOptions = ['Kg', 'Dozen', 'Piece', 'Box'].map(u => ({ value: u, label: u }));

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedDayFilter('ALL');
    setSelectedStatusFilter('ALL');
  };

  const updateItem = (idx: number, patch: Partial<{ name: string; qty: number; unit: string; rate: number }>) => {
    setItems(prev => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
    setFormErrors(prev => ({ ...prev, rows: { ...prev.rows, [idx]: {} } }));
  };

  const openNewForm = () => {
    setLogDate(new Date().toISOString().split('T')[0]);
    applyStandardFruitPreset();
    setFormErrors({ rows: {} });
    setIsFormOpen(true);
  };

  const stats = [
    { label: 'Total fruit spend', value: `₹${grandTotal.toLocaleString('en-IN')}`, sub: `${filteredLogs.length} purchase dates`, tone: 'text-foreground' },
    { label: 'Paid', value: `₹${paidTotal.toLocaleString('en-IN')}`, sub: `${paidCountF} dates settled`, tone: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Pending dues', value: `₹${pendingTotal.toLocaleString('en-IN')}`, sub: `${pendingCount} dates pending`, tone: 'text-amber-600 dark:text-amber-400' },
    { label: 'Items purchased', value: String(totalItemCount), sub: 'Line items in view', tone: 'text-foreground' },
  ];

  const thCls = 'px-3 py-3 font-bold uppercase tracking-wider text-[10px]';

  return (
    <div className="bg-background min-h-screen pb-16">
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-8 space-y-6">

        {/* Header */}
        <header className="page-header flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
            </Link>
            <h1 className="section-title flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Apple className="w-5 h-5" />
              </span>
              Fruits Register
            </h1>
            <p className="section-sub">
              Monday &amp; Wednesday office fruit purchases. Entries up to 10-Aug-2026 count as paid.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsImportOpen(true)} className="gap-1.5">
              <Upload className="w-4 h-4" /> Import
            </Button>
            <Button variant="outline" size="sm" onClick={exportFruitRegisterExcel} disabled={logs.length === 0} className="gap-1.5">
              <Download className="w-4 h-4" /> Export
            </Button>
            <Button variant="outline" size="sm" onClick={markPaidUpTo10Aug} disabled={logs.length === 0 || isSyncingDb} className="gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Mark paid till 10-Aug
            </Button>
            <Button size="sm" onClick={openNewForm} className="gap-1.5">
              <Plus className="w-4 h-4" /> Add fruit log
            </Button>
          </div>
        </header>

        {/* Quick log */}
        <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-emerald-500">
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">Next scheduled orders</p>
            <p className="text-xs text-muted-foreground">Prefills the Banana, Pear and Papaya template for the upcoming day.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => openFormForDay(1)} className="gap-1.5">
              <Calendar className="w-4 h-4" /> Monday ({nextMondayDate})
            </Button>
            <Button variant="secondary" size="sm" onClick={() => openFormForDay(3)} className="gap-1.5">
              <Calendar className="w-4 h-4" /> Wednesday ({nextWednesdayDate})
            </Button>
          </div>
        </Card>

        {/* Summary stats */}
        <section aria-label="Summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {!isLoaded
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
            : stats.map(st => (
              <Card key={st.label} className="p-4 md:p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{st.label}</p>
                <p className={`money-lg mt-2 ${st.tone}`}>{st.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{st.sub}</p>
                {st.label === 'Pending dues' && pendingCount > 0 && (
                  <Button size="sm" variant="outline" onClick={handleGenerateSlipForPending} className="mt-3 w-full gap-1.5">
                    <ReceiptText className="w-3.5 h-3.5" /> Generate slip
                  </Button>
                )}
              </Card>
            ))}
        </section>

        {/* Filters */}
        <div className="sticky top-16 z-20 -mx-1 px-1 py-2 bg-background/90 backdrop-blur">
          <Card className="p-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="relative w-full lg:w-80">
                <label htmlFor="fruit-search" className="sr-only">Search fruit entries</label>
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <input
                  id="fruit-search"
                  type="text"
                  placeholder="Search fruit, date or day"
                  className="input pl-9 pr-9 text-xs"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                <div role="group" aria-label="Payment status filter" className="flex items-center gap-1 bg-muted p-1 rounded-xl">
                  {(['ALL', 'PAID', 'PENDING'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={selectedStatusFilter === st}
                      onClick={() => setSelectedStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedStatusFilter === st
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      {st === 'ALL' ? 'All' : st === 'PAID' ? 'Paid' : 'Pending'}
                    </button>
                  ))}
                </div>

                <div role="group" aria-label="Day filter" className="flex items-center gap-1 bg-muted p-1 rounded-xl">
                  {(['ALL', 'Monday', 'Wednesday'] as const).map(day => (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={selectedDayFilter === day}
                      onClick={() => setSelectedDayFilter(day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedDayFilter === day
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      {day === 'ALL' ? 'All days' : day.slice(0, 3)}
                    </button>
                  ))}
                </div>

                {hasFilters && (
                  <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1">
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </Button>
                )}
                {logs.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setClearAllOpen(true)} className="gap-1 text-destructive hover:text-destructive">
                    <Trash2 className="w-3.5 h-3.5" /> Clear all
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Register */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-1.5 h-5 rounded-full bg-emerald-500 shrink-0" />
              <h2 className="font-bold text-sm text-foreground truncate">Fruit purchases</h2>
            </div>
            <Badge variant="secondary" className="text-[11px]">{filteredLogs.length} of {logs.length} dates</Badge>
          </div>

          {!isLoaded ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-16 px-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                {hasFilters ? <Filter className="w-5 h-5" /> : <Apple className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  {hasFilters ? 'No matching entries' : 'No fruit purchases yet'}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                  {hasFilters
                    ? 'Try a different search term or reset the filters.'
                    : 'Import an Excel sheet or log your first Monday or Wednesday order.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                {hasFilters ? (
                  <Button size="sm" variant="outline" onClick={resetFilters}>Reset filters</Button>
                ) : (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setIsImportOpen(true)} className="gap-1.5">
                      <Upload className="w-3.5 h-3.5" /> Import Excel
                    </Button>
                    <Button size="sm" onClick={() => openFormForDay(1)} className="gap-1.5">
                      <Plus className="w-3.5 h-3.5" /> Log Monday order
                    </Button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-muted/60 text-muted-foreground border-b border-border">
                    <th scope="col" className={`${thCls} w-32`}>Date</th>
                    <th scope="col" className={thCls}>Fruit</th>
                    <th scope="col" className={`${thCls} text-right w-20`}>Qty</th>
                    <th scope="col" className={`${thCls} w-20`}>Unit</th>
                    <th scope="col" className={`${thCls} text-right w-24`}>Rate</th>
                    <th scope="col" className={`${thCls} text-right w-28`}>Subtotal</th>
                    <th scope="col" className={`${thCls} text-right w-32`}>Day total</th>
                    <th scope="col" className={`${thCls} text-center w-28`}>Status</th>
                    <th scope="col" className="px-3 py-3 w-12"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map(log => {
                    const isPaid = log.paymentStatus === 'PAID';
                    return log.items.map((item, itemIdx) => {
                      const isFirstRow = itemIdx === 0;
                      const rowSpan = log.items.length;
                      const isLast = itemIdx === log.items.length - 1;
                      return (
                        <tr
                          key={`${log.id}-${item.id}`}
                          className={`hover:bg-muted/40 transition-colors ${isLast ? 'border-b border-border' : 'border-b border-border/40'}`}
                        >
                          {isFirstRow && (
                            <td rowSpan={rowSpan} className="px-3 py-3 align-top border-r border-border/60 bg-muted/20">
                              <div className="font-bold text-sm text-foreground whitespace-nowrap">{log.date}</div>
                              {log.dayOfWeek && (
                                <span className="mt-1 inline-block text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                                  {log.dayOfWeek}
                                </span>
                              )}
                            </td>
                          )}
                          <td className="px-3 py-2.5 font-semibold text-foreground">{item.name}</td>
                          <td className="px-3 py-2.5 text-right money">{item.qty}</td>
                          <td className="px-3 py-2.5 text-muted-foreground">{item.unit}</td>
                          <td className="px-3 py-2.5 text-right money text-muted-foreground">₹{item.rate}</td>
                          <td className="px-3 py-2.5 text-right money font-semibold text-foreground">₹{item.total.toLocaleString('en-IN')}</td>
                          {isFirstRow && (
                            <td rowSpan={rowSpan} className="px-3 py-3 align-middle text-right border-l border-border/60">
                              <span className="money font-bold text-sm text-foreground whitespace-nowrap">₹{log.dayTotal.toLocaleString('en-IN')}</span>
                            </td>
                          )}
                          {isFirstRow && (
                            <td rowSpan={rowSpan} className="px-3 py-3 align-middle text-center">
                              <button
                                type="button"
                                onClick={() => togglePaymentStatus(log.id)}
                                disabled={isSyncingDb}
                                aria-label={`${log.date} is ${isPaid ? 'paid' : 'pending'}. Click to mark as ${isPaid ? 'pending' : 'paid'}`}
                                title="Click to toggle paid / pending"
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isPaid
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/25'}`}
                              >
                                {isPaid ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                {isPaid ? 'Paid' : 'Pending'}
                              </button>
                            </td>
                          )}
                          {isFirstRow && (
                            <td rowSpan={rowSpan} className="px-2 py-3 align-middle text-center">
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(log.id)}
                                aria-label={`Delete fruit log for ${log.date}`}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    });
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Import dialog */}
      <Dialog
        open={isImportOpen}
        onOpenChange={o => { if (!isImporting) { setIsImportOpen(o); if (!o) setImportErrorMsg(''); } }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> Import fruit sheet
          </DialogTitle>
          <DialogDescription>
            Dates in column A and fruit names in column B. Dates on or before 10-Aug-2026 become Paid, later dates Pending.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="w-full border-2 border-dashed border-border hover:border-primary/60 hover:bg-primary/5 p-8 rounded-2xl text-center transition-colors space-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <span className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              {isImporting ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            </span>
            <span className="block text-sm font-bold text-foreground">
              {isImporting ? 'Parsing and saving...' : 'Choose an Excel or CSV file'}
            </span>
            <span className="block text-xs text-muted-foreground">.xlsx, .xls or .csv</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            className="hidden"
            aria-label="Fruit sheet file"
            onChange={handleFileUpload}
          />
          {importErrorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 flex items-start gap-2 text-xs text-destructive font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{importErrorMsg}</span>
            </div>
          )}
        </div>
      </Dialog>

      {/* Add log dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Apple className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> Log fruit purchase
          </DialogTitle>
          <DialogDescription>Add the items bought on this date. Totals are calculated for you.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label htmlFor="fruit-log-date" className="block text-xs font-bold text-muted-foreground mb-1">Order date</label>
              <input
                id="fruit-log-date"
                type="date"
                required
                className="input text-xs font-mono font-bold"
                value={logDate}
                onChange={e => setLogDate(e.target.value)}
              />
            </div>
            <div className="flex gap-1.5">
              {([['Mon', nextMondayDate], ['Wed', nextWednesdayDate]] as const).map(([lbl, d]) => (
                <button
                  key={lbl}
                  type="button"
                  aria-pressed={logDate === d}
                  onClick={() => setLogDate(d)}
                  className={`px-3 h-10 rounded-xl text-xs font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${logDate === d
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background border-input text-muted-foreground hover:text-foreground'}`}
                >
                  {lbl} ({d})
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">Fruit items</span>
              <div className="flex items-center gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={applyStandardFruitPreset} className="gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Standard preset
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={handleAddItemRow} className="gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add row
                </Button>
              </div>
            </div>

            {formErrors.form && (
              <p role="alert" className="text-xs font-semibold text-destructive">{formErrors.form}</p>
            )}

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {items.map((it, idx) => {
                const err = formErrors.rows[idx] || {};
                const errCls = (e?: string) => (e ? 'border-destructive' : '');
                return (
                  <div key={idx} className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-start bg-muted/40 p-2 rounded-xl border border-border/60">
                    <div className="col-span-6 sm:col-span-4">
                      <label htmlFor={`fi-name-${idx}`} className="sr-only">Fruit name, row {idx + 1}</label>
                      <input
                        id={`fi-name-${idx}`}
                        type="text"
                        placeholder="Fruit (e.g. Banana)"
                        aria-invalid={!!err.name}
                        className={`input text-xs ${errCls(err.name)}`}
                        value={it.name}
                        onChange={e => updateItem(idx, { name: e.target.value })}
                      />
                      {err.name && <p className="text-[11px] text-destructive mt-1">{err.name}</p>}
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <label htmlFor={`fi-qty-${idx}`} className="sr-only">Quantity, row {idx + 1}</label>
                      <input
                        id={`fi-qty-${idx}`}
                        type="number"
                        placeholder="Qty"
                        min="0.1"
                        step="any"
                        aria-invalid={!!err.qty}
                        className={`input text-xs font-mono ${errCls(err.qty)}`}
                        value={it.qty || ''}
                        onChange={e => updateItem(idx, { qty: Number(e.target.value) })}
                      />
                      {err.qty && <p className="text-[11px] text-destructive mt-1">{err.qty}</p>}
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <Select
                        ariaLabel={`Unit, row ${idx + 1}`}
                        value={it.unit}
                        onValueChange={v => updateItem(idx, { unit: v })}
                        options={unitOptions}
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <label htmlFor={`fi-rate-${idx}`} className="sr-only">Rate in rupees, row {idx + 1}</label>
                      <input
                        id={`fi-rate-${idx}`}
                        type="number"
                        placeholder="Rate (₹)"
                        min="0"
                        step="any"
                        aria-invalid={!!err.rate}
                        className={`input text-xs font-mono ${errCls(err.rate)}`}
                        value={it.rate || ''}
                        onChange={e => updateItem(idx, { rate: Number(e.target.value) })}
                      />
                      {err.rate && <p className="text-[11px] text-destructive mt-1">{err.rate}</p>}
                    </div>
                    <div className="col-span-6 sm:col-span-1 flex sm:justify-center justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(idx)}
                        aria-label={`Remove row ${idx + 1}`}
                        className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 flex items-center justify-between border-t border-border">
            <span className="text-xs font-bold text-muted-foreground">Day total</span>
            <span className="money text-lg font-bold text-emerald-600 dark:text-emerald-400">₹{formTotal.toLocaleString('en-IN')}</span>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setIsFormOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={isSyncingDb} className="gap-1.5"><Check className="w-4 h-4" /> Save entry</Button>
          </DialogFooter>
        </form>
      </Dialog>

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="Delete this entry?"
        description="This fruit purchase entry will be removed from the register and database."
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          const id = pendingDeleteId;
          setPendingDeleteId(null);
          if (id) handleDeleteLog(id);
        }}
      />
      <ConfirmDialog
        open={clearAllOpen}
        title="Clear all entries?"
        description="All fruit purchase entries in this register will be removed from this browser."
        confirmLabel="Clear all"
        onCancel={() => setClearAllOpen(false)}
        onConfirm={() => { setClearAllOpen(false); handleClearAllLogs(); }}
      />
    </div>
  );
}
