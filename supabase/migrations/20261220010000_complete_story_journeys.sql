-- Complete the three shipped story journeys with database-backed chapter content.
-- Safe to re-run: stories are matched by title and chapters by story + chapter number.

CREATE TEMP TABLE harvestia_story_seed (
  title TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  estimated_time TEXT NOT NULL,
  chapters JSONB NOT NULL
) ON COMMIT DROP;

INSERT INTO harvestia_story_seed (title, description, difficulty, estimated_time, chapters) VALUES
('Sarah''s Green Valley Farm',
 'Join Sarah as she takes over her grandmother’s farm and learns to read field conditions, protect soil, plan water use, and share practical climate-smart decisions with her farming community.',
 'Beginner', '4 lessons · about 40 minutes',
 $json$[
  {"number":1,"title":"A New Season in Green Valley","description":"Sarah returns to her grandmother’s farm and makes a careful baseline before planting.","duration":"10 min","icon":"Sprout","heading":"Start by observing the farm","sections":[{"title":"A farm in transition","text":"Sarah inherits a small mixed farm in Green Valley. The land is familiar, but the seasons are less predictable than her grandmother remembered. Before changing anything, Sarah walks each field, notes the crop history, checks drainage, and asks neighboring farmers what they have observed."},{"title":"Build a useful baseline","text":"She sketches the field boundaries, marks water points, and starts a farm journal for rainfall, planting dates, field work, and crop condition. Satellite vegetation views can help her compare broad patterns over time, while a field visit confirms what is happening on the ground."},{"title":"Make one practical plan","text":"Sarah chooses a small test plot for the first season. She records the starting conditions so that later decisions can be compared with what actually happened, instead of relying on memory."}],"checklist":["Walk the field boundaries and note drainage and water access.","Record the previous crop and planned crop for each field.","Start a dated farm journal and choose a small test plot."]},
  {"number":2,"title":"Saving Water Through the Dry Weeks","description":"Sarah compares soil conditions and crop needs before scheduling irrigation.","duration":"10 min","icon":"Droplets","heading":"Use water where it helps most","sections":[{"title":"A dry spell changes the plan","text":"Rain is delayed after planting. Sarah checks several points in each field rather than treating the whole farm as if it had the same water need. She observes the crop, checks soil moisture where possible, and considers recent rainfall and the next forecast window."},{"title":"Prioritize and schedule","text":"She groups plots by crop stage and visible stress, then schedules irrigation for the areas that need it first. NASA soil-moisture products provide regional context; they are not a substitute for measurements in a particular field."},{"title":"Protect the soil surface","text":"Sarah adds locally available mulch to a small comparison strip and checks whether it helps retain moisture and reduce weeds. She records the labor and water used so the practice can be judged fairly."}],"checklist":["Check soil and crop conditions at more than one point.","Prioritize irrigation by crop stage and observed need.","Compare a mulched strip with an untreated strip and record observations."],"nasa":{"dataset":"SMAP","purpose":"Regional soil-moisture context; confirm conditions with field observations."}},
  {"number":3,"title":"Choosing a Safer Planting Window","description":"Sarah uses seasonal weather context and local observations to reduce timing risks.","duration":"10 min","icon":"Sun","heading":"Plan around weather risk","sections":[{"title":"Look beyond a single forecast","text":"Sarah reviews recent rainfall and temperature patterns, then checks the short-term forecast before preparing the next plot. Historical context helps her ask better questions, but it cannot guarantee the weather on planting day."},{"title":"Prepare for a workable window","text":"She gets seed and tools ready in advance and avoids working wet soil after heavy rain. If heat or a dry spell arrives, she has a backup plan for smaller planting batches and timely watering."},{"title":"Learn from the season","text":"After planting, Sarah records emergence and any weather stress. Comparing the notes across seasons helps her adjust the calendar to local experience."}],"checklist":["Review recent rainfall and temperature alongside the local forecast.","Prepare seed and tools before the expected planting window.","Record planting date, emergence, and any weather stress."],"nasa":{"dataset":"NASA POWER and GPM IMERG","purpose":"Historical weather and precipitation context for planning; local conditions still need confirmation."}},
  {"number":4,"title":"Harvest, Review, and Share","description":"Sarah reviews field outcomes and shares useful lessons with neighboring farmers.","duration":"10 min","icon":"Trophy","heading":"Turn this season into next season’s knowledge","sections":[{"title":"Harvest with field checks","text":"As crops mature, Sarah checks representative parts of each field for readiness and arranges labor and storage. Broad vegetation trends can guide where to inspect first, but the harvest decision comes from the crop itself."},{"title":"Compare the records","text":"She reviews planting dates, rainfall, irrigation, crop condition, and harvest notes. The results are specific to her fields and season; she avoids treating one outcome as a guarantee for another farm."},{"title":"Share practical lessons","text":"Sarah shares what worked, what did not, and what she would test next. Neighboring farmers can adapt the ideas to their own soils, crops, water access, and local knowledge."}],"checklist":["Inspect crop maturity and storage readiness in each field.","Compare this season’s notes with the original plan.","Write one lesson to keep and one practice to test next season."],"nasa":{"dataset":"MODIS","purpose":"Broad vegetation trend context to help prioritize field visits, not a field-level diagnosis."}}
 ]$json$::jsonb),
