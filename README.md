# Diet Tracker

A small, mobile-friendly calorie and macro tracker. Search foods via the
[USDA FoodData Central](https://fdc.nal.usda.gov/) database, log what you eat
during the day, and watch your progress against a daily goal.

Single-user, no auth (out of scope for v1). Built with Next.js (App Router) +
TypeScript + Tailwind CSS + Prisma + SQLite.

## Features

- **Search** — debounced live search as you type, with calories and macros per
  100 g. Loading, empty, and rate-limit / network error states are surfaced
  in the UI.
- **Daily log** — add foods with an adjustable serving size (grams by
  default). Edit quantity or delete entries. Running totals update as you
  go.
- **Daily goal** — set a calorie target and see a progress bar with
  remaining / over-goal status.
- **History** — totals for the last 14 days, one row per day.
- **Server-side API key** — the USDA key is read from `USDA_API_KEY` in
  `process.env` only. It is never sent to the browser; the
  `/api/foods/search` route is the only place it is used.

## Prerequisites

- Node.js 20 or newer
- A free USDA FoodData Central API key — request one at
  <https://fdc.nal.usda.gov/api-key-signup.html>

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create your local .env file
cp .env.example .env
# then edit .env and paste your real key after USDA_API_KEY=
# (the key is git-ignored — never commit .env)

# 3. Create the SQLite database and apply the schema
npm run db:push

# 4. Seed the singleton settings row (default goal: 2000 kcal)
npm run db:seed
```

## Running

```bash
npm run dev
```

The app will be available at <http://localhost:3000>.

For a production build:

```bash
npm run build
npm run start
```

## Resetting the database

```bash
npm run db:reset   # drops the DB, recreates the schema, re-runs the seed
```

## Project layout

```
prisma/
  schema.prisma       # FoodEntry + UserSettings (singleton)
  seed.ts             # creates the singleton settings row
src/
  app/
    layout.tsx        # root layout, header, nav
    page.tsx          # home: search, progress, today's log
    history/          # /history
    settings/         # /settings (goal form)
    api/
      foods/search/   # USDA proxy
      entries/        # GET (by date) and POST
      entries/[id]/   # PATCH (quantity) and DELETE
      settings/       # GET and PATCH (daily goal)
  components/         # client components: FoodSearch, DailyLog, etc.
  lib/                # prisma singleton, USDA client, date helpers, validation
  types/              # shared TS types
```

## Notes

- **Serving unit is grams by default.** When the USDA result includes a
  `servingSize` in grams, the add dialog suggests that amount; otherwise it
  defaults to 100 g. Stored quantities are a multiplier of 100 g, so a
  quantity of 1.5 means 150 g.
- **Rate limits.** USDA's free tier is throttled. If you hit a 429, the
  search UI shows a friendly "try again shortly" message. If you need more
  throughput, request a higher quota from the USDA.
- **Out of scope for v1:** user accounts, auth, barcode scanning, multi-user.
  The `UserSettings` row is intentionally a singleton (`id = 1`).

## License

Personal-use scaffold — adapt as you like.
