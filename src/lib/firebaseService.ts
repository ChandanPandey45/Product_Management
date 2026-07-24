import { db } from './firebase';
import {
  collection, doc, setDoc, deleteDoc, onSnapshot, query, orderBy
} from 'firebase/firestore';
import { TransactionType, VendorType, LogEntry } from '@/data/khataData';

// Firestore collection references
const TXN_COLLECTION = 'transactions';
const VENDOR_COLLECTION = 'vendors';
const LOG_COLLECTION = 'logs';

// ── Realtime Subscriptions ──────────────────────────────────
export const subscribeTransactions = (callback: (txs: TransactionType[]) => void) => {
  try {
    const q = query(collection(db, TXN_COLLECTION));
    return onSnapshot(q, (snapshot) => {
      const txs: TransactionType[] = [];
      snapshot.forEach((docSnap) => {
        txs.push(docSnap.data() as TransactionType);
      });
      callback(txs);
    }, (error) => {
      console.warn('Firebase Firestore Offline/Fallback Mode:', error.message);
    });
  } catch (e) {
    console.warn('Firebase fallback mode active.');
    return () => {};
  }
};

export const subscribeVendors = (callback: (vendors: VendorType[]) => void) => {
  try {
    const q = query(collection(db, VENDOR_COLLECTION));
    return onSnapshot(q, (snapshot) => {
      const vendors: VendorType[] = [];
      snapshot.forEach((docSnap) => {
        vendors.push(docSnap.data() as VendorType);
      });
      callback(vendors);
    }, (error) => {
      console.warn('Firebase Firestore Offline/Fallback Mode:', error.message);
    });
  } catch (e) {
    return () => {};
  }
};

export const subscribeLogs = (callback: (logs: LogEntry[]) => void) => {
  try {
    const q = query(collection(db, LOG_COLLECTION));
    return onSnapshot(q, (snapshot) => {
      const logs: LogEntry[] = [];
      snapshot.forEach((docSnap) => {
        logs.push(docSnap.data() as LogEntry);
      });
      callback(logs);
    }, (error) => {
      console.warn('Firebase Firestore Offline/Fallback Mode:', error.message);
    });
  } catch (e) {
    return () => {};
  }
};

// ── Write Operations ─────────────────────────────────────────
export const saveTransactionToFirebase = async (tx: TransactionType) => {
  try {
    await setDoc(doc(db, TXN_COLLECTION, tx.id), tx);
  } catch (e) {
    console.warn('Firebase save transaction failed (operating offline cache)', e);
  }
};

export const deleteTransactionFromFirebase = async (id: string) => {
  try {
    await deleteDoc(doc(db, TXN_COLLECTION, id));
  } catch (e) {
    console.warn('Firebase delete transaction failed', e);
  }
};

export const saveVendorToFirebase = async (vendor: VendorType) => {
  try {
    await setDoc(doc(db, VENDOR_COLLECTION, vendor.id), vendor);
  } catch (e) {
    console.warn('Firebase save vendor failed', e);
  }
};

export const saveLogToFirebase = async (log: LogEntry) => {
  try {
    await setDoc(doc(db, LOG_COLLECTION, log.id), log);
  } catch (e) {
    console.warn('Firebase save log failed', e);
  }
};

export const deleteLogFromFirebase = async (logId: string) => {
  try {
    await deleteDoc(doc(db, LOG_COLLECTION, logId));
  } catch (e) {
    console.warn('Firebase delete log failed', e);
  }
};
