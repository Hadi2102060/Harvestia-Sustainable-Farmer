CREATE OR REPLACE FUNCTION public.get_admin_portal_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT role
  FROM public.profiles
  WHERE user_id = auth.uid()
    AND role IN ('admin', 'moderator')
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_moderator()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT public.get_admin_portal_role() IN ('admin', 'moderator');
$$;

REVOKE ALL ON FUNCTION public.get_admin_portal_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_portal_role() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.is_admin_or_moderator() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin_or_moderator() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_admin_analytics()
RETURNS TABLE (
  total_users bigint,
  farmers bigint,
  students bigint,
  admins bigint,
  moderators bigint,
  courses bigint,
  quizzes bigint,
  quiz_attempts bigint,
  certificates bigint,
  forum_posts bigint,
  reminders bigint,
  visitors bigint,
  page_views bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin_or_moderator() THEN
    RAISE EXCEPTION 'Administrator or moderator access required'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT count(*) FROM public.profiles),
    (SELECT count(*) FROM public.profiles
      WHERE lower(coalesce(user_type, '')) = 'farmer'
        OR (coalesce(user_type, '') = '' AND lower(coalesce(farm_type, '')) NOT LIKE '%student%')),
    (SELECT count(*) FROM public.profiles
      WHERE lower(coalesce(user_type, '')) = 'student'
        OR lower(coalesce(farm_type, '')) LIKE '%student%'),
    (SELECT count(*) FROM public.profiles WHERE role = 'admin'),
    (SELECT count(*) FROM public.profiles WHERE role = 'moderator'),
    (SELECT count(*) FROM public.courses),
    (SELECT count(*) FROM public.quizzes),
    (SELECT count(*) FROM public.quiz_attempts),
    (SELECT count(*) FROM public.certificates),
    (SELECT count(*) FROM public.community_posts),
    (SELECT count(*) FROM public.crop_reminders),
    (SELECT count(*) FROM public.site_visits),
    (SELECT count(*) FROM public.site_visits);
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_analytics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_analytics() TO authenticated, service_role;

DROP POLICY IF EXISTS "Management portal can manage courses" ON public.courses;
CREATE POLICY "Management portal can manage courses"
  ON public.courses
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Management portal can manage quizzes" ON public.quizzes;
CREATE POLICY "Management portal can manage quizzes"
  ON public.quizzes
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins manage quiz questions" ON public.quiz_questions;
CREATE POLICY "Management portal can manage quiz questions"
  ON public.quiz_questions
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can manage course lessons" ON public.course_lessons;
CREATE POLICY "Management portal can manage course lessons"
  ON public.course_lessons
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can insert story chapters" ON public.story_chapters;
CREATE POLICY "Management portal can insert story chapters"
  ON public.story_chapters
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can update story chapters" ON public.story_chapters;
CREATE POLICY "Management portal can update story chapters"
  ON public.story_chapters
  FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can delete story chapters" ON public.story_chapters;
CREATE POLICY "Management portal can delete story chapters"
  ON public.story_chapters
  FOR DELETE
  TO authenticated
  USING (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can view all stories" ON public.stories;
CREATE POLICY "Management portal can view all stories"
  ON public.stories
  FOR SELECT
  TO authenticated
  USING (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can insert stories" ON public.stories;
CREATE POLICY "Management portal can insert stories"
  ON public.stories
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can update stories" ON public.stories;
CREATE POLICY "Management portal can update stories"
  ON public.stories
  FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can delete stories" ON public.stories;
CREATE POLICY "Management portal can delete stories"
  ON public.stories
  FOR DELETE
  TO authenticated
  USING (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can update community posts" ON public.community_posts;
CREATE POLICY "Management portal can update community posts"
  ON public.community_posts
  FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can delete community posts" ON public.community_posts;
CREATE POLICY "Management portal can delete community posts"
  ON public.community_posts
  FOR DELETE
  TO authenticated
  USING (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins manage farming facts" ON public.farming_facts;
CREATE POLICY "Management portal can manage farming facts"
  ON public.farming_facts
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins manage crop calendar schedules" ON public.crop_calendar_schedules;
CREATE POLICY "Management portal can manage crop calendar schedules"
  ON public.crop_calendar_schedules
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can read all project documentation" ON public.project_documentation;
CREATE POLICY "Management portal can read all project documentation"
  ON public.project_documentation
  FOR SELECT
  TO authenticated
  USING (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can insert project documentation" ON public.project_documentation;
CREATE POLICY "Management portal can insert project documentation"
  ON public.project_documentation
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can update project documentation" ON public.project_documentation;
CREATE POLICY "Management portal can update project documentation"
  ON public.project_documentation
  FOR UPDATE
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can delete project documentation" ON public.project_documentation;
CREATE POLICY "Management portal can delete project documentation"
  ON public.project_documentation
  FOR DELETE
  TO authenticated
  USING (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can manage project documentation drafts" ON public.project_documentation_drafts;
CREATE POLICY "Management portal can manage project documentation drafts"
  ON public.project_documentation_drafts
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_moderator())
  WITH CHECK (public.is_admin_or_moderator());

DROP POLICY IF EXISTS "Admins can manage documentation team images" ON storage.objects;
CREATE POLICY "Management portal can manage documentation team images"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'docs-team-images' AND public.is_admin_or_moderator())
  WITH CHECK (bucket_id = 'docs-team-images' AND public.is_admin_or_moderator());
