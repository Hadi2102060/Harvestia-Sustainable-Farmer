CREATE TABLE IF NOT EXISTS public.project_documentation (
  id text PRIMARY KEY DEFAULT 'harvestia' CHECK (id = 'harvestia'),
  published_content jsonb NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  publish_at timestamptz,
  unpublish_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_documentation_drafts (
  id text PRIMARY KEY DEFAULT 'harvestia' CHECK (id = 'harvestia'),
  draft_content jsonb NOT NULL,
  publish_at timestamptz,
  unpublish_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('docs-team-images', 'docs-team-images', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

ALTER TABLE public.project_documentation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_documentation_drafts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.project_documentation FROM PUBLIC;
GRANT SELECT ON public.project_documentation TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.project_documentation TO authenticated;

REVOKE ALL ON public.project_documentation_drafts FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_documentation_drafts TO authenticated;

DROP POLICY IF EXISTS "Public can read published project documentation" ON public.project_documentation;
CREATE POLICY "Public can read published project documentation"
  ON public.project_documentation
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published
    AND (publish_at IS NULL OR publish_at <= now())
    AND (unpublish_at IS NULL OR unpublish_at > now())
  );

DROP POLICY IF EXISTS "Admins can read all project documentation" ON public.project_documentation;
CREATE POLICY "Admins can read all project documentation"
  ON public.project_documentation
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert project documentation" ON public.project_documentation;
CREATE POLICY "Admins can insert project documentation"
  ON public.project_documentation
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update project documentation" ON public.project_documentation;
CREATE POLICY "Admins can update project documentation"
  ON public.project_documentation
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete project documentation" ON public.project_documentation;
CREATE POLICY "Admins can delete project documentation"
  ON public.project_documentation
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage project documentation drafts" ON public.project_documentation_drafts;
CREATE POLICY "Admins can manage project documentation drafts"
  ON public.project_documentation_drafts
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view documentation team images" ON storage.objects;
CREATE POLICY "Public can view documentation team images"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'docs-team-images');

DROP POLICY IF EXISTS "Admins can manage documentation team images" ON storage.objects;
CREATE POLICY "Admins can manage documentation team images"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'docs-team-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'docs-team-images' AND public.is_admin());

CREATE OR REPLACE FUNCTION public.touch_project_documentation_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_project_documentation_updated_at ON public.project_documentation;
CREATE TRIGGER touch_project_documentation_updated_at
  BEFORE UPDATE ON public.project_documentation
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_project_documentation_updated_at();

DROP TRIGGER IF EXISTS touch_project_documentation_drafts_updated_at ON public.project_documentation_drafts;
CREATE TRIGGER touch_project_documentation_drafts_updated_at
  BEFORE UPDATE ON public.project_documentation_drafts
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_project_documentation_updated_at();

DO $$
DECLARE
  initial_content jsonb := $docs${
    "title": "Harvestia — Sustainable Farmer",
    "tagline": "Climate-smart agriculture learning, tools, and simulation",
    "team_name": "",
    "sections": [
      {"id":"overview","title":"Project overview","status":"static","body":"Harvestia is a web application for agricultural learning and interactive farming tools. It combines course content, environmental data views, a rule-based simulation, and community features. A companion Expo application is present in the repository; mobile feature coverage differs from web."},
      {"id":"problem-solution","title":"Problem and solution","status":"static","body":"Farmers and agricultural learners face climate variability and complex environmental information. Harvestia provides learning materials and interactive tools to explore sustainable farming concepts. Its simulation is an educational model and is not a farm-specific forecast or professional agronomic recommendation."},
      {"id":"users-impact","title":"Target users and impact","status":"static","body":"The platform is designed for farmers, students, agricultural trainees, educators, and people interested in sustainable farming. It supports learning and exploration; no adoption, yield improvement, or other impact statistics are currently published here."},
      {"id":"why-now","title":"Why now","status":"static","body":"Harvestia explores how digital learning and Earth-observation information can support climate-smart agriculture education. The project does not publish a quantified urgency or external market statistic in this documentation."},
      {"id":"product-features","title":"Product features","status":"static","body":"Current web routes include courses and lessons, quizzes, story journeys, profile and progress pages, certificates, a farming simulation, mini-games, facts, a community forum, crop calendar, disease scanner, field mapping, livestock grazing, weather and environmental data views, and an admin portal. Availability of database-backed features depends on Supabase configuration."},
      {"id":"feature-matrix","title":"Feature matrix","status":"static","body":"Implemented route links are listed in the product demo section. Planned items are labelled as roadmap proposals. The page does not expose private user records or invent adoption counts. API health is not monitored as a public live metric."},
      {"id":"screenshots-demo","title":"Product screenshots and demo links","status":"static","body":"No verified product screenshot gallery is configured. Explore the live application using the links below: [Home](/), [Courses](/courses), [Simulation](/simulation), [Crop disease scanner](/disease-scanner), [Field mapping](/field-mapping), and [Community](/community)."},
      {"id":"market-opportunity","title":"Market opportunity","status":"static","body":"## Who the product is designed to serve\nHarvestia is built for smallholder and emerging farmers, agricultural students, educators, and people who want to understand climate-smart farming through practical learning and interactive tools. Potential institutional users include agricultural education programs and farmer-support organizations; no customer demand or procurement has been independently validated.\n\n## The need we address\nThe product brings learning content, environmental-data views, a deterministic farming simulation, and farm-planning tools into one application. This is a description of product scope, not a quantified estimate of the market or the number of people who need it.\n\n## Sizing status\nNo independently verified total addressable market, serviceable market, market-share estimate, or regional demand study is published. Before adding market figures, document the geography, user segment, calculation method, research date, and links to credible sources. No market-size figure is asserted in this document."},
      {"id":"business-model","title":"Business model","status":"static","body":"## Current status\nNo confirmed revenue model, active paid plan, customer contract, or pricing schedule is published. This documentation does not imply that Harvestia currently earns revenue.\n\n## Options to validate\nPossible models for future research include institutional access for agricultural education providers, paid training or implementation support, and grant- or partner-funded deployments for public-interest learning. These are hypotheses for validation; none is represented as selected, launched, or commercially proven.\n\nA business model should be published only after the team confirms the intended payer, user, service scope, pricing, delivery costs, and any pilot or contract evidence."},
      {"id":"traction","title":"Traction","status":"static","body":"## Product progress\nThe repository contains an implemented web application with learning courses and quizzes, story journeys, a deterministic farming simulation, environmental-data views, a Gemini-powered crop-image assessment, field tools, and community features. The feature matrix and technical sections describe what is present in the codebase.\n\n## Adoption and impact evidence\nNo independently verified active-user, retention, course-completion, revenue, farm-outcome, or environmental-impact metrics are currently published. A working feature is evidence of implementation; it is not evidence of adoption or measured impact. Private user analytics are not exposed on this public page.\n\nFuture metrics should include a measurement period, population and denominator, collection method, privacy review, and any limitations before they are presented as traction."},
      {"id":"competition","title":"Competition","status":"static","body":"## Landscape to assess\nHarvestia overlaps with several broad product categories: agricultural learning platforms, farm decision-support tools, satellite and weather dashboards, and crop or resource-management simulators. This category-level view is a starting point for research, not a completed competitor analysis.\n\n## How Harvestia is positioned today\nThe current product combines learning content, environmental-data views, a rule-based farming simulation, and interactive farm tools in one application. Similar combinations may exist elsewhere; no exclusivity, superiority, or market-leading position is claimed.\n\nA useful comparison should name current products only after research, cite dated sources, compare the same user needs and geographies, and distinguish verified capabilities from marketing claims. No sourced competitor table is published yet."},
      {"id":"unique-advantage","title":"Product approach","status":"static","body":"Harvestia brings together four parts of the current product: (1) agriculture courses, quizzes, and story-based learning; (2) a deterministic simulation where users explore crop, soil, irrigation, fertilizer, and environmental scenarios; (3) environmental-data views that retrieve and present supported NASA products; and (4) interactive farm tools such as the crop calendar, field mapping, and crop-image health assessment.\n\nThe simulation uses application rules and formulas. Gemini is used for an initial visual assessment in the disease scanner. These are distinct implementation paths. This product mix describes the current codebase; it is not a claim of exclusive technology, validated yield forecasting, or a proven competitive advantage."},
      {"id":"go-to-market","title":"Go-to-market","status":"planned","body":"## Current status\nNo verified customer-acquisition channel, distribution partnership, sales pipeline, or launch plan is published. Harvestia does not claim an established farmer network or institutional customer base.\n\n## Pilot approach to test\nA future, proposed first step is to invite agricultural educators, university programs, extension workers, and farmer groups to review the learning and simulation workflows. A pilot should define its location and participant criteria, obtain appropriate consent, and measure task completion, comprehension, repeat use, and practical usefulness.\n\n## What must be learned\nThe team would need to test which users receive the most value, what devices and connectivity are available, which languages and crops need support, and whether an institution or another partner would fund ongoing access. This is a proposed validation plan, not a launched or proven distribution strategy."},
      {"id":"vision","title":"Vision","status":"planned","body":"Harvestia's long-term direction is to make climate-smart agriculture easier to learn and explore by connecting practical education with understandable environmental information and hands-on farm scenarios.\n\nThe product aims to help learners build intuition about crop, soil, water, nutrient, and climate decisions before applying those ideas in real settings. The current simulation is an educational tool, and the disease scanner provides an initial visual assessment; neither replaces local agronomic advice or a validated scientific forecast.\n\nThis is a product vision, not a claim that Harvestia has already changed farm outcomes or reached a defined number of farmers. Progress should be judged through transparent pilots, user feedback, and evidence reviewed with agricultural experts."},
      {"id":"technology","title":"Technology stack","status":"static","body":"Web: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, and TanStack Query. Backend: Supabase Auth, PostgreSQL, Row Level Security, Storage, and Edge Functions. Visualization: Recharts, Deck.gl, and MapLibre GL. Mobile: Expo, React Native, and TypeScript."},
      {"id":"architecture","title":"System architecture","status":"static","body":"The browser application calls Supabase for authentication and database operations. Supabase RLS controls access to protected records. Edge Functions provide server-side NASA data retrieval and Gemini Vision image assessment. The agricultural simulation runs as deterministic client-side TypeScript logic."},
      {"id":"data-flow","title":"Data flow","status":"static","body":"Environmental data requests pass from the web client through the nasa-data Edge Function, which validates requests and retrieves supported upstream products. Crop images are sent to the crop-disease-vision Edge Function and then to Gemini. Simulation inputs are processed locally by deterministic formulas; they are not sent to an LLM."},
      {"id":"nasa-data","title":"NASA data integrations","status":"live","body":"The nasa-data function supports NASA POWER and live MODIS NDVI, SMAP L4 soil-moisture, and GPM IMERG Early data retrievals. The map uses NASA GIBS imagery layers. Other NASA-labelled visualization series may be synthetic demonstrations. Check source labels in the application; do not interpret demos as live observations."},
      {"id":"gemini-vision","title":"Gemini Vision crop disease scanner","status":"live","body":"The crop disease scanner sends an uploaded crop image and optional symptom hint from a Supabase Edge Function to Google Gemini Vision. The prompt requests a structured initial visual assessment in Bengali or English. The result is not a confirmed diagnosis; consult a qualified local agricultural expert before consequential treatment decisions."},
      {"id":"simulation-method","title":"Agricultural simulation methodology","status":"static","body":"The simulation uses deterministic, simplified TypeScript rules for crop, soil, irrigation, fertilizer, scenario stress, moisture, yield progression, costs, and scores. These are educational heuristics, not validated scientific forecasts. The current screen calculation and the shared simulation engine are distinct code paths; neither is presented as FAO-56 benchmarking."},
      {"id":"backend-functions","title":"Backend and Supabase Edge Functions","status":"static","body":"This repository contains two Edge Function entry points: nasa-data for validated environmental-data requests, retrieval, normalization, caching, and rate limiting; and crop-disease-vision for validated image input and server-side Gemini Vision requests. The shared rate-limit module is a helper, not a separate function."},
      {"id":"api-documentation","title":"API documentation","status":"static","body":"The app invokes Supabase Edge Functions: POST /functions/v1/nasa-data for validated NASA data requests and POST /functions/v1/crop-disease-vision for uploaded crop-image assessment. Both functions have JWT verification enabled in supabase/config.toml. NASA requests support the data products described in the NASA section; the disease endpoint uses the server-side GEMINI_API_KEY secret. These are app integrations, not a public third-party API guarantee. Exact request shapes and validation limits are documented in the repository source."},
      {"id":"data-layer","title":"Data layer and privacy","status":"static","body":"Supabase PostgreSQL stores application records and the NASA cache. User-owned records are protected by Row Level Security policies. Environmental requests may include location coordinates. The disease scanner sends the selected image and optional symptom hint to Gemini through a server-side Edge Function. Do not upload sensitive personal information in images."},
      {"id":"ai-layer","title":"AI layer","status":"static","body":"The runtime generative-AI feature is Gemini Vision image assessment in the crop disease scanner. Courses, quizzes, stories, and simulation logic are not generated by an LLM in the current application. No RAG, vector database, MCP server, multi-agent orchestration, fine-tuning, or model-accuracy benchmark is implemented or claimed here."},
      {"id":"security-privacy","title":"Security and privacy","status":"static","body":"Admin routes check the signed-in user's admin role through the database is_admin() function. Supabase RLS policies protect database operations. Service credentials and AI provider keys belong in server-side secrets, not browser bundles. The disease scanner transmits user-selected images and optional symptom hints to Gemini via the Edge Function; do not claim zero personal data transmission."},
      {"id":"testing-limitations","title":"Testing and limitations","status":"static","body":"The repository includes Vitest tests for selected UI behavior, NASA validation and normalization, rate limiting, and simulation calculations. These tests do not establish scientific accuracy or Gemini diagnosis quality. Hosted functionality depends on the required migrations, policies, secrets, and Edge Functions being deployed. No user counts, adoption metrics, or performance benchmarks are asserted here."},
      {"id":"performance","title":"Performance and scalability","status":"static","body":"The web app lazy-loads route modules. NASA data responses use a Supabase cache with a six-hour lifetime where configured, and Edge Functions apply request validation and rate limiting. No load-capacity, latency, token-reduction, or throughput benchmark is currently published."},
      {"id":"analytics-kpis","title":"Analytics and KPIs","status":"static","body":"The application has admin-only analytics and visitor reporting. This public documentation does not display user-level records or counts because no privacy-reviewed public aggregate feed is configured. Product KPIs such as course completion and retention are candidates for future measurement, not published results."},
      {"id":"roadmap","title":"Future roadmap","status":"planned","body":"Potential next steps include expanding mobile feature parity, improving offline learning access, and adding broader integration tests for Supabase-backed workflows. These are plans, not shipped capabilities."},
      {"id":"team","title":"Team and contributors","status":"static","body":"Approved public contributor profiles appear below when added by an administrator. Email addresses are hidden unless the contributor has explicitly approved public display."},
      {"id":"changelog","title":"Changelog","status":"static","body":"Published release notes appear below."}
    ],
    "team": [],
    "changelog": []
  }$docs$::jsonb;
BEGIN
  INSERT INTO public.project_documentation (id, published_content, is_published, publish_at, unpublish_at)
  VALUES ('harvestia', initial_content, true, '2027-06-10 00:00:00+06'::timestamptz, '2027-06-14 23:59:00+06'::timestamptz)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.project_documentation_drafts (id, draft_content, publish_at, unpublish_at)
  VALUES ('harvestia', initial_content, '2027-06-10 00:00:00+06'::timestamptz, '2027-06-14 23:59:00+06'::timestamptz)
  ON CONFLICT (id) DO NOTHING;
END
$$;
