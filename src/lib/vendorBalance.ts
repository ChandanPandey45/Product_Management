import type { TransactionType, VendorType } from '@/data/khataData';
import type { FruitBill } from './pendingBills';
import { isFruitRegisterTransaction } from './pendingBills';
import type { FruitImportItem } from './fruitImport';
import { toIsoDate } from './fruitDates';

export interface FruitVendorBill extends FruitBill {
  id: string;
  date: string;
  items: FruitImportItem[];
}

export const isFruitVendor = (vendor: Pick<VendorType, 'name'>) =>
  /rajnath|fruit/i.test(vendor.name);

export function vendorTransactions(vendor: VendorType, transactions: TransactionType[], fruitBills: FruitVendorBill[]) {
  const name = vendor.name.toLowerCase();
  const matched = transactions.filter(t =>
    t.vendorId === vendor.id ||
    t.vendorName?.toLowerCase().includes(name) ||
    (name.includes('blinkit') && /blinkit/i.test(`${t.title} ${t.vendorName}`)) ||
    (name.includes('rajnath') && /fruit|rajnath/i.test(`${t.title} ${t.vendorName}`))
  );
  if (!isFruitVendor(vendor)) return matched;

  // The register replaces generated ledger copies, including stale/deleted imports.
  const purchases: TransactionType[] = fruitBills.map(bill => ({
    id: `FRUIT-LOG-${bill.id}`,
    type: 'EXPENSE',
    title: `Fruit Purchase (${bill.date}): ${bill.items.map(i => `${i.qty} ${i.unit} ${i.name}`).join(', ')}`,
    category: vendor.category,
    vendorId: vendor.id,
    vendorName: vendor.name,
    amount: bill.dayTotal,
    paidAmount: bill.paymentStatus === 'PAID' ? bill.dayTotal : 0,
    status: bill.paymentStatus,
    paymentMode: 'CASH',
    date: toIsoDate(bill.date),
    gstAmount: 0,
  }));
  return [...matched.filter(t => !isFruitRegisterTransaction(t)), ...purchases];
}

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

  if (transactions.length === 0 && !isFruitVendor(vendor)) {
    billed = vendor.totalBilled || 0;
    paid = vendor.totalPaid || 0;
  }

  return { billed, paid, balance: billed - paid };
}
