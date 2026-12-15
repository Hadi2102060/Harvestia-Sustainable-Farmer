# Harvestia — Project Summary

## Executive overview

Harvestia is a sustainable agriculture learning and simulation platform for farmers, students, and people interested in agriculture. The web application combines structured learning, interactive farming scenarios, environmental data, and community tools. An Expo/React Native companion application is also included, with a smaller set of features than the web app.

Harvestia is intended to help users understand and explore climate-smart farming practices. It is an educational product: its simulation outputs are simplified estimates, not field measurements, professional advice, or crop-yield forecasts.

## Problem and approach

Climate variability, irregular rainfall, soil and water pressures, and limited access to practical learning can make agricultural decisions challenging. Learners may also find environmental datasets difficult to connect to everyday farming concepts.

Harvestia addresses this learning gap by bringing lessons, quizzes, stories, simulations, weather and Earth-observation information, and interactive farm tools into a single platform. Users can learn concepts and explore hypothetical decisions in an educational setting.

## Users

- Farmers and smallholder growers seeking accessible agricultural learning.
- Students and agricultural trainees.
- Teachers, extension workers, and people interested in sustainable farming.
- Platform administrators managing learning content and reviewing available reports.

## Product capabilities

| Area | Current web capabilities |
| --- | --- |
| Dashboard | Farming modules, weather information, environmental indicators, and links to farm tools |
| Learning | Course catalog, lessons, quizzes, and progress tracking |
| Story journeys | Chapters, learning activities, and story progress |
| Simulation | Crop and resource scenarios with simplified educational outcomes |
| Earth observation | NASA POWER weather/agroclimate observations; live MODIS NDVI, SMAP L4 soil moisture, GPM IMERG Early, and NASA GIBS map layers |
| Farming tools | Disease scanner, crop calendar/reminders, field mapping, livestock grazing, facts, and weather-related tools |
| Games and motivation | Mini-games, game scores, achievements, XP, and progress views |
| Profile and credentials | Profile, results, certificates, and public certificate verification |
| Community | Forum posts and replies, with optional post images |
| Administration | Separate `/admin/*` portal, content administration, user/role management, analytics, visitor/page-view counts, CSV export, and available per-user activity reports |

The repository also contains a mobile app with authentication, dashboard, courses, stories, simulation, games, profile, certificates, and related screens. Mobile coverage is not at parity with the web application.

## Main user journeys

1. Sign in or use the available guest experience, then explore the dashboard.
2. Browse courses and lessons, take quizzes, and review saved learning progress.
3. Follow story chapters and explore sustainable agriculture topics.
4. Try a farming simulation and compare hypothetical resource-management decisions.
5. View weather and Earth-observation data for a selected location.
6. Use farming tools, play mini-games, participate in the community, and review profile achievements or certificates.
7. Administrators use the separate admin portal to manage available content and inspect user, activity, and site reports.

## Data and interpretation

- NASA POWER provides weather and agroclimate data through the `nasa-data` Supabase Edge Function.
- The Edge Function also supports live MODIS NDVI, SMAP L4 soil moisture, and GPM IMERG Early precipitation retrievals; the map uses NASA GIBS imagery layers.
- Some other NASA-labelled charts, unsupported sources, and fallback values use synthetic demonstration data. The application should identify these as demos rather than live satellite observations.
- Simulation outputs use simplified educational rules. They are not validated agronomic predictions.
- Visitor reporting records non-admin page visits using a persistent pseudonymous browser ID. This supports unique-visitor and page-view counts but is not a full traffic attribution or marketing analytics system.
- User activity reports depend on records present in the configured Supabase database.

For data provenance, units, calculation examples, and the detailed distinction between data sources and simulation paths, see [docs/JUDGE_WALKTHROUGH.md](docs/JUDGE_WALKTHROUGH.md).

## Technology and architecture

### Web client

- React 18, TypeScript, Vite, and React Router.
- Tailwind CSS, shadcn/ui, Radix UI, and Lucide icons.
- TanStack Query for server-state patterns and Recharts for charts.
- Deck.gl and MapLibre GL for geospatial visualization.

### Mobile client

- Expo SDK 51, React Native, TypeScript, and React Navigation.
- Supabase client and AsyncStorage for backend connectivity and local session storage.

### Backend

- Supabase Auth, PostgreSQL, Row Level Security, Storage, and Edge Functions.
- `nasa-data` for validated, rate-limited environmental-data requests and caching.
- `crop-disease-vision` for image-based disease scanning when the function is deployed and configured.

### Source layout

```text
src/components/          Shared interface and feature components
src/contexts/            Shared React contexts
src/hooks/               Auth, progress, weather, data, and feature hooks
src/integrations/        Supabase client and generated types
src/pages/               Web route components, including admin pages
src/shared/simulation/   Simulation types, calculations, and engine
supabase/functions/      Edge Function source and shared helpers
supabase/migrations/     Database schema and policy migrations
mobile/                  Expo app source, screens, and configuration
docs/                    Technical walkthroughs and project notes
```

## Admin access and data protection

The `/admin/*` routes use the database `is_admin()` check in the admin layout. Protected data also requires correct Supabase Row Level Security policies. `VITE_ADMIN_EMAILS`, where referenced by some legacy content-admin pages, is only a client-side UI allow-list and must never be treated as authorization.

The repository includes migrations for role fields, admin policies, visitor records, analytics, and user reports. A migration file being present does not mean that it has been applied to the deployed Supabase project. User and analytics screens may therefore be empty or unavailable until the target database has the expected tables, policies, data, and initial admin role.

## Development commands

From the repository root:

```bash
npm install
npm run dev       # web development server
npm run build     # production web bundle
npm run preview   # preview the production bundle
npm run lint      # ESLint
npm test          # Vitest suite
```

For the mobile app:

```bash
cd mobile
npm install
npm start
npm run typecheck
```

Available web scripts also include `npm run check:edge`, `npm run test:ui`, `npm run ladle`, `npm run ladle:build`, and `npm run typegen`.

## Deployment prerequisites

1. Configure web and/or mobile Supabase URL and public anon/publishable key.
2. Review and apply the needed Supabase migrations to the target schema; compare existing production schema before applying.
3. Deploy the required Edge Functions and set their server-side secrets in Supabase.
4. Provision the initial admin role through a trusted database or dashboard process.
5. Configure hosting and verify routes, authentication, RLS, storage, and Edge Functions using separate anonymous, user, and admin accounts.

Never include a service-role key, NASA Earthdata token, or Gemini API key in frontend environment variables or source control. See [README.md](README.md) for the full setup guide and [docs/JUDGE_WALKTHROUGH.md](docs/JUDGE_WALKTHROUGH.md) for detailed production and security notes.

## Current limitations and next steps

- Bring mobile feature coverage closer to the web app.
- Expand offline access to learning materials and cached observations.
- Continue testing RLS and Edge Function behavior across anonymous, user, and administrator roles.
- Improve consent-aware traffic reporting and clarify the limits of visitor counts.
- Expand integration tests for database-backed learning, community, and admin workflows.
- Keep demo datasets and simplified simulation assumptions clearly labelled in the interface and project demonstrations.

## Success measures to consider

- Course starts and completions.
- Quiz participation and learning progress.
- Returning learners and feature engagement.
- Availability and response time of supported environmental-data requests.
- Mobile feature adoption as parity improves.

These are proposed measures; analytics availability depends on the deployed schema and tracking configuration.

---

This document summarizes the current repository implementation and its deployment dependencies. For installation and configuration, start with [README.md](README.md).
