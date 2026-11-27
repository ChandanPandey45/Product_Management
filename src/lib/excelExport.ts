import { TransactionType } from '@/data/khataData';

interface SyncedOrder {
  orderId: string;
  cartId?: string;
  blinkitOrder: string;
  placed: string;
  payment: string;
  mrp: number;
  discount: number;
  itemTotal: number;
  billTotal: number;
  items: string;
  url?: string;
}

// Convert data to CSV format and trigger instant browser download
export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const sanitize = (val: string | number | undefined | null) => {
    if (val === undefined || val === null) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const headerLine = headers.map(sanitize).join(',');
  const rowLines = rows.map(row => row.map(sanitize).join(','));
  const csvContent = '\uFEFF' + [headerLine, ...rowLines].join('\r\n'); // UTF-8 BOM for Excel compatibility

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// 1. Export Fruits, Vegetables & Pantry Expenses to Excel/CSV
export function exportFruitsAndPantryExcel(transactions: TransactionType[]) {
  const keywords = ['fruit', 'vegetable', 'veg', 'pantry', 'snack', 'grocery', 'blinkit', 'beverage', 'breakroom', 'milk', 'apple', 'banana', 'coffee', 'tea'];
  
  const filtered = transactions.filter(t => {
    const text = `${t.title} ${t.category} ${t.notes || ''} ${t.vendorName}`.toLowerCase();
    return keywords.some(kw => text.includes(kw));
  });

  const headers = [
    'Ref ID',
    'Date',
    'Title / Description',
    'Category',
    'Vendor / Source',
    'Amount (INR)',
    'Paid Amount (INR)',
    'GST Credit (INR)',
    'Payment Mode',
    'Status',
    'Notes / Details',
  ];

  const rows = filtered.map(t => [
    t.id || t.invoiceNo || 'N/A',
    t.date,
    t.title,
    t.category,
    t.vendorName,
    t.amount,
    t.paidAmount,
    t.gstAmount || 0,
    t.paymentMode,
    t.status,
    t.notes || '',
  ]);

  const dateStr = new Date().toISOString().split('T')[0];
  downloadCSV(`Fruits_and_Pantry_Expenses_${dateStr}.csv`, headers, rows);
}

// 2. Export Blinkit Synced Orders to Excel/CSV
export function exportBlinkitOrdersExcel(orders: SyncedOrder[]) {
  const headers = [
    'Order ID',
    'Blinkit Ref',
    'Date Placed',
    'Items Summary',
    'Bill Total (INR)',
    'Item Total (INR)',
    'Discount (INR)',
    'MRP (INR)',
    'Payment Method',
  ];

  const rows = orders.map(o => [
    o.orderId || o.blinkitOrder,
    o.blinkitOrder,
    o.placed || 'N/A',
    o.items || 'Pantry Supplies',
    o.billTotal || o.itemTotal || o.mrp,
    o.itemTotal || 0,
    o.discount || 0,
    o.mrp || 0,
    o.payment || 'Blinkit Online',
  ]);

  const dateStr = new Date().toISOString().split('T')[0];
  downloadCSV(`Blinkit_Synced_Orders_${dateStr}.csv`, headers, rows);
}

// 3. Export All Khata Transactions to Excel/CSV
export function exportAllTransactionsExcel(transactions: TransactionType[]) {
  const headers = [
    'Transaction Ref',
    'Type',
    'Date',
    'Title',
    'Category',
    'Vendor',
    'Amount (INR)',
    'Paid (INR)',
    'Balance (INR)',
    'GST Credit (INR)',
    'Payment Mode',
    'Status',
    'Invoice No',
    'Notes',
  ];

  const rows = transactions.map(t => [
    t.id,
    t.type,
    t.date,
    t.title,
    t.category,
    t.vendorName,
    t.amount,
    t.paidAmount,
    t.amount - t.paidAmount,
    t.gstAmount || 0,
    t.paymentMode,
    t.status,
    t.invoiceNo || '',
    t.notes || '',
  ]);

  const dateStr = new Date().toISOString().split('T')[0];
  downloadCSV(`Tranzita_All_Expenses_${dateStr}.csv`, headers, rows);
}
