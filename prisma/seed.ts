import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { INITIAL_VENDORS, INITIAL_TRANSACTIONS, CATEGORIES_BUDGET } from '../src/data/khataData';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Khata Book database seed for Tranzita Systems...');

  // 1. Clean existing records
  await prisma.transaction.deleteMany({});
  await prisma.vendor.deleteMany({});
  await prisma.categoryBudget.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('🧹 Cleaned previous Khata records.');

  // 2. Create Default Admin & Accountant Users
  const hashedPassword = await bcrypt.hash('TranzitaAdmin123!', 10);

  await prisma.user.create({
    data: {
      name: 'Tranzita Admin',
      email: 'admin@tranzita.com',
      password: hashedPassword,
      role: 'ADMIN',
      companyName: 'Tranzita Systems HQ',
      phone: '+91 9876543210',
    },
  });

  console.log('👤 Created default Khata Admin user.');

  // 3. Seed Category Budgets
  for (const cat of CATEGORIES_BUDGET) {
    await prisma.categoryBudget.create({
      data: {
        category: cat.category,
        monthlyLimit: cat.monthlyLimit,
        currentSpend: cat.currentSpend,
        color: cat.color,
      },
    });
  }

  console.log(`📊 Seeded ${CATEGORIES_BUDGET.length} Category Monthly Budgets.`);

  // 4. Seed Vendors
  const vendorMap = new Map<string, string>();

  for (const v of INITIAL_VENDORS) {
    const createdVendor = await prisma.vendor.create({
      data: {
        name: v.name,
        contactPerson: v.contactPerson,
        phone: v.phone,
        email: v.email,
        gstin: v.gstin,
        category: v.category,
        totalBilled: v.totalBilled,
        totalPaid: v.totalPaid,
        pendingBalance: v.pendingBalance,
      },
    });
    vendorMap.set(v.id, createdVendor.id);
  }

  console.log(`🏢 Seeded ${INITIAL_VENDORS.length} Vendor Party Accounts.`);

  // 5. Seed Transactions
  for (const tx of INITIAL_TRANSACTIONS) {
    const dbVendorId = vendorMap.get(tx.vendorId);

    await prisma.transaction.create({
      data: {
        refId: tx.id,
        type: tx.type,
        title: tx.title,
        category: tx.category,
        vendorId: dbVendorId || null,
        vendorName: tx.vendorName,
        amount: tx.amount,
        paidAmount: tx.paidAmount,
        status: tx.status,
        paymentMode: tx.paymentMode,
        date: tx.date,
        invoiceNo: tx.invoiceNo || null,
        notes: tx.notes || null,
        gstAmount: tx.gstAmount,
      },
    });
  }

  console.log(`🧾 Seeded ${INITIAL_TRANSACTIONS.length} Expense Ledger Transactions.`);
  console.log('✅ Khata Database Seeding Completed Successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
