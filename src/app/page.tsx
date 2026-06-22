// Home page. Server-rendered: fetches today's entries and the goal, then
// hands the snapshot to the client-side HomeView, which keeps entries in
// sync after adds/edits/deletes.
import HomeView from "@/components/HomeView";
import { prisma } from "@/lib/prisma";
import { dayBounds, todayDateString } from "@/lib/date";
import type { DailyTotals, FoodEntry } from "@/types";

export const dynamic = "force-dynamic";

async function loadToday(): Promise<{
  date: string;
  entries: FoodEntry[];
  totals: DailyTotals;
  goal: number;
}> {
  const date = todayDateString();
  const { start, end } = dayBounds(date);
  const [rows, settings] = await Promise.all([
    prisma.foodEntry.findMany({
      where: { loggedAt: { gte: start, lt: end } },
      orderBy: { loggedAt: "asc" },
    }),
    prisma.userSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1, dailyCalorieGoal: 2000 },
    }),
  ]);

  const entries: FoodEntry[] = rows.map((e) => ({
    id: e.id,
    foodName: e.foodName,
    caloriesPerServing: e.caloriesPerServing,
    protein: e.protein,
    carbs: e.carbs,
    fat: e.fat,
    quantity: e.quantity,
    servingUnit: e.servingUnit,
    loggedAt: e.loggedAt.toISOString(),
  }));

  const totals: DailyTotals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const e of entries) {
    const factor = e.quantity / 100;
    totals.calories += e.caloriesPerServing * factor;
    totals.protein += e.protein * factor;
    totals.carbs += e.carbs * factor;
    totals.fat += e.fat * factor;
  }

  return { date, entries, totals, goal: settings.dailyCalorieGoal };
}

export default async function HomePage() {
  const data = await loadToday();
  return <HomeView initial={data} goal={data.goal} />;
}
