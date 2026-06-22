// Shared types used by both the server (route handlers, server components)
// and the client (search/log components). Kept in one file because the surface
// area is small.

export type FoodSearchResult = {
  fdcId: number;
  name: string;
  // Nutrients are normalized to per-100 g. The client multiplies by quantity.
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  // If the upstream food has a serving size in grams, we surface it so the
  // client can suggest a sensible default quantity. Optional.
  servingSizeGrams?: number;
  servingSizeUnit?: string;
};

export type FoodEntry = {
  id: number;
  foodName: string;
  caloriesPerServing: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
  servingUnit: string;
  loggedAt: string; // ISO string over the wire
};

export type DailyTotals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type EntriesResponse = {
  date: string; // YYYY-MM-DD
  entries: FoodEntry[];
  totals: DailyTotals;
};

export type SettingsResponse = {
  dailyCalorieGoal: number;
};

export type SearchError =
  | "RATE_LIMIT"
  | "NETWORK"
  | "NO_KEY"
  | "INVALID_QUERY";

export type SearchResponse =
  | { results: FoodSearchResult[] }
  | { error: SearchError; message: string };
