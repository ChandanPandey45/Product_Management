// One-off: set Transaction.date from BlinkitOrder.orderDate for already-imported Blinkit orders.
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function parsePlacedDate(placed) {
  const d = new Date();
  const fmt = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const text = (placed || '').toLowerCase();
  const m = text.match(/(\d{1,2})\s+([a-z]{3})[a-z]*'?\s*(\d{2,4})/);
  if (m && m[2] in MONTHS) {
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return fmt(new Date(year, MONTHS[m[2]], Number(m[1])));
  }
  if (text.includes('yesterday')) d.setDate(d.getDate() - 1);
  return fmt(d);
}

(async () => {
  const orders = await prisma.blinkitOrder.findMany();
  let n = 0;
  for (const o of orders) {
    const date = parsePlacedDate(o.orderDate);
    const r = await prisma.transaction.updateMany({ where: { refId: o.orderId }, data: { date } });
    n += r.count;
  }
  console.log(`Updated dates on ${n} transactions (of ${orders.length} Blinkit orders).`);
  await prisma.$disconnect();
})();