('Climate-Resilient Monsoon Farming',
 'Follow a smallholder household through an uncertain monsoon season as they prepare drainage, protect soil, diversify crop choices, and use weather information alongside local knowledge to manage risk.',
 'Intermediate', '4 lessons · about 50 minutes',
 $json$[
  {"number":1,"title":"Prepare Before the Monsoon","description":"A farming household maps water paths and protects vulnerable plots before heavy rain.","duration":"12 min","icon":"CloudRain","heading":"Make the farm ready for intense rain","sections":[{"title":"Map the risks","text":"Before the monsoon, the family walks the farm and marks low areas, blocked drains, erosion points, seed stores, and livestock shelter. They compare their observations with recent local weather experience."},{"title":"Protect soil and assets","text":"They clear safe drainage routes, keep soil covered where possible, and move seed and tools above likely flood levels. Any earthwork is planned so it does not send runoff onto a neighbor’s land."},{"title":"Set a communication plan","text":"Family members agree who will check forecasts, inspect fields, and contact local support if water rises. Weather products provide context, while local warnings and direct observations guide urgent decisions."}],"checklist":["Mark low areas, drainage routes, and erosion-prone spots.","Move seed and tools to a dry, raised place.","Agree on who checks local alerts and field conditions."],"nasa":{"dataset":"GPM IMERG","purpose":"Regional rainfall monitoring context; use local gauges and official warnings for immediate action."}},
  {"number":2,"title":"Protect Crops Through Heavy Rain","description":"The family reduces waterlogging and erosion while checking crops after storms.","duration":"12 min","icon":"Droplets","heading":"Respond to rain without damaging the field","sections":[{"title":"Inspect after the storm","text":"After heavy rain, the family checks standing water, damaged bunds, exposed roots, and soil movement. They prioritize safe access and avoid entering saturated fields where footsteps could compact the soil."},{"title":"Restore water flow carefully","text":"They clear blocked outlets and repair small breaks where it is safe. Runoff is slowed with suitable ground cover and barriers that fit the field, without creating a new hazard downstream."},{"title":"Track recovery","text":"The family notes which crops recover, which need replanting, and where drainage repeatedly fails. These observations become evidence for next season’s layout."}],"checklist":["Inspect waterlogging and erosion only when access is safe.","Repair a drainage blockage without redirecting harm to others.","Record crop recovery and locations that need follow-up."],"nasa":{"dataset":"GPM IMERG","purpose":"Rainfall context for reviewing storm timing; field inspection determines damage."}},
  {"number":3,"title":"Spread Risk Across Crops","description":"The family balances crop choices and planting times to avoid relying on one outcome.","duration":"13 min","icon":"Sprout","heading":"Avoid putting the whole season on one bet","sections":[{"title":"Choose with local constraints in mind","text":"The family compares crop duration, seed availability, soil suitability, labor, market access, and water needs. They seek local extension advice where available rather than following a generic crop recommendation."},{"title":"Stagger work where practical","text":"Where labor and water allow, they stagger planting dates or use more than one suitable crop. This can spread some timing risk, though it does not remove losses from severe weather."},{"title":"Keep a fair comparison","text":"They record the area, inputs, labor, and harvest for each plot. A small trial makes it easier to learn without putting the entire household’s food or income at risk."}],"checklist":["Compare crop options with local soil, seed, labor, and market conditions.","Keep any new practice to a manageable trial area.","Record costs, labor, and harvest separately for each plot."],"nasa":{"dataset":"NASA POWER","purpose":"Seasonal climate context to support discussion with local agricultural advisors."}},
  {"number":4,"title":"Recover and Prepare for Next Season","description":"The family reviews losses and successes and updates its monsoon plan.","duration":"13 min","icon":"Trophy","heading":"Use recovery as part of resilience","sections":[{"title":"Prioritize recovery","text":"After the main risk passes, the family checks seed stocks, soil cover, water access, and household needs. They choose recovery actions that fit available labor and resources."},{"title":"Review what happened","text":"They compare actual rain, field conditions, crop performance, and costs with their original plan. They separate weather damage from choices they can change next season."},{"title":"Update the shared plan","text":"The family updates drainage notes, seed choices, and emergency contacts, then shares lessons with neighbors. Resilience grows through repeated local learning, not through a single technology."}],"checklist":["List immediate recovery needs and available resources.","Compare actual conditions with the plan and note changes for next season.","Update the farm’s drainage, seed, and communication notes."],"nasa":{"dataset":"NASA POWER and GPM IMERG","purpose":"Review historical weather context alongside local records and field outcomes."}}
 ]$json$::jsonb),
