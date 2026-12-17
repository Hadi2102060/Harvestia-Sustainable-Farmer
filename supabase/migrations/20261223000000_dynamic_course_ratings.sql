CREATE TABLE IF NOT EXISTS public.user_course_ratings (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);

ALTER TABLE public.user_course_ratings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_course_ratings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.user_course_ratings TO authenticated;

DROP POLICY IF EXISTS "Users can view their own course ratings" ON public.user_course_ratings;
CREATE POLICY "Users can view their own course ratings"
  ON public.user_course_ratings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.record_course_rating(p_course_id uuid, p_rating integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to rate courses'
      USING ERRCODE = '42501';
  END IF;

  IF p_course_id IS NULL OR p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
    RAISE EXCEPTION 'A course and a rating from 1 to 5 are required'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_course_ratings (user_id, course_id, rating)
  VALUES (current_user_id, p_course_id, p_rating)
  ON CONFLICT (user_id, course_id) DO UPDATE SET
    rating = EXCLUDED.rating,
    updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.get_public_course_rating_summary()
RETURNS TABLE(course_id uuid, rating_sum bigint, rating_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT
    user_course_ratings.course_id,
    SUM(user_course_ratings.rating)::bigint,
    COUNT(*)::bigint
  FROM public.user_course_ratings
  GROUP BY user_course_ratings.course_id;
$$;

REVOKE ALL ON FUNCTION public.record_course_rating(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_course_rating(uuid, integer) TO authenticated;
REVOKE ALL ON FUNCTION public.get_public_course_rating_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_course_rating_summary() TO anon, authenticated;
