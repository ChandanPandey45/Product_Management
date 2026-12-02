import type { TransactionType, VendorType } from '@/data/khataData';

export function vendorBalance(vendor: VendorType, transactions: TransactionType[]) {
  let billed = 0;
  let paid = 0;

  for (const transaction of transactions) {
    if (transaction.type === 'EXPENSE') {
      billed += transaction.amount;
      paid += transaction.status === 'PAID' ? transaction.amount : (transaction.paidAmount || 0);
    } else if (transaction.type === 'PAYMENT_OUT') {
      paid += transaction.amount;
    }
  }

  if (transactions.length === 0) {
    billed = vendor.totalBilled || 0;
    paid = vendor.totalPaid || 0;
  }

  return { billed, paid, balance: billed - paid };
}
