'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  TransactionType,
  VendorType,
  CategoryBudget,
  INITIAL_TRANSACTIONS,
  INITIAL_VENDORS,
  CATEGORIES_BUDGET,
} from '@/data/khataData';
import { toast } from 'sonner';
import { fetchJsonWithRetry } from '@/lib/fetchWithRetry';

interface KhataContextType {
  transactions: TransactionType[];
  vendors: VendorType[];
  categoriesBudget: CategoryBudget[];
  isLoading: boolean;
  totalExpenses: number;
  totalYouWillGive: number;
  totalYouWillGet: number;
  totalGSTCredit: number;
  isSQLConnected: boolean;
  refreshTransactions: () => Promise<void>;
  addTransaction: (tx: Omit<TransactionType, 'id'>) => Promise<void>;
  settleVendorPayment: (vendorId: string, amount: number, paymentMode: TransactionType['paymentMode'], notes?: string) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addVendor: (vendor: Omit<VendorType, 'id' | 'totalBilled' | 'totalPaid' | 'pendingBalance'>) => Promise<void>;
  deleteVendor: (id: string) => Promise<void>;
  getVendorById: (id: string) => VendorType | undefined;
  getVendorTransactions: (vendorId: string) => TransactionType[];
}

const KhataContext = createContext<KhataContextType | undefined>(undefined);

