'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  TransactionType,
  VendorType,
  CategoryBudget,
  LogEntry,
  INITIAL_TRANSACTIONS,
  INITIAL_VENDORS,
  INITIAL_LOGS,
  CATEGORIES_BUDGET,
} from '@/data/khataData';
import {
  subscribeTransactions,
  subscribeVendors,
  subscribeLogs,
  saveTransactionToFirebase,
  deleteTransactionFromFirebase,
  saveVendorToFirebase,
  saveLogToFirebase,
  deleteLogFromFirebase,
} from '@/lib/firebaseService';

interface KhataContextType {
  transactions: TransactionType[];
  vendors: VendorType[];
  categoriesBudget: CategoryBudget[];
  logs: LogEntry[];
  totalExpenses: number;
  totalYouWillGive: number;
  totalYouWillGet: number;
  totalGSTCredit: number;
  isFirebaseConnected: boolean;
  addTransaction: (tx: Omit<TransactionType, 'id'>) => void;
  settleVendorPayment: (vendorId: string, amount: number, paymentMode: TransactionType['paymentMode'], notes?: string) => void;
  deleteTransaction: (id: string) => void;
  addVendor: (vendor: Omit<VendorType, 'id' | 'totalBilled' | 'totalPaid' | 'pendingBalance'>) => void;
  getVendorById: (id: string) => VendorType | undefined;
  getVendorTransactions: (vendorId: string) => TransactionType[];
  // Log methods
  addLog: (log: Omit<LogEntry, 'id'>) => void;
  getLogsForTransaction: (transactionId: string) => LogEntry[];
  deleteLog: (logId: string) => void;
}

const KhataContext = createContext<KhataContextType | undefined>(undefined);

export const KhataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useState<TransactionType[]>(INITIAL_TRANSACTIONS);
  const [vendors, setVendors] = useState<VendorType[]>(INITIAL_VENDORS);
  const [categoriesBudget] = useState<CategoryBudget[]>(CATEGORIES_BUDGET);
  const [logs, setLogs] = useState<LogEntry[]>(INITIAL_LOGS);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(false);

  // ── Firebase Realtime Subscriptions ─────────────────────────
  useEffect(() => {
    const unsubTx = subscribeTransactions((remoteTxs) => {
      if (remoteTxs && remoteTxs.length > 0) {
        setTransactions(remoteTxs);
        setIsFirebaseConnected(true);
      }
    });

    const unsubV = subscribeVendors((remoteVendors) => {
      if (remoteVendors && remoteVendors.length > 0) {
        setVendors(remoteVendors);
        setIsFirebaseConnected(true);
      }
    });

    const unsubL = subscribeLogs((remoteLogs) => {
      if (remoteLogs && remoteLogs.length > 0) {
        setLogs(remoteLogs);
        setIsFirebaseConnected(true);
      }
    });

    return () => {
      if (typeof unsubTx === 'function') unsubTx();
      if (typeof unsubV === 'function') unsubV();
      if (typeof unsubL === 'function') unsubL();
    };
  }, []);

  // ── Computed metrics ──────────────────────────────────────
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
  const addTransaction = (txData: Omit<TransactionType, 'id'>) => {
    const newTx: TransactionType = {
      ...txData,
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
    };

    setTransactions(prev => [newTx, ...prev]);
    saveTransactionToFirebase(newTx);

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
          saveVendorToFirebase(updatedVendor);
          return updatedVendor;
        })
      );
    }

    // Auto-create first "Pending" log
    const newLog: LogEntry = {
      id: `LOG-${Date.now()}`,
      transactionId: newTx.id,
      status: 'PENDING',
      note: 'Entry created. Awaiting confirmation.',
      createdAt: new Date().toISOString(),
      createdBy: 'System',
    };
    setLogs(prev => [newLog, ...prev]);
    saveLogToFirebase(newLog);
  };

  const settleVendorPayment = (
    vendorId: string,
    amount: number,
    paymentMode: TransactionType['paymentMode'],
    notes?: string
  ) => {
    const vendor = vendors.find(v => v.id === vendorId);
    if (!vendor) return;

    addTransaction({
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

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
    deleteTransactionFromFirebase(id);

    setLogs(prev => {
      const logsToDelete = prev.filter(l => l.transactionId === id);
      logsToDelete.forEach(l => deleteLogFromFirebase(l.id));
      return prev.filter(l => l.transactionId !== id);
    });
  };

  // ── Vendors ───────────────────────────────────────────────
  const addVendor = (vData: Omit<VendorType, 'id' | 'totalBilled' | 'totalPaid' | 'pendingBalance'>) => {
    const newVendor: VendorType = {
      ...vData,
      id: `v-${Date.now()}`,
      totalBilled: 0,
      totalPaid: 0,
      pendingBalance: 0,
    };
    setVendors(prev => [...prev, newVendor]);
    saveVendorToFirebase(newVendor);
  };

  const getVendorById = (id: string) => vendors.find(v => v.id === id);

  const getVendorTransactions = (vendorId: string) =>
    transactions.filter(t => t.vendorId === vendorId);

  // ── Logs ──────────────────────────────────────────────────
  const addLog = (logData: Omit<LogEntry, 'id'>) => {
    const newLog: LogEntry = { ...logData, id: `LOG-${Date.now()}` };
    setLogs(prev => [newLog, ...prev]);
    saveLogToFirebase(newLog);
  };

  const getLogsForTransaction = (transactionId: string) =>
    logs.filter(l => l.transactionId === transactionId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const deleteLog = (logId: string) => {
    setLogs(prev => prev.filter(l => l.id !== logId));
    deleteLogFromFirebase(logId);
  };

  return (
    <KhataContext.Provider value={{
      transactions, vendors, categoriesBudget, logs,
      totalExpenses, totalYouWillGive, totalYouWillGet, totalGSTCredit,
      isFirebaseConnected,
      addTransaction, settleVendorPayment, deleteTransaction,
      addVendor, getVendorById, getVendorTransactions,
      addLog, getLogsForTransaction, deleteLog,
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
