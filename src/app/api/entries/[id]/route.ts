// PATCH /api/entries/[id]  -> update quantity
// DELETE /api/entries/[id] -> remove an entry
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parsePositiveNumber } from "@/lib/validate";
import type { FoodEntry } from "@/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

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

function parseId(raw: string): number | null {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

export async function PATCH(
  req: Request,
  ctx: Ctx,
): Promise<NextResponse<FoodEntry | { error: string }>> {
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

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
  const data: { quantity?: number } = {};
  if (b.quantity !== undefined) {
    const q = parsePositiveNumber(b.quantity);
    if (q === null) {
      return NextResponse.json(
        { error: "quantity must be a positive number" },
        { status: 400 },
      );
    }
    data.quantity = q;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const updated = await prisma.foodEntry.update({ where: { id }, data });
    return NextResponse.json(toApiEntry(updated));
  } catch {
    return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  }
}

export async function DELETE(
  _req: Request,
  ctx: Ctx,
): Promise<NextResponse<{ ok: true } | { error: string }>> {
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  try {
    await prisma.foodEntry.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  }
}
