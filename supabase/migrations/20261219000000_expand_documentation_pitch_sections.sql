-- Expand the pitch sections for installations that already applied the original
-- documentation migration. Fresh installations receive the same text from the
-- initial seed migration.
CREATE TEMP TABLE harvestia_documentation_pitch_updates (
  id text PRIMARY KEY,
  body text NOT NULL,
  status text NOT NULL
) ON COMMIT DROP;

INSERT INTO harvestia_documentation_pitch_updates (id, body, status) VALUES
('market-opportunity', $body$## Who the product is designed to serve
Harvestia is built for smallholder and emerging farmers, agricultural students, educators, and people who want to understand climate-smart farming through practical learning and interactive tools. Potential institutional users include agricultural education programs and farmer-support organizations; no customer demand or procurement has been independently validated.

## The need we address
The product brings learning content, environmental-data views, a deterministic farming simulation, and farm-planning tools into one application. This is a description of product scope, not a quantified estimate of the market or the number of people who need it.

## Sizing status
No independently verified total addressable market, serviceable market, market-share estimate, or regional demand study is published. Before adding market figures, document the geography, user segment, calculation method, research date, and links to credible sources. No market-size figure is asserted in this document.$body$, 'static'),
('business-model', $body$## Current status
No confirmed revenue model, active paid plan, customer contract, or pricing schedule is published. This documentation does not imply that Harvestia currently earns revenue.

## Options to validate
Possible models for future research include institutional access for agricultural education providers, paid training or implementation support, and grant- or partner-funded deployments for public-interest learning. These are hypotheses for validation; none is represented as selected, launched, or commercially proven.

A business model should be published only after the team confirms the intended payer, user, service scope, pricing, delivery costs, and any pilot or contract evidence.$body$, 'static'),
('traction', $body$## Product progress
The repository contains an implemented web application with learning courses and quizzes, story journeys, a deterministic farming simulation, environmental-data views, a Gemini-powered crop-image assessment, field tools, and community features. The feature matrix and technical sections describe what is present in the codebase.

## Adoption and impact evidence
No independently verified active-user, retention, course-completion, revenue, farm-outcome, or environmental-impact metrics are currently published. A working feature is evidence of implementation; it is not evidence of adoption or measured impact. Private user analytics are not exposed on this public page.

Future metrics should include a measurement period, population and denominator, collection method, privacy review, and any limitations before they are presented as traction.$body$, 'static'),
('competition', $body$## Landscape to assess
Harvestia overlaps with several broad product categories: agricultural learning platforms, farm decision-support tools, satellite and weather dashboards, and crop or resource-management simulators. This category-level view is a starting point for research, not a completed competitor analysis.

## How Harvestia is positioned today
The current product combines learning content, environmental-data views, a rule-based farming simulation, and interactive farm tools in one application. Similar combinations may exist elsewhere; no exclusivity, superiority, or market-leading position is claimed.

A useful comparison should name current products only after research, cite dated sources, compare the same user needs and geographies, and distinguish verified capabilities from marketing claims. No sourced competitor table is published yet.$body$, 'static'),
('unique-advantage', $body$Harvestia brings together four parts of the current product: (1) agriculture courses, quizzes, and story-based learning; (2) a deterministic simulation where users explore crop, soil, irrigation, fertilizer, and environmental scenarios; (3) environmental-data views that retrieve and present supported NASA products; and (4) interactive farm tools such as the crop calendar, field mapping, and crop-image health assessment.

The simulation uses application rules and formulas. Gemini is used for an initial visual assessment in the disease scanner. These are distinct implementation paths. This product mix describes the current codebase; it is not a claim of exclusive technology, validated yield forecasting, or a proven competitive advantage.$body$, 'static'),
('go-to-market', $body$## Current status
No verified customer-acquisition channel, distribution partnership, sales pipeline, or launch plan is published. Harvestia does not claim an established farmer network or institutional customer base.

## Pilot approach to test
A future, proposed first step is to invite agricultural educators, university programs, extension workers, and farmer groups to review the learning and simulation workflows. A pilot should define its location and participant criteria, obtain appropriate consent, and measure task completion, comprehension, repeat use, and practical usefulness.

## What must be learned
The team would need to test which users receive the most value, what devices and connectivity are available, which languages and crops need support, and whether an institution or another partner would fund ongoing access. This is a proposed validation plan, not a launched or proven distribution strategy.$body$, 'planned'),
('vision', $body$Harvestia''s long-term direction is to make climate-smart agriculture easier to learn and explore by connecting practical education with understandable environmental information and hands-on farm scenarios.

The product aims to help learners build intuition about crop, soil, water, nutrient, and climate decisions before applying those ideas in real settings. The current simulation is an educational tool, and the disease scanner provides an initial visual assessment; neither replaces local agronomic advice or a validated scientific forecast.

This is a product vision, not a claim that Harvestia has already changed farm outcomes or reached a defined number of farmers. Progress should be judged through transparent pilots, user feedback, and evidence reviewed with agricultural experts.$body$, 'planned');

UPDATE public.project_documentation AS docs
SET published_content = jsonb_set(
  docs.published_content,
  '{sections}',
  (
    SELECT jsonb_agg(
      CASE WHEN updates.id IS NULL THEN section.value
        ELSE section.value || jsonb_build_object('body', updates.body, 'status', updates.status)
      END
      ORDER BY section.ordinality
    )
    FROM jsonb_array_elements(docs.published_content->'sections') WITH ORDINALITY AS section(value, ordinality)
    LEFT JOIN harvestia_documentation_pitch_updates AS updates ON updates.id = section.value->>'id'
  ),
  updated_at = now()
)
WHERE docs.id = 'harvestia';

UPDATE public.project_documentation_drafts AS docs
SET draft_content = jsonb_set(
  docs.draft_content,
  '{sections}',
  (
    SELECT jsonb_agg(
      CASE WHEN updates.id IS NULL THEN section.value
        ELSE section.value || jsonb_build_object('body', updates.body, 'status', updates.status)
      END
      ORDER BY section.ordinality
    )
    FROM jsonb_array_elements(docs.draft_content->'sections') WITH ORDINALITY AS section(value, ordinality)
    LEFT JOIN harvestia_documentation_pitch_updates AS updates ON updates.id = section.value->>'id'
  ),
  updated_at = now()
)
WHERE docs.id = 'harvestia';
