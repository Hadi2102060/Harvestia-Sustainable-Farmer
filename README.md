<div align="center">

# 🌾 Harvestia: Sustainable Farmer

Sustainable Agriculture • Simulation • NASA Data • Gamified Learning

</div>

---

## 1. Overview

Harvestia is a cross‑platform (Web + Mobile) learning and decision-support platform for sustainable agriculture. It combines NASA POWER observations, clearly labelled synthetic remote-sensing demos, interactive simulation, structured learning content, and gamification to help users explore climate‑smart practices.

If you want a concise executive + technical snapshot, see `PROJECT_SUMMARY.md`.

---

## 2. Core Features

| Category               | Feature                                              | Summary                                                            |
| ---------------------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| Dashboard              | Farming modules & KPIs                               | Crop yield trends, weather, sustainability stats                   |
| Simulation             | Weekly crop + resource management                    | Choose crop, soil, location, make decisions, view outcomes         |
| NASA Data              | NASA POWER live data + synthetic demo charts          | Agroclimate observations and clearly labelled illustrative series |
| Learning               | Courses + progress + certificates                    | Structured curriculum with completion tracking                     |
| Story Journey          | Chapter-based narrative                              | Unlock chapters, track story progress via Supabase                 |
| Mini-Games             | Strategy / quiz / optimization                       | Reinforce learning with engagement loops                           |
| Profile & Achievements | Badges, XP, activity feed                            | Motivation and retention mechanics                                 |
| Auth & Session         | Supabase auth (persisted)                            | Email/anon sessions, ready for future providers                    |
| Edge Functions         | `nasa-data`                                          | Secure backend logic + API proxying                                |

---

## 3. Tech Stack

**Web**: Vite, React 18, TypeScript, Tailwind CSS, shadcn-ui, React Router, React Query, recharts, deck.gl, maplibre-gl

**Mobile (in progress)**: Expo (React Native), React Navigation, TypeScript

**Backend / Infra**: Supabase (Postgres, Auth, Edge Functions, Storage)

**Data & Visualization**: NASA POWER (proxied), synthetic remote-sensing demos, custom hooks, charts, geospatial layers

**Utilities**: lucide-react icons, embla-carousel, date-fns

---

## 4. Repository Structure

```
supabase/              # SQL migrations + edge functions
src/                   # Web application source
    components/          # Reusable UI + feature components
    pages/               # Route-level containers
    hooks/               # Custom data & logic hooks
    integrations/supabase# Generated types + client
mobile/                # Expo React Native app scaffold
PROJECT_SUMMARY.md     # Executive + technical overview
```

`shared/`: Added `src/shared/simulation` containing framework‑agnostic pure logic (types + engine) to be shared by web + mobile.

---

## 5. Environment Variables

Create a `.env` (web) and `.env.local` or `.env` (mobile) with:

```
# Web (Vite) – prefix required
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...

# Optional alias used by code if present
VITE_SUPABASE_PUBLISHABLE_KEY=...

# Comma-separated admin emails to show the Admin UI route (not server authorization)
VITE_ADMIN_EMAILS=...

# Mobile (Expo) – PUBLIC prefix for exposure
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```

Never commit service-role or third-party API keys. Supabase anon/publishable keys are public client identifiers; RLS and function authorization are the security boundary. Rotate any credentials that were exposed in Git history according to the provider's rotation guidance.

---

## 6. Setup & Installation

### Web App

```bash
git clone <REPO_URL>
cd Harvestia-Sustainable-Farmer
npm install
cp .env.example .env  # then fill values
npm run dev
```

### Mobile (Expo)

```bash
cd mobile
npm install
cp .env.example .env
npm start
```

Use Expo Go or an emulator to preview.

---

## 7. Development Workflow

1. Branch naming: `feature/<name>` or `fix/<name>`
2. Run `npm run lint` before committing
3. Keep hooks pure; side effects inside `useEffect`/service wrappers
4. Prefer React Query for async data
5. Use edge functions for any external API that needs protection

Recommended future scripts:

