"use client";

// Debounced food search. Calls /api/foods/search as the user types and
// surfaces the result, loading, empty, and error states.
//
// On a successful add, notifies the parent (DailyLog) via onAdded() so the
// log can refresh — the search component itself stays unaware of the log.
import { useEffect, useRef, useState } from "react";
import type { FoodSearchResult, SearchResponse } from "@/types";
import FoodResults from "./FoodResults";

type Status = "idle" | "loading" | "ok" | "empty" | "error";

export default function FoodSearch({ onAdded }: { onAdded: () => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [results, setResults] = useState<FoodSearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      setStatus("idle");
      setResults([]);
      setError(null);
      return;
    }
    setStatus("loading");
    const handle = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch(
          `/api/foods/search?q=${encodeURIComponent(trimmed)}`,
          { signal: ctrl.signal },
        );
        const data = (await res.json()) as SearchResponse;
        if ("error" in data) {
          setError(data.message);
          setStatus("error");
          setResults([]);
          return;
        }
        if (data.results.length === 0) {
          setResults([]);
          setStatus("empty");
          return;
        }
        setResults(data.results);
        setStatus("ok");
      } catch (e) {
        if ((e as { name?: string }).name === "AbortError") return;
        setError("Couldn't reach the search service. Check your connection.");
        setStatus("error");
        setResults([]);
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  return (
    <section className="space-y-3">
      <label htmlFor="food-search" className="block text-sm font-medium text-slate-700">
        Search a food
      </label>
      <input
        id="food-search"
        type="search"
        inputMode="search"
        autoComplete="off"
        placeholder="e.g. apple, chicken breast, brown rice"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
      />

      {status === "loading" && (
        <p className="text-sm text-slate-500" aria-live="polite">
          Searching…
        </p>
      )}

      {status === "error" && error && (
        <div
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {error}
        </div>
      )}

      {status === "empty" && (
        <p className="text-sm text-slate-500">No matches. Try a different word.</p>
      )}

      {status === "ok" && (
        <FoodResults
          results={results}
          query={query}
          onAdded={() => {
            setQuery("");
            setStatus("idle");
            setResults([]);
            onAdded();
          }}
        />
      )}
    </section>
  );
}
