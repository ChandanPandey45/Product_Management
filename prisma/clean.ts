import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Cleaning dummy entries from office_supplies SQL database...');
  await prisma.transaction.deleteMany({});
  await prisma.vendor.deleteMany({});
  await prisma.categoryBudget.deleteMany({});
  console.log('✨ All dummy entries successfully removed!');
}

main()
  .catch((e) => {
    console.error('Error during cleanup:', e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
