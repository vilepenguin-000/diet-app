// One-off migration: pre-fix entries stored `quantity` as a multiplier of
// 100 g (so 1 meant 100 g). New semantics: quantity is grams directly.
// Multiply each row's quantity by 100 to preserve user intent — what they
// typed as "1" becomes 100 g, "2" becomes 200 g, and so on.
//
// Run with: npm run db:migrate-quantity
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const entries = await prisma.foodEntry.findMany({
    select: { id: true, foodName: true, quantity: true },
  });
  if (entries.length === 0) {
    console.log("No entries to migrate.");
    return;
  }
  console.log(`Migrating ${entries.length} entries to grams...`);
  for (const e of entries) {
    const next = Math.round(e.quantity * 100 * 100) / 100; // 2-decimal precision
    await prisma.foodEntry.update({
      where: { id: e.id },
      data: { quantity: next },
    });
    console.log(`  id=${e.id} "${e.foodName}": ${e.quantity} -> ${next}`);
  }
  console.log("Done. Verify with: npm run dev  (open /)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
