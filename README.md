# Tend — a kinder habit garden

Tend is a calm, private habit tracker. It was inspired by the simple check-ins and
flexible schedules of **Loop Habit Tracker** on Google Play, then rebuilt with an
original journal-style interface and its own features.

**Live site:** https://opolis8.github.io/tend/ — the site deploys to GitHub Pages
on each push to `main`.

## What makes it different

- **Tiny-step check-ins** — every habit has a hard-day version. A tiny step earns
  60% of a full step and half a care point, so low-energy days still count.
- **Energy check-in** — choose Low, Steady or Bright for the day. Low energy makes
  tiny steps the main action. Every check-in still counts the same.
- **A living garden** — each habit grows from seed to sprout, leaves, bud, bloom
  and flourish as you tend it. Plants never wilt; they wait for you. There are
  eight kinds of plant: a flower, a herb, a vine, a tree, a sunflower, a cactus,
  a fern and a berry bush. The habit symbol picks a starting plant, and you can
  choose any plant in the habit form. The Garden page has two views: **Garden**
  shows all plants in soil boxes on one raised lawn with a cottage, an arch,
  pines and fences, and lets you tap a plant to see its growth; **Cards** shows each habit
  with its growth bar, 30-day vitality and 4-week trace. A small plant on each Today card sways when you log a check-in.
  Tiny steps add sparkles.
- **Gentle rhythm instead of brittle streaks** — 30-day vitality, a 4-week trace
  for each habit, a 30-day care chart and a weekday pattern show how you show up.
- **Backfill the last 7 days** — tap any day in the week strip to add or change a
  check-in. Future days are never shown.
- **Flexible schedules** — daily, weekday, weekend and custom weekday schedules.
- **Optional gentle reminders** — pick a time for any habit and allow browser
  notifications. On due days Tend nudges you once if the habit is still open.
  It only checks while Tend is open, so a closed browser sends nothing.
- **Private by design** — no account, no cloud, no tracking. Everything is saved
  in this browser. Export a JSON backup or import one on another device.

It works as an installable web app: a manifest, icons and a service worker let
it open offline after the first visit.

## Stack

- React 19 + TypeScript + Vite 8
- Plain CSS with design tokens (no UI framework)
- `lucide-react` icons
- Hono Worker that serves the static build and a small `/api/health` route
- No database, auth or external API

## Run it

```sh
bun install
bun run dev        # http://localhost:3000 (Vite + the Worker in workerd)
bun run typecheck
bun run build      # dist/client (assets) + dist/tend/index.js (Worker)
bun run preview
```

## Project map

| Path | What it holds |
| --- | --- |
| `src/lib/model.ts` | Habit types, seed garden, local storage, validation, vitality and plant-stage logic |
| `src/lib/dates.ts` | Local-date helpers, last-7-days strip, Monday-first week grid, formatting |
| `src/lib/io.ts` | JSON export and validated import |
| `src/lib/reminders.ts` | Reminder checks, permission helpers and browser notifications |
| `src/pages/TodayPage.tsx` | Greeting, week strip, energy choice, habit cards with tiny/full check-ins |
| `src/pages/GardenPage.tsx` | Habit plant cards, stage, vitality, care points and 4-week trace |
| `src/pages/InsightsPage.tsx` | 30-day summary, daily chart, weekday pattern and garden note |
| `src/pages/HabitForm.tsx` | Create, edit and remove a habit, reminder time and plant choice |
| `src/pages/DataModal.tsx` | Backups, sample garden and clear-all controls |
| `src/components/ui.tsx` | Plant illustration, progress ring, accessible modal and toast |
| `src/worker/index.ts` | Worker entry: health route, JSON 404 for unknown API paths, assets fallback |
| `public/` | PWA manifest, icons and offline service worker |

Data is stored under the `tend:v1` key in `localStorage`. The first visit loads a
sample garden with three habits and about a month of history. "Your data" in the
sidebar (or the shield button on mobile) can load the sample again or clear it.
Reminder times live on each habit; the small once-a-day reminder log sits under
`tend:reminders:v1` and is not part of a backup.

## Deploy with Freebuff Sites

`deploy.json` points at the production build. Run `bun run build`, then deploy
this folder with Sites. The Worker has no bindings, secrets or database needs.
Unknown API paths return JSON 404 and every other path falls through to the
single-page app.

## Credits

Interface, copy and code in this project are original. The product reference is
[Loop Habit Tracker](https://play.google.com/store/apps/details?id=org.isoron.uhabits)
(open source, GPLv3): simple habit check-ins, flexible schedules, charts and
offline privacy.
