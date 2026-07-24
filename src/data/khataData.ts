export type LogStatus = 'PENDING' | 'SUCCESS' | 'REJECTED';

export interface LogEntry {
  id: string;
  transactionId: string;
  status: LogStatus;
  note: string;
  reason?: string; // Populated when status is REJECTED
  createdAt: string; // ISO date string
  createdBy: string;
}

export interface TransactionType {
  id: string;
  type: 'EXPENSE' | 'PAYMENT_OUT' | 'REFUND_IN';
  title: string;
  category: string;
  vendorId: string;
  vendorName: string;
  amount: number;
  paidAmount: number;
  status: 'PAID' | 'PENDING' | 'PARTIAL';
  paymentMode: 'UPI' | 'NET_BANKING' | 'CASH' | 'NET_30' | 'CREDIT_CARD';
  date: string;
  invoiceNo?: string;
  notes?: string;
  gstAmount: number;
}

export interface VendorType {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  category: string;
  totalBilled: number;
  totalPaid: number;
  pendingBalance: number;
}

export interface CategoryBudget {
  category: string;
  iconName: string;
  monthlyLimit: number;
  currentSpend: number;
  color: string;
}

// ─── Start fresh — no dummy data ───────────────────────────
export const INITIAL_LOGS: LogEntry[] = [];

export const INITIAL_VENDORS: VendorType[] = [];

export const INITIAL_TRANSACTIONS: TransactionType[] = [];

// Category budgets with zero spend — edit limits as needed
export const CATEGORIES_BUDGET: CategoryBudget[] = [
  { category: 'Pantry & Beverages',      iconName: 'Coffee',   monthlyLimit: 50000,  currentSpend: 0, color: 'emerald' },
  { category: 'Stationery & Paper',       iconName: 'FileText', monthlyLimit: 30000,  currentSpend: 0, color: 'blue'    },
  { category: 'Electronics & IT',         iconName: 'Laptop',   monthlyLimit: 100000, currentSpend: 0, color: 'purple'  },
  { category: 'Cleaning & Housekeeping',  iconName: 'Sparkles', monthlyLimit: 20000,  currentSpend: 0, color: 'amber'   },
  { category: 'Furniture & Breakroom',    iconName: 'Armchair', monthlyLimit: 40000,  currentSpend: 0, color: 'rose'    },
  { category: 'Utilities & Maintenance',  iconName: 'Wrench',   monthlyLimit: 15000,  currentSpend: 0, color: 'cyan'    },
];