```
npm run typegen   # (planned) regenerate Supabase types
npm run test      # (planned) run unit tests
```

---

## Admin Setup (Quiz CRUD)

The Admin UI at `/admin/quiz` uses `VITE_ADMIN_EMAILS` as a client-side visibility gate only. It is not an authorization boundary: database RLS policies must enforce every admin read and write.

1. Optionally set a client-side UI allowlist in `.env`:

```
VITE_ADMIN_EMAILS="admin1@example.com,admin2@example.com"
```

2. Apply the latest Supabase migrations. Grant the initial admin role only through a trusted Supabase dashboard or server-side database connection.

The repository does not currently contain an `admin-quiz` Edge Function. Quiz and profile operations use the signed-in client and database RLS; never put a service-role key in the browser or mobile app.

---

## 8. Simulation Module (High-Level)

State tracks: mode, crop, soil, location, week, budget, decisions, outcomes. Extend by extracting pure calculation helpers (e.g., yield model, moisture balance) into `shared/simulation/` for reuse.

Planned Enhancements:

- Deterministic seed-based scenarios
- Constraint validation (budget / resource caps)
- Performance profiling with memoized selectors

---

## 9. NASA Data Integration

- The web client first checks the public, non-user-specific `nasa_data_cache`, then calls the Supabase Edge Function `nasa-data`.
- NASA POWER daily agroclimate observations are fetched from NASA's API by the Edge Function and cached for six hours.
- MODIS, SMAP, GISS, OCO-2, Landsat, and other non-POWER responses are synthetic demo data in the current Edge Function; they are not live satellite retrievals.
- `NASADataVisualization` renders those synthetic series as charts. `NASAPowerChart` renders NASA POWER variables for the selected coordinates.
- Hooks (`useNASAData`) expose loading and error states. Development fallback data is also synthetic and should be identified as such.

Future:

- Local caching layer (React Query cache hydration)
- Rate limiting & fallback dummy dataset
- Expand parameterization (date ranges, bounding boxes)

---

## 10. Mobile Parity Roadmap

| Phase | Scope                                          |
| ----- | ---------------------------------------------- |
| 1     | Auth + Dashboard snapshots                     |
| 2     | Courses + Story Journey (read-only)            |
| 3     | Mini-games + Achievements                      |
| 4     | Simplified Simulation input & result summary   |
| 5     | Offline caching (courses + last NASA snapshot) |

---

## 11. Testing Strategy (Planned)

- Unit: hooks (auth, NASA, simulation math)
- Integration: page flows (auth → dashboard → course)
- Edge Functions: contract tests using mocked NASA responses
- Visual: Storybook or Ladle (future) for component states

---

## 12. Performance Notes

- Dynamic import heavy map/chart components
- Use stable key partitioning in React Query
- Memoize expensive derived stats in simulation
- Consider Web Worker / Off-main-thread for heavier calculations

---

## 13. Security & Compliance

- User-owned rows must be scoped by `auth.uid()` in RLS. Admin access is enforced by database role checks; client email allowlists are UX-only.
- Public Supabase anon/publishable keys are intended for clients; service-role and third-party API keys remain server-only.
- Edge Functions validate request shape, cap payloads, and apply server-side rate limits. Deploy the migrations and function configuration before relying on these controls.
- See [Judge Walkthrough](docs/JUDGE_WALKTHROUGH.md) for the NASA data flow, a reproducible simulation calculation, and the security review/deployment checklist.

---

## 14. Contributing

Contributions welcome! If adding domain logic, aim for framework-agnostic modules placed (future) under `shared/`. Submit PRs with a concise description + screenshots (if UI).

---

## 15. License

MIT License. See `LICENSE`.

---

## 16. Attribution & Inspiration

Uses open satellite data concepts (NASA / remote sensing). All data usage should respect respective API terms.

---

## 17. Quote

> “The ultimate goal of farming is not the growing of crops, but the cultivation and perfection of human beings.” — Masanobu Fukuoka

---

For strategic overview: read `PROJECT_SUMMARY.md`.

Happy building 🌱
