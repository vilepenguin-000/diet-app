"use client";

// Single row in the daily log. Quantity is in grams (matches the Add dialog
// and the DB). The parent handles the network call and optimistic state.
import { useEffect, useState } from "react";
import type { FoodEntry } from "@/types";

function formatNumber(n: number): string {
  return Number.isFinite(n) ? Math.round(n).toString() : "—";
}

export default function LogEntryRow({
  entry,
  onQuantityChange,
  onDelete,
}: {
  entry: FoodEntry;
  onQuantityChange: (quantity: number) => void;
  onDelete: () => void;
}) {
  const [draft, setDraft] = useState<string>(String(entry.quantity));
  const [confirming, setConfirming] = useState(false);

  // Resync local draft if the upstream entry changes (e.g. after refresh).
  useEffect(() => {
    setDraft(String(entry.quantity));
  }, [entry.quantity]);

  const factor = entry.quantity / 100;
  const kcal = entry.caloriesPerServing * factor;
  const grams = entry.quantity;

  function commit() {
    const n = Number(draft);
    if (Number.isFinite(n) && n > 0 && n !== entry.quantity) {
      onQuantityChange(n);
    } else if (!Number.isFinite(n) || n <= 0) {
      // Reject invalid input by snapping back to the saved value.
      setDraft(String(entry.quantity));
    }
  }

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">
          {entry.foodName}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          {formatNumber(kcal)} kcal · P {formatNumber(entry.protein * factor)} g ·
          C {formatNumber(entry.carbs * factor)} g · F{" "}
          {formatNumber(entry.fat * factor)} g
        </p>
      </div>

      <div className="flex items-center gap-1">
        <input
          type="number"
          min="0.1"
          step="1"
          inputMode="decimal"
          aria-label={`Quantity of ${entry.foodName} in grams`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            }
          }}
          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-right text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
        />
        <span className="text-xs text-slate-500">g</span>
      </div>

      {confirming ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onDelete}
            className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
          >
            Delete?
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={`Delete ${entry.foodName}`}
          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Delete
        </button>
      )}

      <span className="sr-only">{grams} grams</span>
    </li>
  );
}
