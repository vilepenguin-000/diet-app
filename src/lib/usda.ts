// USDA FoodData Central client. Server-only — the key is read from the
// environment and never exposed to the browser.
//
// The /foods/search endpoint returns a `foods` array. Each food has a
// `foodNutrients` array. Nutrient IDs are USDA's standard IDs:
//   1008  Energy (kcal)
//   1003  Protein
//   1005  Carbohydrate, by difference   (fallback: 2039 "by summation")
//   1004  Total lipid (fat)
//
// We match by ID first, falling back to the nutrient name in case the API
// ever returns nutrients in the alternative "label nutrients" shape.
import type { FoodSearchResult, SearchError } from "@/types";

const USDA_BASE = "https://api.nal.usda.gov/fdc/v1";

type UsdaNutrient = {
  nutrientId?: number;
  nutrientName?: string;
  unitName?: string;
  value?: number;
};

type UsdaFood = {
  fdcId: number;
  description?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients?: UsdaNutrient[];
};

type UsdaSearchResponse = {
  foods?: UsdaFood[];
};

export type SearchOutcome =
  | { ok: true; results: FoodSearchResult[] }
  | { ok: false; error: SearchError; message: string };

function findNutrient(
  nutrients: UsdaNutrient[] | undefined,
  id: number,
  nameMatch: (n: string) => boolean,
): number {
  if (!nutrients) return 0;
  for (const n of nutrients) {
    if (n.nutrientId === id && typeof n.value === "number") return n.value;
  }
  for (const n of nutrients) {
    if (n.nutrientName && nameMatch(n.nutrientName) && typeof n.value === "number") {
      return n.value;
    }
  }
  return 0;
}

function getEnergyKcal(nutrients: UsdaNutrient[] | undefined): number {
  // Prefer Energy (kcal) by ID 1008. Fall back to any "Energy" nutrient that
  // is reported in kcal. USDA sometimes returns both kcal and kJ; we only want kcal.
  const direct = findNutrient(nutrients, 1008, () => false);
  if (direct) return direct;
  for (const n of nutrients ?? []) {
    if (
      n.nutrientName === "Energy" &&
      (n.unitName ?? "").toLowerCase() === "kcal" &&
      typeof n.value === "number"
    ) {
      return n.value;
    }
  }
  return 0;
}

function getProtein(nutrients: UsdaNutrient[] | undefined): number {
  return findNutrient(nutrients, 1003, (n) => n === "Protein");
}

function getCarbs(nutrients: UsdaNutrient[] | undefined): number {
  // 1005 is "Carbohydrate, by difference" and the more common field.
  // 2039 is "Carbohydrate, by summation" — used on some newer records.
  return (
    findNutrient(nutrients, 1005, () => false) ||
    findNutrient(nutrients, 2039, (n) => n.toLowerCase().includes("carbohydrate"))
  );
}

function getFat(nutrients: UsdaNutrient[] | undefined): number {
  return findNutrient(
    nutrients,
    1004,
    (n) => n.toLowerCase().includes("total lipid") || n === "Fat",
  );
}

function normalizeFood(food: UsdaFood): FoodSearchResult {
  const nutrients = food.foodNutrients ?? [];
  // USDA returns nutrient values per 100 g by default for most foundation/
  // survey foods. For branded foods they may be per serving. We can't
  // perfectly disambiguate without `dataType`; the API also has a
  // `foodPortions` array we could use. For v1 we trust the per-100 g
  // default — if a serving is provided in grams we surface it as a hint.
  const calories = getEnergyKcal(nutrients);
  const protein = getProtein(nutrients);
  const carbs = getCarbs(nutrients);
  const fat = getFat(nutrients);

  return {
    fdcId: food.fdcId,
    name: food.description ?? "Unknown food",
    caloriesPer100g: calories,
    proteinPer100g: protein,
    carbsPer100g: carbs,
    fatPer100g: fat,
    servingSizeGrams:
      typeof food.servingSize === "number" &&
      (food.servingSizeUnit ?? "").toLowerCase() === "g"
        ? food.servingSize
        : undefined,
    servingSizeUnit: food.servingSizeUnit,
  };
}

export async function searchFoods(query: string): Promise<SearchOutcome> {
  const apiKey = process.env.USDA_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      error: "NO_KEY",
      message:
        "USDA_API_KEY is not set. Add it to your .env file and restart the dev server.",
    };
  }

  const url = new URL(`${USDA_BASE}/foods/search`);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("query", query);
  url.searchParams.set("pageSize", "10");

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      // Cache briefly so rapid keystrokes don't hammer the USDA endpoint.
      next: { revalidate: 60 },
    });
  } catch {
    return {
      ok: false,
      error: "NETWORK",
      message: "Couldn't reach the USDA FoodData Central API. Check your connection.",
    };
  }

  if (res.status === 429) {
    return {
      ok: false,
      error: "RATE_LIMIT",
      message:
        "USDA rate limit hit. Wait a moment and try again, or request a higher quota at fdc.nal.usda.gov.",
    };
  }

  if (!res.ok) {
    return {
      ok: false,
      error: "NETWORK",
      message: `USDA returned ${res.status}. Try again in a moment.`,
    };
  }

  const data = (await res.json()) as UsdaSearchResponse;
  const results = (data.foods ?? []).map(normalizeFood);
  return { ok: true, results };
}
