ALTER TABLE public.community_posts
  ADD COLUMN IF NOT EXISTS image_url text;

ALTER TABLE public.crop_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_course_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_game_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_story_progress ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.crop_reminders,
  public.user_course_progress,
  public.user_game_scores,
  public.user_story_progress
FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.crop_reminders,
  public.user_course_progress,
  public.user_game_scores,
  public.user_story_progress
TO authenticated;

DROP POLICY IF EXISTS "Users can view their own course progress" ON public.user_course_progress;
CREATE POLICY "Users can view their own course progress"
  ON public.user_course_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own course progress" ON public.user_course_progress;
CREATE POLICY "Users can update their own course progress"
  ON public.user_course_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own course progress" ON public.user_course_progress;
CREATE POLICY "Users can insert their own course progress"
  ON public.user_course_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own game scores" ON public.user_game_scores;
CREATE POLICY "Users can view their own game scores"
  ON public.user_game_scores
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own game scores" ON public.user_game_scores;
CREATE POLICY "Users can update their own game scores"
  ON public.user_game_scores
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own game scores" ON public.user_game_scores;
CREATE POLICY "Users can insert their own game scores"
  ON public.user_game_scores
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own story progress" ON public.user_story_progress;
CREATE POLICY "Users can view their own story progress"
  ON public.user_story_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own story progress" ON public.user_story_progress;
CREATE POLICY "Users can update their own story progress"
  ON public.user_story_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own story progress" ON public.user_story_progress;
CREATE POLICY "Users can insert their own story progress"
  ON public.user_story_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_course_lesson_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  old_course_id uuid;
  new_course_id uuid;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    old_course_id := OLD.course_id;
  END IF;
  IF TG_OP <> 'DELETE' THEN
    new_course_id := NEW.course_id;
  END IF;

  IF old_course_id IS NOT NULL THEN
    UPDATE public.courses AS course
    SET lessons_count = (
      SELECT COUNT(*)::integer
      FROM public.course_lessons AS lesson
      WHERE lesson.course_id = old_course_id
        AND lesson.is_published IS TRUE
    )
    WHERE course.id = old_course_id;
  END IF;

  IF new_course_id IS NOT NULL AND new_course_id IS DISTINCT FROM old_course_id THEN
    UPDATE public.courses AS course
    SET lessons_count = (
      SELECT COUNT(*)::integer
      FROM public.course_lessons AS lesson
      WHERE lesson.course_id = new_course_id
        AND lesson.is_published IS TRUE
    )
    WHERE course.id = new_course_id;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trigger_update_course_lesson_count ON public.course_lessons;
CREATE TRIGGER trigger_update_course_lesson_count
  AFTER INSERT OR UPDATE OR DELETE ON public.course_lessons
  FOR EACH ROW
  EXECUTE FUNCTION public.update_course_lesson_count();

REVOKE ALL ON FUNCTION public.update_course_lesson_count() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_course_lesson_count() TO service_role;

REVOKE ALL ON FUNCTION public.refresh_quiz_questions_count(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_quiz_questions_count(text) TO service_role;