export const KhataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useState<TransactionType[]>(INITIAL_TRANSACTIONS);
  const [vendors, setVendors] = useState<VendorType[]>(INITIAL_VENDORS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSQLConnected, setIsSQLConnected] = useState(true);

  // ── Fetch Initial SQL Database Data ─────────────────────────
  useEffect(() => {
    const controller = new AbortController();
    const options = {
      signal: controller.signal,
      onSlow: () => {
        setIsSQLConnected(false);
        toast.loading('Connecting to the database…', { id: 'db-connect', description: 'Retrying until your data loads.' });
      },
    };

    async function loadSQLData() {
      try {
        const [dataTx, dataV] = await Promise.all([
          fetchJsonWithRetry('/api/transactions', options),
          fetchJsonWithRetry('/api/vendors', options),
        ]);

        if (!dataTx.success || !Array.isArray(dataTx.data) || !dataV.success || !Array.isArray(dataV.data)) {
          throw new Error('Database returned an invalid response.');
        }
        setTransactions(dataTx.data);
        setVendors(dataV.data);
        setIsSQLConnected(true);
        setIsLoading(false);
        toast.dismiss('db-connect');
      } catch (err) {
        if (!controller.signal.aborted) {
          console.warn('Could not fetch from SQL server API:', err);
          setIsSQLConnected(false);
          toast.error('Could not load data from the database.');
        }
      }
    }

    loadSQLData();
    return () => {
      controller.abort();
      toast.dismiss('db-connect');
    };
  }, []);

  // ── Computed metrics ──────────────────────────────────────
  // Category budgets: spend is computed live from this month's expenses.
  const monthKey = new Date().toISOString().slice(0, 7);
  const categoriesBudget: CategoryBudget[] = CATEGORIES_BUDGET.map(cat => ({
    ...cat,
    currentSpend: transactions
      .filter(t => t.type === 'EXPENSE' && t.category === cat.category && (t.date || '').startsWith(monthKey))
      .reduce((sum, t) => sum + t.amount, 0),
  }));

  const totalExpenses = transactions
    .filter(t => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalYouWillGive = vendors.reduce(
    (sum, v) => (v.pendingBalance > 0 ? sum + v.pendingBalance : sum),
    0
  );

  const totalYouWillGet = vendors.reduce(
    (sum, v) => (v.pendingBalance < 0 ? sum + Math.abs(v.pendingBalance) : sum),
    0
  );

  const totalGSTCredit = transactions.reduce((sum, t) => sum + t.gstAmount, 0);

  // ── Transactions ──────────────────────────────────────────
  const refreshTransactions = async () => {
    const response = await fetch('/api/transactions');
    const data = await response.json();
    if (!response.ok || !data.success || !Array.isArray(data.data)) {
      throw new Error(data.message || 'Failed to refresh transactions');
    }
    setTransactions(data.data);
  };

  const addTransaction = async (txData: Omit<TransactionType, 'id'>) => {
    const generatedId = `TXN-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTx: TransactionType = {
      ...txData,
      id: generatedId,
    };

    // 1. Update local UI state
    setTransactions(prev => [newTx, ...prev]);

    // 2. Persist to Local SQL Database via API
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newTx, refId: newTx.id }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Failed to save transaction.');
      }
      toast.success(`Saved: ${newTx.title}`, { description: `₹${newTx.amount.toLocaleString('en-IN')} · ${newTx.vendorName}` });
    } catch (e) {
      console.error('Failed to post transaction to SQL database:', e);
      setTransactions(prev => prev.filter(t => t.id !== newTx.id));
      toast.error('Could not save to the database', { description: e instanceof Error ? e.message : undefined });
      return;
    }

    // Update vendor balance if linked
    if (txData.vendorId) {
      setVendors(prev =>
        prev.map(v => {
          if (v.id !== txData.vendorId) return v;
          let billed = v.totalBilled;
          let paid = v.totalPaid;
          if (txData.type === 'EXPENSE') {
            billed += txData.amount;
            paid += txData.paidAmount;
          } else if (txData.type === 'PAYMENT_OUT') {
            paid += txData.amount;
          }
          const updatedVendor = { ...v, totalBilled: billed, totalPaid: paid, pendingBalance: billed - paid };
          return updatedVendor;
        })
      );
    }

  };

  const settleVendorPayment = async (
    vendorId: string,
    amount: number,
    paymentMode: TransactionType['paymentMode'],
    notes?: string
  ) => {
    const vendor = vendors.find(v => v.id === vendorId);
    if (!vendor) return;

    await addTransaction({
      type: 'PAYMENT_OUT',
      title: `Payment Made to ${vendor.name}`,
      category: vendor.category,
      vendorId: vendor.id,
      vendorName: vendor.name,
      amount,
      paidAmount: amount,
      status: 'PAID',
      paymentMode,
      date: new Date().toISOString().split('T')[0],
      notes: notes || 'Paid off outstanding vendor ledger dues.',
      gstAmount: 0,
    });
  };

  const deleteTransaction = async (id: string) => {
    // Delete from SQL Database
    try {
      const response = await fetch(`/api/transactions?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Database rejected the deletion.');
      setTransactions(prev => prev.filter(t => t.id !== id));
      toast.success('Transaction deleted');
    } catch (e) {
      console.error('Failed to delete transaction from SQL database:', e);
      toast.error('Could not delete the transaction from the database.');
    }

  };

  // ── Vendors ───────────────────────────────────────────────
  const addVendor = async (vData: Omit<VendorType, 'id' | 'totalBilled' | 'totalPaid' | 'pendingBalance'>) => {
    const newVendor: VendorType = {
      ...vData,
      id: `v-${Date.now()}`,
      totalBilled: 0,
      totalPaid: 0,
      pendingBalance: 0,
    };
    // Save to Local SQL DB
    try {
      const response = await fetch('/api/vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newVendor),
      });
      const result = await response.json();
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Failed to save vendor.');
      }
      setVendors(prev => [...prev, result.data]);
      toast.success(`Vendor added: ${newVendor.name}`);
    } catch (e) {
      console.error('Failed to save vendor to SQL database:', e);
      toast.error('Could not save the vendor', { description: e instanceof Error ? e.message : undefined });
    }

  };

  const deleteVendor = async (id: string) => {
    try {
      const response = await fetch(`/api/vendors?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Database rejected the deletion.');
      setVendors(prev => prev.filter(v => v.id !== id));
    } catch (e) {
      console.error('Failed to delete vendor from SQL database:', e);
      toast.error('Could not delete the vendor from the database.');
    }
  };

  const getVendorById = (id: string) => vendors.find(v => v.id === id);

  const getVendorTransactions = (vendorId: string) => {
    const vendor = vendors.find(v => v.id === vendorId);
    if (!vendor) return transactions.filter(t => t.vendorId === vendorId);

    const vName = vendor.name.toLowerCase();
    return transactions.filter(t => {
      if (t.vendorId === vendorId) return true;
      if (t.vendorName && t.vendorName.toLowerCase().includes(vName)) return true;
      if (vName.includes('blinkit') && (t.title.toLowerCase().includes('blinkit') || (t.vendorName && t.vendorName.toLowerCase().includes('blinkit')))) return true;
      if (vName.includes('rajnath') && (t.title.toLowerCase().includes('fruit') || t.title.toLowerCase().includes('rajnath') || (t.vendorName && t.vendorName.toLowerCase().includes('rajnath')))) return true;
      return false;
    });
  };

  return (
    <KhataContext.Provider value={{
      transactions, vendors, categoriesBudget, isLoading,
      totalExpenses, totalYouWillGive, totalYouWillGet, totalGSTCredit,
      isSQLConnected, refreshTransactions,
      addTransaction, settleVendorPayment, deleteTransaction,
      addVendor, deleteVendor, getVendorById, getVendorTransactions,
    }}>
      {children}
    </KhataContext.Provider>
  );
};

export const useKhata = () => {
  const context = useContext(KhataContext);
  if (!context) throw new Error('useKhata must be used within a KhataProvider');
  return context;
};
