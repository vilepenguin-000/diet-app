// GET  /api/entries?date=YYYY-MM-DD  -> entries + totals for that day
// POST /api/entries                  -> add a new entry
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  dayBounds,
  isValidDateString,
  todayDateString,
} from "@/lib/date";
import {
  parseFoodName,
  parseNonNegativeNumber,
  parsePositiveNumber,
  parseServingUnit,
} from "@/lib/validate";
import type { DailyTotals, EntriesResponse, FoodEntry } from "@/types";

export const dynamic = "force-dynamic";

function toApiEntry(e: {
  id: number;
  foodName: string;
  caloriesPerServing: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
  servingUnit: string;
  loggedAt: Date;
}): FoodEntry {
  return {
    id: e.id,
    foodName: e.foodName,
    caloriesPerServing: e.caloriesPerServing,
    protein: e.protein,
    carbs: e.carbs,
    fat: e.fat,
    quantity: e.quantity,
    servingUnit: e.servingUnit,
    loggedAt: e.loggedAt.toISOString(),
  };
}

function emptyTotals(): DailyTotals {
  return { calories: 0, protein: 0, carbs: 0, fat: 0 };
}

function computeTotals(entries: FoodEntry[]): DailyTotals {
  const totals = emptyTotals();
  for (const e of entries) {
    // caloriesPerServing/protein/carbs/fat are stored per 100 g; quantity is
    // a multiplier of 100 g. So the consumed amount is (per100g * qty / 100).
    const factor = e.quantity / 100;
    totals.calories += e.caloriesPerServing * factor;
    totals.protein += e.protein * factor;
    totals.carbs += e.carbs * factor;
    totals.fat += e.fat * factor;
  }
  return totals;
}

export async function GET(req: Request): Promise<NextResponse<EntriesResponse | { error: string }>> {
  const url = new URL(req.url);
  const date = url.searchParams.get("date") ?? todayDateString();
  if (!isValidDateString(date)) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }
  const { start, end } = dayBounds(date);
  const rows = await prisma.foodEntry.findMany({
    where: { loggedAt: { gte: start, lt: end } },
    orderBy: { loggedAt: "asc" },
  });
  const entries = rows.map(toApiEntry);
  return NextResponse.json({ date, entries, totals: computeTotals(entries) });
}

export async function POST(req: Request): Promise<NextResponse<FoodEntry | { error: string }>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const b = body as Record<string, unknown>;

  const foodName = parseFoodName(b.foodName);
  if (!foodName) {
    return NextResponse.json({ error: "foodName is required" }, { status: 400 });
  }
  const caloriesPerServing = parseNonNegativeNumber(b.caloriesPerServing);
  const protein = parseNonNegativeNumber(b.protein);
  const carbs = parseNonNegativeNumber(b.carbs);
  const fat = parseNonNegativeNumber(b.fat);
  if (
    caloriesPerServing === null ||
    protein === null ||
    carbs === null ||
    fat === null
  ) {
    return NextResponse.json(
      { error: "caloriesPerServing, protein, carbs, fat must all be non-negative numbers" },
      { status: 400 },
    );
  }
  const quantity = parsePositiveNumber(b.quantity);
  if (quantity === null) {
    return NextResponse.json(
      { error: "quantity must be a positive number" },
      { status: 400 },
    );
  }
  const servingUnit = parseServingUnit(b.servingUnit);

  const loggedAt = b.loggedAt ? new Date(String(b.loggedAt)) : new Date();
  if (Number.isNaN(loggedAt.getTime())) {
    return NextResponse.json({ error: "Invalid loggedAt" }, { status: 400 });
  }

  const created = await prisma.foodEntry.create({
    data: {
      foodName,
      caloriesPerServing,
      protein,
      carbs,
      fat,
      quantity,
      servingUnit,
      loggedAt,
    },
  });
  return NextResponse.json(toApiEntry(created), { status: 201 });
}
