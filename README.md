# Harvestia — Sustainable Farmer

> A climate-smart agriculture learning and simulation platform for farmers, students, and agricultural learners.

Harvestia brings agricultural learning, interactive farming scenarios, environmental data, and community tools together in one web application. A companion Expo/React Native application is also present in the repository. The project is designed to make sustainable farming concepts easier to explore; its simulation outputs are educational estimates and should not be treated as farm-specific forecasts or professional agronomic advice.

**Project summary:** [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) · **NASA and simulation walkthrough:** [docs/JUDGE_WALKTHROUGH.md](docs/JUDGE_WALKTHROUGH.md)

**AI prompt design:** [docs/PROMPT_USAGE.md](docs/PROMPT_USAGE.md)
**Verified AI usage claims:** [docs/AI_USAGE_SUBMISSION.md](docs/AI_USAGE_SUBMISSION.md)

---

## Contents

- [What Harvestia includes](#what-harvestia-includes)
- [Technology](#technology)
- [Repository map](#repository-map)
- [Run the web app](#run-the-web-app)
- [Run the mobile app](#run-the-mobile-app)
- [Environment configuration](#environment-configuration)
- [Supabase setup](#supabase-setup)
- [NASA data and simulations](#nasa-data-and-simulations)
- [Admin portal and reporting](#admin-portal-and-reporting)
- [Commands and checks](#commands-and-checks)
- [Security and deployment notes](#security-and-deployment-notes)
- [Known limits and roadmap](#known-limits-and-roadmap)
- [Contributing and license](#contributing-and-license)

## What Harvestia includes

### Learning and progress

- Course catalog, course details, lessons, and completion tracking.
- Quizzes and quiz attempts.
- Chapter-based story journeys and chapter progress.
- User profile, achievements, results, and certificates, including public certificate verification by code.

### Farming tools

- Agricultural dashboard with weather, environmental indicators, and farming modules.
- Interactive crop and resource simulation.
- NASA data visualizations and agricultural map layers.
- Disease scanner, crop calendar and reminders, field mapping, and livestock grazing pages.
- Facts and practical learning content.

### Community and engagement

- Community forum with posts, replies, and optional post images.
- Mini-games and recorded scores.
- Responsive layouts, English/Bangla translation support, and dark/high-contrast interface options.

### Administration

- Separate `/admin/*` route group with its own full-width layout and sidebar.
- Dashboard and content-management pages for courses, quizzes, stories, community posts, facts, and crop-calendar entries.
- User directory with role and farmer/student type controls.
- Site analytics with registered-user breakdown, recorded visitor/page-view counts, engagement metrics, and CSV export.
- Per-user activity report views for available course progress, story progress, game scores, and certificates.
- Admin profile and system health pages.

### Live documentation

- Public project documentation is available at `/docs`; its published content and last-updated time are read from Supabase.
- Authorized administrators can manage drafts, team profiles, changelog entries, and publication windows at `/admin/docs`.
- Apply `supabase/migrations/20261216040000_project_documentation.sql` after the existing admin/security migrations. Published content is stored separately from admin-only drafts under RLS; the public page stays unavailable until the migration and public read policy are active.
- Apply later `project_documentation` migrations in timestamp order too; `20261219000000_expand_documentation_pitch_sections.sql` expands the pitch sections for installations that already have the documentation tables.
- `20261220000000_documentation_realtime.sql` enables Supabase Realtime for published documentation; open `/docs` pages refresh on published edits and periodically recheck the publication window.
- The seed schedule follows the supplied June 10–14 window in the next calendar year (2027, Dhaka time); an administrator can change it or clear the dates for continuous public access.
- No screenshots, personal team profiles, adoption metrics, or performance claims are seeded unless verified and explicitly added by an administrator.

Admin views require the corresponding Supabase schema, migrations, and database policies to be deployed. Counts describe records available in the configured database; they do not imply that a production deployment has already been configured.

## Technology

| Area | Technologies |
| --- | --- |
| Web | React 18, TypeScript, Vite, React Router |
| UI | Tailwind CSS, shadcn/ui and Radix UI, Lucide |
| Data fetching and charts | TanStack Query, Recharts |
| Mapping | Deck.gl, MapLibre GL |
| Backend | Supabase Auth, PostgreSQL, Row Level Security, Storage, Edge Functions |
| Mobile app | Expo SDK 51, React Native, TypeScript, React Navigation |
| Tests and quality | Vitest, Testing Library, ESLint, TypeScript |

## Repository map

```text
src/
  components/          Shared UI and feature components
  contexts/            React contexts (including audio)
  hooks/               Auth, progress, weather, NASA data, and feature hooks
  integrations/         Supabase client and generated database types
  pages/                Web routes, including pages/admin/
  shared/simulation/    Reusable simulation types, calculations, and engine
supabase/
  functions/            nasa-data, crop-disease-vision, shared rate limiting
  migrations/           Database schema, RLS, and feature migrations
mobile/                 Expo React Native application and screens
docs/                   Technical walkthroughs and project documentation
public/                 Static assets, PWA manifest, and service worker
```

## Run the web app

### Requirements

- Node.js and npm (use a currently supported Node.js LTS release).
- A Supabase project for authentication and database-backed features.

### Install and start

```bash
git clone <REPOSITORY_URL>
cd Harvestia-Sustainable-Farmer
npm install
```

Create a local `.env` file using `.env.example` as a reference, then configure the Supabase URL and public anon/publishable key. Start the Vite development server:

```bash
npm run dev
```

Vite prints the local URL in the terminal. Some pages can render without every optional integration, but authentication, saved progress, community, and admin reports require a configured Supabase project and the relevant database setup.

## Run the mobile app

The repository contains an Expo application with authentication, dashboard, learning, profile, results, simulation, games, and other screens. Its feature coverage is not identical to the web application.

```bash
cd mobile
npm install
```

Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in the mobile environment, then run:

```bash
npm start
```

Use the Expo terminal instructions to open the project in Expo Go or an emulator. The mobile package also provides `npm run typecheck`.

## Environment configuration

### Web (`.env` at the repository root)

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<public-anon-or-publishable-key>

# Optional: used by some legacy/admin content screens as a UI allow-list.
VITE_ADMIN_EMAILS=admin@example.com
```

The client can also use the optional `VITE_SUPABASE_PUBLISHABLE_KEY` or project-ID configuration supported by the Supabase client setup. Check [`.env.example`](.env.example) for the current template.

### Mobile (`mobile/.env`)

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<public-anon-or-publishable-key>
```

Only public client configuration belongs in Vite `VITE_*` or Expo `EXPO_PUBLIC_*` variables. Never put a Supabase service-role key, NASA Earthdata token, or Gemini API key in either client environment.

## Supabase setup

1. Create a Supabase project and configure the authentication provider(s) used by the app.
2. Add the project URL and public anon/publishable key to the web and/or mobile environment.
3. Review the SQL in `supabase/migrations/` against the target database, then apply the required migrations in order using the Supabase CLI or SQL editor. Migrations define features including profiles, learning progress, community, crop calendar, admin roles, visitor tracking, and security policies.
4. Deploy the Edge Functions required by the features you plan to use:

   ```bash
   supabase functions deploy nasa-data
   supabase functions deploy crop-disease-vision
   ```

5. Configure function secrets in Supabase when required. NASA Earthdata and Gemini credentials must remain server-side. Review `supabase/config.toml` for function JWT settings and the function source for required secrets.
6. Create or promote the first administrator through a trusted database/dashboard procedure. Do not make a user an administrator by exposing a service key or trusting a browser-side email list.
7. Test access using separate anonymous, regular-user, and administrator accounts before production use.

Migration files are the source-controlled schema history, but their presence in this repository does **not** prove that they have been applied to a hosted Supabase project. Review the production database before applying migrations, especially where it already has manually created tables or policies.

## NASA data and simulations

The `nasa-data` Edge Function provides NASA POWER weather/agroclimate observations and supports live MODIS NDVI, SMAP L4 soil-moisture, and GPM IMERG Early precipitation retrievals. Requests are validated and rate-limited; NASA credentials needed by Earthdata-backed products are held by the function, and successful data can be cached in Supabase. The map also uses NASA GIBS imagery layers.

Not every visualization represents a live satellite retrieval. Other NASA-labelled demo series, fallback values, and unsupported products may be synthetic. Check the source badges in the interface and [the data walkthrough](docs/JUDGE_WALKTHROUGH.md) for product names, processing details, units, and current limitations.

The farming simulation is an educational model. Its values are simplified estimates and should not be represented as field measurements, guaranteed yields, forecasts, or crop-specific recommendations. The walkthrough documents the calculation paths and distinguishes the screen simulation from the shared simulation engine.

## Admin portal and reporting

The administration portal is served under `/admin`. Its layout checks the signed-in account using the database `is_admin()` function. Database Row Level Security is the real authorization boundary for protected data. The `VITE_ADMIN_EMAILS` variable is a client-side visibility gate used by some legacy content screens; it is not a substitute for database authorization and may need to be aligned with the admin role setup.

User, analytics, visitor, and activity-report screens depend on the relevant migrations and RLS policies being active. Visitor tracking records page paths outside `/admin` using a persistent pseudonymous browser visitor ID. These records support unique visitor and page-view counts; they are not a full analytics product and do not identify a person's real-world identity. Individual activity reports can only show activities represented in the connected database tables.

## Commands and checks

From the repository root:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the web development server |
| `npm run build` | Create the production web build in `dist/` |
| `npm run preview` | Preview the built web application locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest test suite once |
| `npm run test:ui` | Run Vitest in watch/UI mode |
| `npm run check:edge` | Run the Edge Function health/check script |
| `npm run ladle` | Start the component workshop |
| `npm run typegen` | Run the repository's Supabase type-generation script |

Run checks appropriate to your change before opening a pull request. No current test results are implied by this README.

## Security and deployment notes

- Keep user-owned records protected by owner-scoped RLS policies.
- Enforce admin permissions in database policies and trusted server/database functions. A frontend check alone cannot protect data.
- Treat anon/publishable keys as public identifiers; restrict what they can access with RLS.
- Store service-role, NASA Earthdata, and Gemini credentials as server-side Supabase secrets.
- The web app includes PWA assets and deployment configuration, but a successful local build does not itself configure hosting, Supabase migrations, domains, or secrets.
- For security and production verification details, read [docs/JUDGE_WALKTHROUGH.md](docs/JUDGE_WALKTHROUGH.md).

## Known limits and roadmap

- The mobile app is an active companion scaffold and does not yet mirror every web feature or admin capability.
- Visitor reports are based on app-recorded page visits, not a complete traffic attribution or marketing analytics system.
- User reports are limited to activity stored by the configured schema; missing data or unapplied migrations can result in empty reports.
- Additional opportunities include expanding mobile feature parity, offline learning, richer consent-aware analytics, and improving automated integration coverage for Supabase policies and Edge Functions.

## Contributing

1. Create a feature branch, for example `feature/course-improvements` or `fix/visitor-tracking`.
2. Keep reusable business logic independent of presentation where practical; simulation logic belongs in `src/shared/simulation/`.
3. Update documentation when routes, environment variables, schema, or data behavior change.
4. Run relevant lint, type, build, and test checks and describe the results accurately in your pull request.

## License

This project is distributed under the MIT License. See [LICENSE](LICENSE).

---

Built to support sustainable agriculture learning. 🌱