('Precision Rice Farming: A Field-by-Field Journey',
 'Join an experienced rice grower as they compare field zones, track water and crop development, and test measured input decisions while keeping field observations at the center of the plan.',
 'Advanced', '4 lessons · about 60 minutes',
 $json$[
  {"number":1,"title":"Divide the Field into Management Zones","description":"The grower maps soil and crop variation to guide scouting and small, useful comparisons.","duration":"15 min","icon":"MapPin","heading":"Measure variation before changing inputs","sections":[{"title":"Start with field records","text":"The grower gathers field boundaries, past yields if available, planting dates, irrigation layout, and soil observations. Satellite imagery can highlight broad differences, but resolution, cloud cover, and timing limit what it can show."},{"title":"Scout representative zones","text":"They visit contrasting parts of the field and record crop stage, water depth, weeds, and visible stress. A map is a guide for where to look, not proof of the cause."},{"title":"Design a manageable comparison","text":"The grower marks a small comparison strip and keeps the rest of the field under the usual practice. This makes it possible to compare observations without changing the entire crop plan at once."}],"checklist":["Gather field boundaries and available crop records.","Scout at least three contrasting locations and note crop stage.","Mark a small trial area and document the usual practice for comparison."],"nasa":{"dataset":"MODIS and Landsat","purpose":"Broad crop-condition context where imagery is available; field scouting verifies local conditions."}},
  {"number":2,"title":"Manage Water with Field Checks","description":"The grower combines water-level observations and crop stage to plan irrigation decisions.","duration":"15 min","icon":"Droplets","heading":"Match water decisions to crop stage","sections":[{"title":"Check the field first","text":"The grower measures water depth at consistent points and checks soil and crop stage before irrigating. Regional soil-moisture estimates do not resolve water conditions in every paddy, so direct field checks remain essential."},{"title":"Plan and record irrigation","text":"They note when water enters and leaves each zone, then compare the schedule with crop needs and local guidance. Any water-saving method is used only when it fits the variety, soil, and local practice."},{"title":"Watch for unintended effects","text":"The grower checks for stress, weeds, and uneven growth after each change. If crop condition worsens, the plan is adjusted instead of following a fixed rule."}],"checklist":["Record water depth and crop stage at consistent points.","Compare the planned schedule with local rice guidance.","Recheck crop condition after any irrigation change."],"nasa":{"dataset":"SMAP","purpose":"Regional moisture context only; it does not measure water depth in an individual paddy."}},
  {"number":3,"title":"Use Inputs Based on Crop Need","description":"The grower reviews crop condition and local recommendations before adjusting nutrient inputs.","duration":"15 min","icon":"Sun","heading":"Avoid blanket application","sections":[{"title":"Review the evidence","text":"The grower checks soil-test results when available, crop stage, field history, and local extension recommendations. Leaf color or satellite imagery alone cannot determine a precise fertilizer rate."},{"title":"Apply carefully","text":"Inputs are measured, stored safely, and applied according to product labels and local guidance. The grower avoids application before heavy rain or where runoff could reach waterways."},{"title":"Compare the trial","text":"A small strip with a documented practice is compared with the usual field approach. The grower records the amount applied, labor, crop response, and any adverse effects."}],"checklist":["Review soil-test results and local nutrient recommendations.","Measure and record the input applied to each plot.","Compare trial and usual-practice areas without assuming the trial proves a universal result."],"nasa":{"dataset":"Landsat and MODIS","purpose":"Vegetation patterns may guide scouting; they cannot prescribe fertilizer rates."}},
  {"number":4,"title":"Review Yield and Improve the Next Cycle","description":"The grower compares field records and plans the next season using observed results.","duration":"15 min","icon":"Trophy","heading":"Close the loop with measured results","sections":[{"title":"Harvest by field condition","text":"The grower checks maturity and grain moisture using locally accepted methods, then plans labor and post-harvest handling. Satellite signals may help prioritize visits but do not replace crop inspection."},{"title":"Compare more than yield","text":"They review harvest, input costs, water use, labor, and crop quality for each zone. A yield difference alone may reflect soil, weather, pests, or measurement error."},{"title":"Choose the next test","text":"The grower keeps practices that fit the evidence and resources, and identifies one question for a new small trial. Records make each season more informative than the last."}],"checklist":["Record harvest and grain quality by field zone.","Compare yield, input costs, water use, and labor together.","Choose one manageable question to test next season."],"nasa":{"dataset":"MODIS, Landsat, and NASA POWER","purpose":"Seasonal context for review; local harvest records and field measurements remain primary."}}
 ]$json$::jsonb);

