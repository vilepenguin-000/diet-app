"use client";

// Client-side wrapper that owns the entries state for the home page.
// Server-rendered page.tsx fetches the initial snapshot, then this component
// keeps it in sync: FoodSearch notifies us when something is added, and we
// hand the latest entries to DailyLog (which handles edit/delete itself via
// callbacks we pass down).
import { useCallback, useMemo, useState } from "react";
import CalorieProgress from "./CalorieProgress";
import FoodSearch from "./FoodSearch";
import DailyLog from "./DailyLog";
import type { EntriesResponse, FoodEntry } from "@/types";

function computeCalories(entries: FoodEntry[]): number {
  let total = 0;
  for (const e of entries) {
    total += e.caloriesPerServing * (e.quantity / 100);
  }
  return total;
}

export default function HomeView({
  initial,
  goal,
}: {
  initial: EntriesResponse;
  goal: number;
}) {
  const [entries, setEntries] = useState<FoodEntry[]>(initial.entries);
  const consumed = useMemo(() => computeCalories(entries), [entries]);

  const refresh = useCallback(async () => {
    const res = await fetch(
      `/api/entries?date=${encodeURIComponent(initial.date)}`,
      { cache: "no-store" },
    );
    if (!res.ok) return;
    const data = (await res.json()) as EntriesResponse;
    setEntries(data.entries);
  }, [initial.date]);

  return (
    <div className="space-y-6">
      <CalorieProgress consumed={consumed} goal={goal} />
      <FoodSearch onAdded={refresh} />
      <DailyLog
        entries={entries}
        date={initial.date}
        onChange={setEntries}
      />
    </div>
  );
}
