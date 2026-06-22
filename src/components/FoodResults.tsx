"use client";

// Renders the list of food results from the USDA search and lets the user
// pick one to add to today's log. Adds open a small dialog for quantity
// confirmation (AddEntryDialog).
import { useState } from "react";
import type { FoodSearchResult } from "@/types";
import AddEntryDialog from "./AddEntryDialog";

function formatNumber(n: number): string {
  return Number.isFinite(n) ? Math.round(n).toString() : "—";
}

export default function FoodResults({
  results,
  onAdded,
}: {
  results: FoodSearchResult[];
  query: string;
  onAdded: () => void;
}) {
  const [adding, setAdding] = useState<FoodSearchResult | null>(null);

  return (
    <>
      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
        {results.map((r) => (
          <li
            key={r.fdcId}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {r.name}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                per 100 g · {formatNumber(r.caloriesPer100g)} kcal · P{" "}
                {formatNumber(r.proteinPer100g)} g · C {formatNumber(r.carbsPer100g)}{" "}
                g · F {formatNumber(r.fatPer100g)} g
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAdding(r)}
              className="shrink-0 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400"
            >
              Add
            </button>
          </li>
        ))}
      </ul>
      {adding && (
        <AddEntryDialog
          food={adding}
          onClose={() => setAdding(null)}
          onAdded={() => {
            setAdding(null);
            onAdded();
          }}
        />
      )}
    </>
  );
}