DO $migration$
DECLARE
  seed RECORD;
  chapter JSONB;
  story_uuid UUID;
BEGIN
  FOR seed IN SELECT * FROM harvestia_story_seed LOOP
    UPDATE public.stories
    SET description = seed.description,
        difficulty = seed.difficulty,
        estimated_time = seed.estimated_time,
        image_url = COALESCE(NULLIF(image_url, ''), '/Team logo.jpg'),
        is_published = true,
        updated_at = now()
    WHERE title = seed.title
    RETURNING id INTO story_uuid;

    IF story_uuid IS NULL THEN
      INSERT INTO public.stories (title, description, image_url, difficulty, estimated_time, chapters_count, is_published)
      VALUES (seed.title, seed.description, '/Team logo.jpg', seed.difficulty, seed.estimated_time, 0, true)
      RETURNING id INTO story_uuid;
    END IF;

    FOR chapter IN SELECT value FROM jsonb_array_elements(seed.chapters) LOOP
      UPDATE public.story_chapters
      SET title = chapter->>'title',
          description = chapter->>'description',
          duration = chapter->>'duration',
          status = CASE WHEN (chapter->>'number')::INTEGER = 1 THEN 'current' ELSE 'locked' END,
          content = jsonb_build_object(
            'heading', chapter->>'heading',
            'sections', chapter->'sections',
            'checklist', chapter->'checklist'
          ),
          icon_type = chapter->>'icon',
          nasa_data_integration = chapter->'nasa',
          updated_at = now()
      WHERE story_id = story_uuid
        AND chapter_number = (chapter->>'number')::INTEGER;

      IF NOT FOUND THEN
        INSERT INTO public.story_chapters
          (story_id, chapter_number, title, description, duration, status, content, icon_type, nasa_data_integration)
        VALUES (
          story_uuid,
          (chapter->>'number')::INTEGER,
          chapter->>'title',
          chapter->>'description',
          chapter->>'duration',
          CASE WHEN (chapter->>'number')::INTEGER = 1 THEN 'current' ELSE 'locked' END,
          jsonb_build_object(
            'heading', chapter->>'heading',
            'sections', chapter->'sections',
            'checklist', chapter->'checklist'
          ),
          chapter->>'icon',
          chapter->'nasa'
        );
      END IF;
    END LOOP;

    UPDATE public.stories
    SET chapters_count = (
      SELECT count(*)::INTEGER
      FROM public.story_chapters
      WHERE story_id = story_uuid
    )
    WHERE id = story_uuid;
  END LOOP;
END
$migration$;

DROP TRIGGER IF EXISTS update_story_chapter_count ON public.story_chapters;
CREATE OR REPLACE FUNCTION public.sync_story_chapter_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.stories
    SET chapters_count = (SELECT count(*)::INTEGER FROM public.story_chapters WHERE story_id = OLD.story_id)
    WHERE id = OLD.story_id;
    RETURN OLD;
  END IF;

  UPDATE public.stories
  SET chapters_count = (SELECT count(*)::INTEGER FROM public.story_chapters WHERE story_id = NEW.story_id)
  WHERE id = NEW.story_id;

  IF TG_OP = 'UPDATE' AND OLD.story_id IS DISTINCT FROM NEW.story_id THEN
    UPDATE public.stories
    SET chapters_count = (SELECT count(*)::INTEGER FROM public.story_chapters WHERE story_id = OLD.story_id)
    WHERE id = OLD.story_id;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER update_story_chapter_count
AFTER INSERT OR UPDATE OF story_id OR DELETE ON public.story_chapters
FOR EACH ROW EXECUTE FUNCTION public.sync_story_chapter_count();

DROP TABLE harvestia_story_seed;
