// GET   /api/settings        -> { dailyCalorieGoal }
// PATCH /api/settings        -> { dailyCalorieGoal: number }
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseNonNegativeInt } from "@/lib/validate";
import type { SettingsResponse } from "@/types";

export const dynamic = "force-dynamic";

const MAX_GOAL = 20_000;

async function loadOrCreate() {
  // Settings is a singleton with id=1. Upsert on read so a fresh DB works.
  return prisma.userSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, dailyCalorieGoal: 2000 },
  });
}

export async function GET(): Promise<NextResponse<SettingsResponse>> {
  const s = await loadOrCreate();
  return NextResponse.json({ dailyCalorieGoal: s.dailyCalorieGoal });
}

export async function PATCH(
  req: Request,
): Promise<NextResponse<SettingsResponse | { error: string }>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const goal = parseNonNegativeInt(
    (body as Record<string, unknown>).dailyCalorieGoal,
    MAX_GOAL,
  );
  if (goal === null) {
    return NextResponse.json(
      { error: `dailyCalorieGoal must be an integer between 0 and ${MAX_GOAL}` },
      { status: 400 },
    );
  }
  const updated = await prisma.userSettings.upsert({
    where: { id: 1 },
    update: { dailyCalorieGoal: goal },
    create: { id: 1, dailyCalorieGoal: goal },
  });
  return NextResponse.json({ dailyCalorieGoal: updated.dailyCalorieGoal });
}
