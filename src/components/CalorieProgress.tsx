// Calorie progress bar. Pure presentational; consumed calories and goal
// come from props. Bar turns red when the user is over goal.
export default function CalorieProgress({
  consumed,
  goal,
}: {
  consumed: number;
  goal: number;
}) {
  const safeGoal = Math.max(goal, 1);
  const pct = Math.min(100, Math.round((consumed / safeGoal) * 100));
  const remaining = Math.max(0, goal - consumed);
  const over = consumed > goal;
  const barColor = over ? "bg-red-500" : "bg-emerald-500";
  const text = over
    ? `${Math.round(consumed - goal)} kcal over goal`
    : `${Math.round(remaining)} kcal remaining`;

  return (
    <section
      aria-label="Calorie progress"
      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Calories
          </p>
          <p className="mt-0.5 text-2xl font-semibold text-slate-900">
            {Math.round(consumed)}{" "}
            <span className="text-sm font-normal text-slate-500">
              / {Math.round(goal)} kcal
            </span>
          </p>
        </div>
        <p
          className={`text-sm font-medium ${
            over ? "text-red-600" : "text-slate-600"
          }`}
        >
          {text}
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.round(consumed)}
        className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full ${barColor} transition-[width] duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </section>
  );
}
