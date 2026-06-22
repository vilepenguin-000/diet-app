"use client";

// Quantity confirmation dialog. `quantity` is in grams. The default is the
// USDA-reported serving size when it's in grams, otherwise 100 g. The math
// (per100g × qty/100) is computed on the server and in the daily-log totals,
// so changing the input unit here only affects what the user types.
import { useEffect, useState } from "react";
import type { FoodSearchResult } from "@/types";

function formatNumber(n: number): string {
  return Number.isFinite(n) ? Math.round(n).toString() : "—";
}

export default function AddEntryDialog({
  food,
  onClose,
  onAdded,
}: {
  food: FoodSearchResult;
  onClose: () => void;
  onAdded: () => void;
}) {
  const defaultQty = food.servingSizeGrams ?? 100;
  const [quantity, setQuantity] = useState<string>(String(defaultQty));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const qty = Number(quantity);
  const valid = Number.isFinite(qty) && qty > 0;
  const previewKcal = valid ? food.caloriesPer100g * (qty / 100) : 0;

  async function submit() {
    if (!valid) {
      setError("Quantity must be a positive number.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foodName: food.name,
          caloriesPerServing: food.caloriesPer100g,
          protein: food.proteinPer100g,
          carbs: food.carbsPer100g,
          fat: food.fatPer100g,
          quantity: qty,
          servingUnit: "g",
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Couldn't add the entry. Try again.");
        return;
      }
      onAdded();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-entry-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="add-entry-title" className="text-lg font-semibold text-slate-900">
          Add to today
        </h2>
        <p className="mt-1 truncate text-sm text-slate-600">{food.name}</p>

        <div className="mt-4">
          <label
            htmlFor="quantity"
            className="block text-sm font-medium text-slate-700"
          >
            Grams
          </label>
          <div className="mt-1 flex items-center gap-2">
            <input
              id="quantity"
              type="number"
              min="0.1"
              step="1"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-32 rounded-md border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
            />
            <span className="text-sm text-slate-500">g</span>
          </div>
          {valid && (
            <p className="mt-2 text-xs text-slate-500">
              ≈ {formatNumber(previewKcal)} kcal from {qty.toFixed(0)} g
            </p>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!valid || submitting}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Adding…" : "Add to log"}
          </button>
        </div>
      </div>
    </div>
  );
}
