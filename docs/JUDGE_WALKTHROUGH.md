# Judge Walkthrough

## 1. NASA data: collection, processing, and visualization

### Data path

1. A page selects a location and asks `useNASAData` for a data type.
2. The hook sends MODIS, SMAP, and GPM requests to the `nasa-data` Supabase Edge Function. It bypasses browser-side cache entries for these live products.
3. The Edge Function validates coordinates, limits GPM requests to 31 days, and applies a server-side rate limit. MODIS NDVI is fetched from the public ORNL DAAC MOD13Q1 subset API. SMAP point series use Harmony with the NASA SMAP L4 SPL4SMGP v008 root-zone variable; GPM point series use GES DISC Harmony with the GPM IMERG Early v07 half-hourly precipitation variable.
4. SMAP root-zone moisture is returned in volumetric units (m³/m³) and converted to percent for display. GPM precipitation rate (mm/hr) is aggregated to daily totals by multiplying each 30-minute rate by 0.5 hours. MODIS raw NDVI is scaled by `0.0001` and low-quality pixels are excluded.
5. Mission data requests use the `NASA_EARTHDATA_TOKEN` Supabase Function secret; it is never sent to the browser. Successful responses are cached in `nasa_data_cache` for six hours. `AgricultureMap` independently displays live NASA GIBS WMTS tiles for MODIS Terra NDVI and daytime land-surface temperature, SMAP L4 soil moisture, and GPM IMERG precipitation. GIBS tiles are visual overlays, not numeric point retrievals.

GPM IMERG Early is a near-real-time preliminary product; it is not the delayed, gauge-adjusted Final Run. NASA POWER is still used for weather variables, not as a substitute for SMAP/GPM. Other NASA-labelled visualization cards still use synthetic demo data and do not represent live GISS/OCO-2/Landsat retrievals.

NASA POWER uses NASA's API in local development and returns unavailable data rather than synthetic weather if the request fails. Synthetic local demo values remain for unsupported data types only; they must not be presented as live NASA observations. The browser does not need NASA credentials; the service-role key and Gemini key belong only in Supabase Function secrets.

### Dashboard and advisor figures

- The advisor shows the latest available daily NASA POWER temperature/humidity, latest SMAP L4 root-zone moisture observation, and latest daily GPM IMERG total. Each value carries its source and observation date; absent values show `—`. Its rule-based guidance uses only available observations, never fills missing inputs with defaults, and does not represent readings as forecasts.
- A latest-reading card and a chart-period mean are different aggregations, not conflicting measurements: the SMAP visualization shows the returned-period mean and its latest point, the dashboard moisture score uses the last seven SMAP observations, and `SoilMoistureNow` shows one latest observation with its timestamp. NASA POWER chart axes use ISO dates; MODIS NDVI is displayed on its native 0–1 scale.
- The dashboard's `SMAP Moisture Score` is `clamp(100 - 3 × |mean SMAP moisture (%) - 30|, 0, 100)`. The 30% reference is a generic heuristic, not a crop- or soil-specific irrigation target.
- The `Environmental Conditions` index averages only available normalized readings: latest NASA POWER temperature, humidity, wind and solar; recent SMAP moisture, MODIS NDVI and seven-day GPM rainfall. It is an app-defined index, not direct field health.
- `Sustainability Points` = `100 × achievements + 120 × completed courses + 150 × certificates + 10 × recent mean NASA POWER solar exposure`. These are product-defined points, not a percentage or measured sustainability. Learning-record counts are course plus story progress entries, not field counts.
- Static percentage trend badges, fabricated field/pasture totals, and fabricated `water saved` figures have been removed.

### What to show

- Select a location in the agricultural simulation to see coordinates used by MODIS, SMAP, and GPM requests.
- Show the SMAP L4 root-zone chart and the GPM IMERG daily rainfall chart with their dataset/source badges and units.
- Show the MODIS MOD13Q1 16-day composite series and explain its scale factor and quality filtering.
- In the map, enable the MODIS, SMAP, and GPM layers to demonstrate live NASA imagery. GIBS selects the latest available date for each layer; product refresh schedules differ.
- Identify non-POWER cards as demo/synthetic data so the demo does not overstate the current NASA integrations.
- Explain the cache-first request path and six-hour cache lifetime; cached NASA observations are public, not personal user records. Earthdata credentials remain only in Supabase Function secrets.

## 2. Simulation calculation

The shared, deterministic calculation is `runSimulationStep` in `src/shared/simulation/engine.ts`. It is a simplified teaching heuristic, not a crop-yield forecast. Its inputs include crop, soil, scenario, week, that week's decisions, and the previous state.

Example input: sandbox mode, wheat, loam, week 1, with 50 irrigation units and 25 fertilizer units.

