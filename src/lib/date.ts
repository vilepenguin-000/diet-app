// Date helpers. The app treats dates as YYYY-MM-DD strings on the boundary
// (API responses, query params) and as Date objects inside Prisma. Keeping
// the conversion in one place avoids off-by-one timezone bugs.

export function todayDateString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isValidDateString(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function dayBounds(date: string): { start: Date; end: Date } {
  const [y, m, d] = date.split("-").map(Number);
  // [start, end) for a given local-time day. We deliberately construct the
  // bounds in the server's local zone so "today" matches what the user sees.
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(y, m - 1, d + 1, 0, 0, 0, 0);
  return { start, end };
}

export function listLastDays(count: number, from: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(from);
    d.setDate(d.getDate() - i);
    out.push(todayDateString(d));
  }
  return out;
}

export function formatDateHuman(date: string, now: Date = new Date()): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const today = todayDateString(now);
  const yesterday = todayDateString(new Date(now.getTime() - 86_400_000));
  if (date === today) return "Today";
  if (date === yesterday) return "Yesterday";
  return dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
