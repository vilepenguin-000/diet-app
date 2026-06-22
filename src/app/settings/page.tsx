// Settings page: edit the daily calorie goal. A small client form is used
// because the PATCH is asynchronous; the goal is read server-side first.
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import GoalForm from "./GoalForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await prisma.userSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, dailyCalorieGoal: 2000 },
  });
  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Settings</h1>
        <Link href="/" className="text-sm text-slate-600 hover:text-slate-900">
          ← Back to today
        </Link>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-medium text-slate-700">Daily calorie goal</h2>
        <p className="mt-1 text-xs text-slate-500">
          Used for the progress bar on the home page. Enter a whole number of
          kilocalories (0–20,000).
        </p>
        <div className="mt-3">
          <GoalForm initialGoal={settings.dailyCalorieGoal} />
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-sm">
        <h2 className="text-sm font-medium text-slate-700">About this app</h2>
        <p className="mt-1">
          Single-user v1. Food data comes from the USDA FoodData Central API.
          The API key is read server-side only; it is never sent to the
          browser. Default serving unit is grams.
        </p>
      </section>
    </div>
  );
}
