import { prisma } from '@/lib/prisma';
import { parsePlacedDate, tryParsePlacedDate } from '@/lib/dates';
export { parsePlacedDate };

// Sync orders to SQL database with deduplication into BlinkitOrder & Transaction

export async function syncOrdersToDatabase(orders: any[]) {
  let dbSavedCount = 0;
  try {
    let blinkitVendor = await prisma.vendor.findFirst({
      where: { OR: [{ name: { contains: 'Blinkit' } }, { name: { contains: 'Grofers' } }] },
    });

    if (!blinkitVendor) {
      blinkitVendor = await prisma.vendor.create({
        data: {
          name: 'Blinkit (Grofers India)',
          contactPerson: 'Corporate Support',
          phone: '1800-208-8888',
          email: 'info@blinkit.com',
          gstin: '07AAACG9999Z1Z5',
          category: 'Pantry & Beverages',
          totalBilled: 0,
          totalPaid: 0,
          pendingBalance: 0,
        },
      });
    }

    for (const order of orders) {
      try {
      const refId = order.blinkitOrder || (order.orderId ? `BK-${order.orderId}` : `BK-${Date.now()}`);
      const numAmt = order.billTotal || order.itemTotal || order.mrp || 0;

      if (numAmt > 0) {
        // Check if refId or invoiceNo already exists in DB
        const existingTx = await prisma.transaction.findFirst({
          where: { OR: [{ refId: refId }, { invoiceNo: refId }] },
        });

        if (!existingTx) {
          const cleanDesc = order.items ? order.items.slice(0, 100) : 'Blinkit Office Pantry Requisition';

          // 1. Create Transaction in expense ledger
          await prisma.transaction.create({
            data: {
              refId: refId,
              type: 'EXPENSE',
              title: `Blinkit: ${cleanDesc}`,
              category: 'Pantry & Beverages',
              vendorId: blinkitVendor.id,
              vendorName: blinkitVendor.name,
              amount: numAmt,
              paidAmount: numAmt,
              status: 'PAID',
              paymentMode: order.payment && order.payment.toLowerCase().includes('card') ? 'CREDIT_CARD' : 'UPI',
              date: parsePlacedDate(order.placed),
              invoiceNo: refId,
              notes: `Auto-synced via Blinkit python script. Placed: ${order.placed || 'N/A'}. Items: ${order.items || 'Pantry Supplies'}`,
              gstAmount: 0,
            },
          });

          // 2. Create entry in dedicated BlinkitOrder table
          try {
            await prisma.blinkitOrder.create({
              data: {
                orderId: refId,
                orderDate: order.placed || new Date().toISOString().split('T')[0],
                totalAmount: numAmt,
                deliveryFee: 0,
                status: 'DELIVERED',
                paymentMode: order.payment || 'ONLINE',
                items: {
                  create: [
                    {
                      itemName: cleanDesc,
                      quantity: 1,
                      unitPrice: numAmt,
                      totalPrice: numAmt,
                    },
                  ],
                },
              },
            });
          } catch (blErr: any) {
            console.warn('Dedicated BlinkitOrder table note:', blErr?.message);
          }

          dbSavedCount++;
        }
      }
      } catch (rowErr: any) {
        console.warn('Blinkit order skipped:', rowErr?.message);
      }
    }
  } catch (dbErr: any) {
    console.warn('Blinkit DB auto-sync notice:', dbErr?.message);
  }
  return dbSavedCount;
}


const inDateRange = (d: string, from: string, to: string) => (!from || d >= from) && (!to || d <= to);

export interface BlinkitLine {
  orderId: string; // Blinkit numeric order id, matches order.orderId
  name: string;
  pack: string;
  qty: number;
  mrp: number; // line total at MRP
  paid: number; // line total actually paid
}

/** Dedupes and validates scraped orders. Throws if any order is unusable. */
export function prepareBlinkitRows(orders: any[], from = '', to = '') {
  const allRows = orders
    .map(o => ({
      o,
      refId: o.blinkitOrder || (o.orderId ? `BK-${o.orderId}` : ''),
      amount: o.billTotal || o.itemTotal || o.mrp || 0,
    }));
  // Blinkit sometimes lists one order twice (different cart ids, same "ORD…" id, date and total).
  // The ledger keeps one row per Blinkit order id (refId is unique).
  const seenRefs = new Set<string>();
  const rows = allRows.filter(r => {
    if (!r.refId) return true; // invalid rows are rejected just below
    if (seenRefs.has(r.refId)) return false;
    seenRefs.add(r.refId);
    return true;
  });
  const duplicatesSkipped = allRows.length - rows.length;
  if (rows.some(r => {
    const date = tryParsePlacedDate(r.o.placed);
    return !r.refId || !Number.isFinite(r.amount) || r.amount <= 0 || !date || !inDateRange(date, from, to);
  })) {
    throw new Error('Blinkit extraction contains an invalid order or an order outside the selected range.');
  }
  return { rows, duplicatesSkipped };
}

