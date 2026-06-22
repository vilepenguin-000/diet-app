// Seed: create the singleton UserSettings row so the app works on a fresh DB.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.userSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, dailyCalorieGoal: 2000 },
  });
  console.log("Seeded UserSettings (id=1, dailyCalorieGoal=2000)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
