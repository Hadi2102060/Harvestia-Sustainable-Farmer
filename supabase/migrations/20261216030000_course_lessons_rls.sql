ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.course_lessons FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.course_lessons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.course_lessons TO authenticated;

DROP POLICY IF EXISTS "Authenticated users can manage lessons" ON public.course_lessons;
DROP POLICY IF EXISTS "Admins can manage course lessons" ON public.course_lessons;
CREATE POLICY "Admins can manage course lessons"
  ON public.course_lessons
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT EXECUTE ON FUNCTION public.update_course_lesson_count() TO authenticated, service_role;