/** Which of these Blinkit order ids already have a ledger row. */
export async function savedBlinkitRefs(refs: string[], db: Pick<typeof prisma, 'transaction'> = prisma) {
  if (!refs.length) return new Set<string>();
  const found = await db.transaction.findMany({
    where: { OR: [{ refId: { in: refs } }, { invoiceNo: { in: refs } }] },
    select: { refId: true, invoiceNo: true },
  });
  return new Set(found.flatMap(t => [t.refId, t.invoiceNo || '']));
}

/**
 * Saves only the orders the database does not have yet, past or new. A placed order never
 * changes, so saved rows are never updated or deleted. Atomic: all new rows are saved or none.
 */
export async function addNewBlinkitOrders(orders: any[], from = '', to = '', lines: BlinkitLine[] = []) {
  const { rows, duplicatesSkipped } = prepareBlinkitRows(orders, from, to);
  if (!rows.length) return { inserted: 0, unchanged: 0, duplicatesSkipped };

  const vendor =
    (await prisma.vendor.findFirst({
      where: { OR: [{ name: { contains: 'Blinkit' } }, { name: { contains: 'Grofers' } }] },
    })) ||
    (await prisma.vendor.create({
      data: {
        name: 'Blinkit (Grofers India)',
        contactPerson: 'Corporate Support',
        phone: '1800-208-8888',
        email: 'info@blinkit.com',
        gstin: '07AAACG9999Z1Z5',
        category: 'Pantry & Beverages',
      },
    }));

  const orderRecords = rows.map(r => {
    const desc = r.o.items ? String(r.o.items).slice(0, 100) : 'Blinkit Office Pantry Requisition';
    return { id: crypto.randomUUID(), refId: r.refId, amount: r.amount, desc, o: r.o };
  });
  const refs = orderRecords.map(r => r.refId);

  return prisma.$transaction(async tx => {
    // The ledger row and the order record are checked separately, so whichever is missing is added.
    const inLedger = await savedBlinkitRefs(refs, tx);
    const inOrders = new Set(
      (await tx.blinkitOrder.findMany({ where: { orderId: { in: refs } }, select: { orderId: true } })).map(o => o.orderId)
    );
    const newTx = orderRecords.filter(r => !inLedger.has(r.refId));
    const newOrders = orderRecords.filter(r => !inOrders.has(r.refId));

    const insTx = await tx.transaction.createMany({
      skipDuplicates: true,
      data: newTx.map(r => ({
        refId: r.refId,
        type: 'EXPENSE',
        title: `Blinkit: ${r.desc}`,
        category: 'Pantry & Beverages',
        vendorId: vendor.id,
        vendorName: vendor.name,
        amount: r.amount,
        paidAmount: r.amount,
        status: 'PAID',
        paymentMode: r.o.payment && String(r.o.payment).toLowerCase().includes('card') ? 'CREDIT_CARD' : 'UPI',
        date: parsePlacedDate(r.o.placed),
        invoiceNo: r.refId,
        notes: `Auto-synced via Blinkit sync. Placed: ${r.o.placed || 'N/A'}. Items: ${r.o.items || 'Pantry Supplies'}`,
        gstAmount: 0,
      })),
    });
    await tx.blinkitOrder.createMany({
      data: newOrders.map(r => ({
        id: r.id,
        orderId: r.refId,
        orderDate: r.o.placed || new Date().toISOString().split('T')[0],
        totalAmount: r.amount,
        deliveryFee: 0,
        status: 'DELIVERED',
        paymentMode: r.o.payment || 'ONLINE',
        mrp: r.o.mrp || null,
        discount: r.o.discount || null,
        sourceUrl: r.o.url || null,
      })),
    });
    await tx.blinkitOrderItem.createMany({
      data: newOrders.flatMap(r => {
        const own = lines.filter(l => l.orderId && l.orderId === r.o.orderId);
        // Without product lines, keep one summary item per order (packSize stays empty).
        if (!own.length) {
          return [{ blinkitOrderId: r.id, itemName: r.desc, quantity: 1, unitPrice: r.amount, totalPrice: r.amount }];
        }
        return own.map(l => ({
          blinkitOrderId: r.id,
          itemName: l.name,
          quantity: l.qty,
          unitPrice: l.qty ? l.paid / l.qty : l.paid,
          totalPrice: l.paid,
          packSize: l.pack,
          mrpTotal: l.mrp,
        }));
      }),
    });
    return { inserted: insTx.count, unchanged: rows.length - insTx.count, duplicatesSkipped };
  }, { timeout: 60000 });
}
