# World Cup Concierge ⚽️

Your personal **World Cup 2026** analyst in your pocket. Not another scores app — Concierge answers the questions a fan actually asks:

- **What should I watch today?** — one featured match with a 0–100 **Watch Score**, confidence, and a plain-language "why it matters."
- **Is it worth losing sleep over?** — a **Sleep Advisor** that takes your bedtime, wake time and fan type and sorts the day's matches into *stay up*, *optional*, and *catch the highlights*.
- **What's the story today?** — a single **Daily Story** headline plus a **FOMO Meter** (how much you'd regret skipping).
- **What did I miss?** — a morning **recap**: result of the day, biggest upset, the must-see highlight, and bracket moves.

It's deliberately opinionated and quiet: a dark "analyst terminal" aesthetic built around one signature element — the circular Watch Score ring.

## How it works

There's **no backend and no database.** The entire 2026 tournament (48 teams, all 12 groups, 16 stadiums, and a generated 104-match schedule) is bundled into the app. Every metric — Watch Score, Importance, Entertainment, Upset Potential, Goal Potential, Tournament Impact, FOMO, confidence — is computed **client-side** with deterministic heuristics (`src/lib/engine.ts`). Your preferences and "watched" flags live in `localStorage`. That makes the app fully offline-capable and trivial to deploy.

> **About the data & numbers.** Group composition follows the official 2026 draw. Team strength ratings, the fixture clock, and all "intelligence" scores are heuristic estimates for guidance and discussion — not predictions or betting advice. Because June 11 2026 is opening day, the recap starts empty; flip the clearly-labelled **"Preview with demo results"** toggle to see how it reads with simulated outcomes.

## Live data (realtime)

The app can pull **live scores, results and standings** from an external football API. Because the app runs in the browser, requests go through a tiny same-origin proxy (`src/app/api/wc/[resource]/route.ts`) instead of calling the API directly — this sidesteps CORS and keeps any future keys server-side. It's a thin fetch-and-cache pass-through: still no database, still one Vercel deploy.

- Default upstream: `https://worldcup26.ir/get`. Override with the `WC_API_BASE` env var (e.g. on Vercel → Project → Settings → Environment Variables).
- The browser polls `/api/wc/games` every ~45s; the **Live & results** panel on the Today screen shows what the API reports (live games first, with a connection indicator and auto-refresh).
- **Graceful fallback:** if the API is unreachable, rate-limited, or you're offline, the panel says so and the rest of the app keeps working entirely on bundled data. Nothing breaks.

What's realtime and what isn't: the WIB clock, the live/next-kickoff strip, and the Live & results panel update on their own. The pre-match **intelligence** (Watch Score, win probabilities, narratives) is computed from bundled ratings — it's guidance, not a live feed.

> **Schema note.** The upstream JSON field names aren't documented, so `src/lib/api/normalize.ts` defensively tries common aliases (`home`/`home_team`/`teamA`, `score`/`goals`, `status`/`state`, etc.). It's been tested against several plausible shapes, but if scores or teams show up blank, paste one real `curl https://worldcup26.ir/get/games` response and tighten the field mapping in that one file.

## Time zone

The whole app runs on **Indonesia Western Time (WIB / GMT+7)** — fixed, not the device's zone. Kickoffs display as `… WIB`, "today" is computed in WIB (so the early-morning day boundary is correct), and the Sleep Advisor compares your bedtime/wake against WIB kickoffs. To change the zone, edit `APP_TZ` in `src/lib/utils.ts`.



```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. The experience is mobile-first — use your browser's device toolbar (or your phone) for the intended layout.

```bash
npm run build && npm start   # production build
npm run typecheck            # tsc --noEmit
```

## Deploy to Vercel

Push to a Git repo and import it at [vercel.com/new](https://vercel.com/new), or:

```bash
npm i -g vercel
vercel
```

No environment variables required.

## Tech

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · shadcn-style UI primitives · PWA (manifest + service worker, installable & offline).

## Project layout

```
src/
  app/                 # routes: Today (/), Matches, Match detail, Sleep, Recap
  components/          # ScoreRing (signature), cards, nav, metric bars
  lib/
    data/              # teams, stadiums, generated schedule
    engine.ts          # deterministic Watch Score + all metrics
    narrative.ts       # templated, deterministic storylines
    selectors.ts       # hero / daily story / sleep plan / recap
    store.ts           # localStorage prefs + tournament-day hooks
public/
  manifest.webmanifest, sw.js, icons/
```

Regenerate the app icons any time with `python3 scripts/make_icons.py` (requires Pillow).