| Quantity | Calculation | Result |
| --- | --- | ---: |
| Base target yield | Wheat lookup | 4.5 t/ha |
| Irrigation effect | `min(50 / 100, 1)` | 0.5 |
| Fertilizer effect | `min(25 / 50, 1)` | 0.5 |
| Stress penalty | Sandbox mode | 0 |
| Growth factor | `(0.5 × 0.4 + 0.5 × 0.4 + 0.2) × (1 - 0)` | 0.6 |
| Week 1 yield | `0.6 × (4.5 / 8)` | 0.34 t/ha (rounded) |
| Soil moisture | `clamp(28 + 0.5 × 8 - (5 - 0.5), 5, 60)` | 27.5% |
| Nitrogen leached | `0 + (0.5 × 0.4 + 0.1)` | 0.30 |
| ET gap | `max(0, 30 - 27.5)` | 2.5 |
| Costs | Irrigation `50 × $0.05`; fertilizer `25 × $0.40` | $12.50 total |
| Score | `round((yield / (totalCost / 50 + 1)) × 10 - nitrogen × 0.5 - ET gap × 0.1)` | 3 |

Drought adds a water-stress penalty when irrigation is low; monsoon adds a fertilizer-leaching penalty. Moisture is clamped to 5–60%, and the engine returns week-over-week yield and moisture deltas when a previous state is supplied. The focused regression cases are in `src/__tests__/simulation-engine.test.ts`.

**Important distinction:** the current `AgriculturalSimulation` screen seeds moisture from the selected location's NASA SMAP L4 root-zone soil moisture (or 25% scenario baseline if unavailable), then uses deterministic educational rules: weekly yield adds 0.05 t/ha, moisture drops 0.02 percentage points with a 10% floor, and the scenario score is the average of `min(100, yield / target × 100)` and a moisture score (100 above 20%, otherwise `moisture / 20 × 100`). Revenue is an illustrative `yield × $500 × 10` estimate; profit subtracts recorded costs. Weather, timeline conditions, and financial outputs are not observations or forecasts. The screen's weekly decisions update budget/costs but do not feed the yield/moisture formulas. The shared `runSimulationStep` engine is a separate implementation and is not wired into this screen.

## 3. User data, RLS, and API protection

### Database protections

- Profile rows and user-owned records must be scoped to `auth.uid()`.
- Admin profile and content access must call the database `is_admin()` check against the signed-in user; `VITE_ADMIN_EMAILS` only controls client-side UI visibility.
- The NASA cache contains public upstream/demo data and should be readable but writable only by the server role.
- Rate-limit records are server-managed. The `upsert_rate` RPC is not callable by browser roles. Production verification confirmed `rate_limits` has RLS enabled with a service-role-only policy, and the RPC can execute as `service_role`. Migration `20261217000000_fix_upsert_rate_conflict.sql` fixes an ambiguous `resource` reference in its upsert; its RPC was tested in a rolled-back production transaction.
- Community writes are authenticated and owner-scoped; likes are recorded through a database function rather than arbitrary client updates.
- Quiz answer keys are never returned to learner clients. Learners load question text/options through a safe RPC and submit answers to a server-side grader; direct question writes are admin-only, and each user can read only their own results.
- Achievement awards are scoped to the signed-in user. Certificate issuance and certificate-record writes are restricted to the server role; admins can read certificate records for analytics. Public certificate verification uses a code-based RPC that returns only certificate metadata, not the owner's user ID.

The hardening migration is `supabase/migrations/20261216000000_security_hardening.sql`. Production migration history still contains older local migrations not recorded as applied; do not blindly push them without comparing their schema effects. Test remaining user-owned RLS policies with separate anon, ordinary-user, and admin accounts.

### Edge Functions and secrets

- Function JWT verification is explicit in `supabase/config.toml`. The NASA endpoint validates types, coordinates, dates, and supported POWER parameters before calling NASA.
- The NASA and crop-disease functions apply per-user or pseudonymous per-IP rate limits server-side. Rate-limit failures are closed (the upstream service is not called).
- Crop-image input size and MIME type are validated before sending the image to Gemini.
- `VITE_SUPABASE_ANON_KEY` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` are public client keys; never use a service-role key there. Keep `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` in Supabase Function secrets.
- Local `.env` files are ignored and should not be committed. If a real credential was ever committed, rotate it in its provider; removing it from the current tree does not erase Git history.

### Judge verification checklist

1. Sign in as a regular account and confirm it cannot read or change another user's profile or role.
2. Confirm an admin can manage roles, but changing `VITE_ADMIN_EMAILS` alone does not grant database access.
3. Confirm browser roles cannot insert/update/delete NASA cache rows or call `upsert_rate`.
4. As a regular user, confirm direct quiz-question reads and arbitrary result inserts are denied; verify the safe question RPC omits answers and each account sees only its own results.
5. Send malformed coordinates, unsupported POWER parameters, oversized crop images, and repeated requests; expect 4xx/413/429 responses and no upstream request for invalid or rate-limited input.
6. Check browser/mobile bundles and tracked files for service-role or Gemini keys. Rotate any real keys previously exposed in Git history.

These controls reduce common access and abuse risks, but a production deployment still needs provider-side monitoring, key rotation, backups, and periodic policy tests against the live database.
