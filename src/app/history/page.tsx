// History view: shows totals for the last 14 days. Each day is a link-style
// row; clicking a day could open a detail page in a future version, but for
// v1 it just shows the totals at a glance.
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { dayBounds, formatDateHuman, listLastDays } from "@/lib/date";
import type { DailyTotals } from "@/types";

export const dynamic = "force-dynamic";

const DAYS_TO_SHOW = 14;

type DaySummary = { date: string; totals: DailyTotals; count: number };

function emptyTotals(): DailyTotals {
  return { calories: 0, protein: 0, carbs: 0, fat: 0 };
}

export default async function HistoryPage() {
  const days = listLastDays(DAYS_TO_SHOW);
  const ranges = days.map((d) => ({ date: d, ...dayBounds(d) }));

  const summaries: DaySummary[] = await Promise.all(
    ranges.map(async ({ date, start, end }) => {
      const rows = await prisma.foodEntry.findMany({
        where: { loggedAt: { gte: start, lt: end } },
        select: {
          caloriesPerServing: true,
          protein: true,
          carbs: true,
          fat: true,
          quantity: true,
        },
      });
      const totals = emptyTotals();
      for (const r of rows) {
        const factor = r.quantity / 100;
        totals.calories += r.caloriesPerServing * factor;
        totals.protein += r.protein * factor;
        totals.carbs += r.carbs * factor;
        totals.fat += r.fat * factor;
      }
      return { date, totals, count: rows.length };
    }),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold text-slate-900">History</h1>
        <Link href="/" className="text-sm text-slate-600 hover:text-slate-900">
          ← Back to today
        </Link>
      </div>
      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
        {summaries.map((s) => (
          <li
            key={s.date}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div>
              <p className="text-sm font-medium text-slate-900">
                {formatDateHuman(s.date)}
              </p>
              <p className="text-xs text-slate-500">
                {s.count} {s.count === 1 ? "entry" : "entries"} ·{" "}
                {s.date}
              </p>
            </div>
            <div className="text-right">
              <p className="text-base font-semibold text-slate-900">
                {Math.round(s.totals.calories)} kcal
              </p>
              <p className="text-xs text-slate-500">
                P {Math.round(s.totals.protein)} g · C{" "}
                {Math.round(s.totals.carbs)} g · F {Math.round(s.totals.fat)} g
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
