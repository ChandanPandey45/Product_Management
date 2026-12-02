import type { TransactionType } from '@/data/khataData';

export interface FruitBill {
  dayTotal: number;
  paymentStatus: 'PAID' | 'PENDING';
}

export const isFruitRegisterTransaction = (t: TransactionType) =>
  t.notes?.startsWith('Fruit Register entry.') || t.notes?.startsWith('Logged via Fruits Register.');

export function pendingBills(transactions: TransactionType[], fruitBills: FruitBill[]) {
  const expenses = transactions.filter(t =>
    t.type === 'EXPENSE' &&
    t.status !== 'PAID' &&
    !isFruitRegisterTransaction(t)
  );
  const outstanding = expenses
    .map(t => Math.max(0, t.amount - (t.paidAmount || 0)))
    .filter(amount => amount > 0);
  const fruitPending = fruitBills.filter(bill => bill.paymentStatus === 'PENDING' && bill.dayTotal > 0);

  return {
    pendingCount: outstanding.length + fruitPending.length,
    pendingAmount: outstanding.reduce((sum, amount) => sum + amount, 0) +
      fruitPending.reduce((sum, bill) => sum + bill.dayTotal, 0),
  };
}
