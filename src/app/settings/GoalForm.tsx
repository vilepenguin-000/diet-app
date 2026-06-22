"use client";

// Inline form for the daily calorie goal. Lives next to the server component
// in /settings so the rest of the page stays a server component.
import { useState } from "react";
import { useRouter } from "next/navigation";

const MAX = 20_000;

export default function GoalForm({ initialGoal }: { initialGoal: number }) {
  const [goal, setGoal] = useState<string>(String(initialGoal));
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(goal);
    if (!Number.isInteger(n) || n < 0 || n > MAX) {
      setMessage({ kind: "err", text: `Enter a whole number between 0 and ${MAX}.` });
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyCalorieGoal: n }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setMessage({
          kind: "err",
          text: data.error ?? "Couldn't save. Try again.",
        });
        return;
      }
      setMessage({ kind: "ok", text: "Saved." });
      router.refresh();
    } catch {
      setMessage({ kind: "err", text: "Network error. Try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <div>
        <label htmlFor="goal" className="sr-only">
          Daily calorie goal
        </label>
        <input
          id="goal"
          type="number"
          min={0}
          max={MAX}
          step={50}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          className="w-32 rounded-md border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
        />
        <span className="ml-2 text-sm text-slate-500">kcal / day</span>
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Saving…" : "Save"}
      </button>
      {message && (
        <p
          role={message.kind === "err" ? "alert" : "status"}
          className={`basis-full text-sm ${
            message.kind === "err" ? "text-red-600" : "text-emerald-600"
          }`}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}
