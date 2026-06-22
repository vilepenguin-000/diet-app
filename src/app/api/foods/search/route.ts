// GET /api/foods/search?q=<query>
// Server-side proxy to the USDA FoodData Central API. The key stays on the
// server; the browser only ever sees the normalized result shape.
import { NextResponse } from "next/server";
import { searchFoods } from "@/lib/usda";
import type { SearchResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<NextResponse<SearchResponse>> {
  const url = new URL(req.url);
  const raw = url.searchParams.get("q") ?? "";
  const query = raw.trim().replace(/\s+/g, " ");

  if (query.length < 1 || query.length > 100) {
    return NextResponse.json(
      { error: "INVALID_QUERY", message: "Search query must be 1-100 characters." },
      { status: 400 },
    );
  }

  const outcome = await searchFoods(query);
  if (!outcome.ok) {
    const status = outcome.error === "RATE_LIMIT" ? 429 : 502;
    return NextResponse.json(
      { error: outcome.error, message: outcome.message },
      { status },
    );
  }
  return NextResponse.json({ results: outcome.results });
}
