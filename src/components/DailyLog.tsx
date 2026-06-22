"use client";

// Today's log. Controlled component: receives `entries` and `onChange` from
// the parent (HomeView) and reports optimistic local changes back up. Owns
// the edit and delete network calls; the parent owns the source-of-truth
// `entries` array and the `date` we use to refresh after a new add.
import { useMemo } from "react";
import type { DailyTotals, FoodEntry } from "@/types";
import LogEntryRow from "./LogEntryRow";

function emptyTotals(): DailyTotals {
  return { calories: 0, protein: 0, carbs: 0, fat: 0 };
}

function computeTotals(entries: FoodEntry[]): DailyTotals {
  const totals = emptyTotals();
  for (const e of entries) {
    const factor = e.quantity / 100;
    totals.calories += e.caloriesPerServing * factor;
    totals.protein += e.protein * factor;
    totals.carbs += e.carbs * factor;
    totals.fat += e.fat * factor;
  }
  return totals;
}

function formatGrams(n: number): string {
  return Number.isFinite(n) ? `${Math.round(n)} g` : "—";
}

function formatKcal(n: number): string {
  return Number.isFinite(n) ? `${Math.round(n)} kcal` : "—";
}

export default function DailyLog({
  entries,
  onChange,
}: {
  entries: FoodEntry[];
  date: string;
  onChange: (entries: FoodEntry[]) => void;
}) {
  const totals = useMemo(() => computeTotals(entries), [entries]);

  async function handleQuantityChange(id: number, quantity: number) {
    const prev = entries;
    onChange(entries.map((e) => (e.id === id ? { ...e, quantity } : e)));
    const res = await fetch(`/api/entries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    if (!res.ok) {
      onChange(prev);
    }
  }

  async function handleDelete(id: number) {
    const prev = entries;
    onChange(entries.filter((e) => e.id !== id));
    const res = await fetch(`/api/entries/${id}`, { method: "DELETE" });
    if (!res.ok) {
      onChange(prev);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-slate-900">
          Today&apos;s log
        </h2>
        <p className="text-sm text-slate-500">
          {entries.length} {entries.length === 1 ? "entry" : "entries"}
        </p>
      </div>

      <div
        aria-label="Daily totals"
        className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <Stat label="Calories" value={formatKcal(totals.calories)} />
        <Stat label="Protein" value={formatGrams(totals.protein)} />
        <Stat label="Carbs" value={formatGrams(totals.carbs)} />
        <Stat label="Fat" value={formatGrams(totals.fat)} />
      </div>

      {entries.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
          Nothing logged yet. Search for a food above to add your first entry.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
          {entries.map((e) => (
            <LogEntryRow
              key={e.id}
              entry={e}
              onQuantityChange={(q) => handleQuantityChange(e.id, q)}
              onDelete={() => handleDelete(e.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}
