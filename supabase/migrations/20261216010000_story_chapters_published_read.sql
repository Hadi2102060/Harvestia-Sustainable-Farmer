DROP POLICY IF EXISTS "Anyone can view story chapters" ON public.story_chapters;
DROP POLICY IF EXISTS "Anyone can view chapters in published stories" ON public.story_chapters;
DROP POLICY IF EXISTS "Admins can view all story chapters" ON public.story_chapters;

CREATE POLICY "Anyone can view chapters in published stories"
  ON public.story_chapters
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.stories
      WHERE stories.id = story_chapters.story_id
        AND stories.is_published IS TRUE
    )
  );

CREATE POLICY "Admins can view all story chapters"
  ON public.story_chapters
  FOR SELECT
  TO authenticated
  USING (public.is_admin());
