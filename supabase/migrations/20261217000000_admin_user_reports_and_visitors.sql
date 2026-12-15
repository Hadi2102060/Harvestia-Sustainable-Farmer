-- Let administrators read user activity records while keeping them private from other users.
DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'user_course_progress',
    'user_story_progress',
    'user_game_scores',
    'quiz_attempts',
    'certificates'
  ] LOOP
    IF to_regclass(format('public.%I', table_name)) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS "Admins can view all %I" ON public.%I', table_name, table_name);
      EXECUTE format('CREATE POLICY "Admins can view all %I" ON public.%I FOR SELECT TO authenticated USING (public.is_admin())', table_name, table_name);
    END IF;
  END LOOP;
END $$;

CREATE TABLE IF NOT EXISTS public.site_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id text NOT NULL,
  path text NOT NULL,
  visited_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_visits FROM PUBLIC, anon, authenticated;
GRANT INSERT ON public.site_visits TO anon, authenticated;
GRANT SELECT ON public.site_visits TO authenticated;
DROP POLICY IF EXISTS "Visitors can record site visits" ON public.site_visits;
CREATE POLICY "Visitors can record site visits" ON public.site_visits FOR INSERT TO anon, authenticated
  WITH CHECK (length(visitor_id) BETWEEN 16 AND 80 AND length(path) BETWEEN 1 AND 300);
DROP POLICY IF EXISTS "Admins can read site visits" ON public.site_visits;
CREATE POLICY "Admins can read site visits" ON public.site_visits FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE INDEX IF NOT EXISTS site_visits_visited_at_idx ON public.site_visits (visited_at DESC);
CREATE INDEX IF NOT EXISTS site_visits_visitor_id_idx ON public.site_visits (visitor_id, visited_at DESC);
