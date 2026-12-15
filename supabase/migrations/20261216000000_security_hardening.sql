-- Remove permissive policies left by earlier setup migrations.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user',
  ADD COLUMN IF NOT EXISTS user_type text NOT NULL DEFAULT 'farmer';

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT $1 = auth.uid() AND public.is_admin();
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
  existing_policy record;
BEGIN
  FOR existing_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.profiles', existing_policy.policyname);
  END LOOP;
END;
$$;
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());
CREATE POLICY "Admins can update user roles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
CREATE POLICY "Users can insert their own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND role = 'user');
CREATE POLICY "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND role = 'user')
  WITH CHECK (auth.uid() = user_id AND role = 'user');
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
    AND auth.uid() IS NOT NULL
    AND COALESCE(auth.role(), '') <> 'service_role'
    AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an administrator can change profile roles'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER prevent_profile_role_escalation
  BEFORE UPDATE OF role ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_escalation();

ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_chapters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can insert story chapters" ON public.story_chapters;
CREATE POLICY "Admins can insert story chapters"
  ON public.story_chapters
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update story chapters" ON public.story_chapters;
CREATE POLICY "Admins can update story chapters"
  ON public.story_chapters
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete story chapters" ON public.story_chapters;
CREATE POLICY "Admins can delete story chapters"
  ON public.story_chapters
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all stories" ON public.stories;
CREATE POLICY "Admins can view all stories"
  ON public.stories
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert stories" ON public.stories;
CREATE POLICY "Admins can insert stories"
  ON public.stories
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update stories" ON public.stories;
CREATE POLICY "Admins can update stories"
  ON public.stories
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete stories" ON public.stories;
CREATE POLICY "Admins can delete stories"
  ON public.stories
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

ALTER TABLE public.nasa_data_cache ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
  existing_policy record;
BEGIN
  FOR existing_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'nasa_data_cache'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.nasa_data_cache', existing_policy.policyname);
  END LOOP;
END;
$$;
CREATE POLICY "Public can read unexpired NASA cache"
  ON public.nasa_data_cache
  FOR SELECT
  TO anon, authenticated
  USING (expires_at > now());
REVOKE INSERT, UPDATE, DELETE ON public.nasa_data_cache FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.nasa_data_cache TO anon, authenticated;

CREATE TABLE IF NOT EXISTS public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  resource text NOT NULL,
  window_start timestamptz NOT NULL,
  count integer NOT NULL DEFAULT 1,
  UNIQUE (user_id, resource, window_start)
);
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
  existing_policy record;
BEGIN
  FOR existing_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'rate_limits'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.rate_limits', existing_policy.policyname);
  END LOOP;
END;
$$;
CREATE POLICY "Service role manages rate limits"
  ON public.rate_limits
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
REVOKE ALL ON public.rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rate_limits TO service_role;
DO $$
DECLARE
  sequence_name text;
BEGIN
  sequence_name := pg_get_serial_sequence('public.rate_limits', 'id');
  IF sequence_name IS NOT NULL THEN
    EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO service_role', sequence_name);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.upsert_rate(
  resource text,
  window_minutes int,
  p_user uuid
)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  w_start timestamptz;
  new_count int;
BEGIN
  IF p_user IS NULL
    OR resource IS NULL
    OR length(resource) = 0
    OR length(resource) > 64
    OR window_minutes IS NULL
    OR window_minutes < 1
    OR window_minutes > 60 THEN
    RAISE EXCEPTION 'Invalid rate limit parameters'
      USING ERRCODE = '22023';
  END IF;

  w_start := date_trunc('minute', now())
    - make_interval(mins => date_part('minute', now())::int % window_minutes);

  INSERT INTO public.rate_limits(user_id, resource, window_start, count)
  VALUES (p_user, resource, w_start, 1)
  ON CONFLICT ON CONSTRAINT rate_limits_user_id_resource_window_start_key
  DO UPDATE SET count = public.rate_limits.count + 1
  RETURNING count INTO new_count;

  RETURN new_count;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_rate(text, int, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_rate(text, int, uuid) TO service_role;

ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
  existing_policy record;
BEGIN
  FOR existing_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'quiz_questions'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.quiz_questions', existing_policy.policyname);
  END LOOP;
END;
$$;
CREATE POLICY "Admins manage quiz questions"
  ON public.quiz_questions
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
REVOKE ALL ON public.quiz_questions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_questions TO authenticated;
DO $$
BEGIN
  IF to_regclass('public.quiz_questions_secure') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON TABLE public.quiz_questions_secure FROM PUBLIC, anon, authenticated';
  END IF;
  IF to_regclass('public.quiz_questions_public') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON TABLE public.quiz_questions_public FROM PUBLIC, anon, authenticated';
  END IF;
END;
$$;

DROP FUNCTION IF EXISTS public.get_quiz_questions_secure(uuid);
DROP FUNCTION IF EXISTS public.get_quiz_questions_secure(text);
CREATE OR REPLACE FUNCTION public.get_quiz_questions_secure(quiz_id_param text)
RETURNS TABLE (
  id uuid,
  quiz_id text,
  question text,
  options jsonb,
  explanation text,
  nasa_data_reference jsonb
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT
    question_row.id,
    to_jsonb(question_row) ->> 'quiz_id',
    question_row.question,
    question_row.options,
    NULL::text,
    COALESCE(to_jsonb(question_row) -> 'nasa_data_reference', 'null'::jsonb)
  FROM public.quiz_questions AS question_row
  WHERE to_jsonb(question_row) ->> 'quiz_id' = quiz_id_param;
$$;
REVOKE ALL ON FUNCTION public.get_quiz_questions_secure(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_quiz_questions_secure(text) TO anon, authenticated;

DROP FUNCTION IF EXISTS public.submit_quiz_results(uuid, jsonb);
DROP FUNCTION IF EXISTS public.submit_quiz_results(text, jsonb);
CREATE OR REPLACE FUNCTION public.submit_quiz_results(
  quiz_id_param text,
  answers_param jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  total_questions integer;
  correct_answers integer;
  percentage numeric;
  result_quiz_id_type text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to submit a quiz'
      USING ERRCODE = '42501';
  END IF;
  IF quiz_id_param IS NULL
    OR length(btrim(quiz_id_param)) = 0
    OR length(quiz_id_param) > 128
    OR answers_param IS NULL
    OR jsonb_typeof(answers_param) <> 'object' THEN
    RAISE EXCEPTION 'Invalid quiz submission'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*) INTO total_questions
  FROM public.quiz_questions AS question_row
  WHERE to_jsonb(question_row) ->> 'quiz_id' = quiz_id_param;

  IF total_questions = 0 THEN
    RAISE EXCEPTION 'Quiz has no questions'
      USING ERRCODE = '22023';
  END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(answers_param)) > total_questions
    OR EXISTS (
      SELECT 1
      FROM jsonb_object_keys(answers_param) AS submitted(answer_key)
      WHERE jsonb_typeof(answers_param -> submitted.answer_key) IS DISTINCT FROM 'string'
        OR NOT EXISTS (
          SELECT 1
          FROM public.quiz_questions AS question_row
          WHERE to_jsonb(question_row) ->> 'quiz_id' = quiz_id_param
            AND question_row.id::text = submitted.answer_key
        )
    ) THEN
    RAISE EXCEPTION 'Submitted answers do not match this quiz'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*) FILTER (
    WHERE question_row.correct_answer = answers_param ->> question_row.id::text
  ) INTO correct_answers
  FROM public.quiz_questions AS question_row
  WHERE to_jsonb(question_row) ->> 'quiz_id' = quiz_id_param;

  percentage := round((correct_answers::numeric / total_questions::numeric) * 100, 2);

  SELECT udt_name INTO result_quiz_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'user_quiz_results'
    AND column_name = 'quiz_id';

  IF result_quiz_id_type = 'uuid' THEN
    EXECUTE '
      INSERT INTO public.user_quiz_results (
        user_id, quiz_id, score, total_questions, answers
      ) VALUES ($1, $2::uuid, $3, $4, $5)
    ' USING auth.uid(), quiz_id_param, correct_answers, total_questions, answers_param;
  ELSE
    INSERT INTO public.user_quiz_results (
      user_id,
      quiz_id,
      score,
      total_questions,
      answers
    )
    VALUES (
      auth.uid(),
      quiz_id_param,
      correct_answers,
      total_questions,
      answers_param
    );
  END IF;

  RETURN jsonb_build_object(
    'score', correct_answers,
    'total_questions', total_questions,
    'percentage', percentage,
    'passed', percentage >= 70
  );
END;
$$;
REVOKE ALL ON FUNCTION public.submit_quiz_results(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quiz_results(text, jsonb) TO authenticated;
DROP FUNCTION IF EXISTS public.validate_quiz_answer(uuid, text);

ALTER TABLE public.user_quiz_results ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
  existing_policy record;
BEGIN
  FOR existing_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_quiz_results'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.user_quiz_results', existing_policy.policyname);
  END LOOP;
END;
$$;
CREATE POLICY "Users can view their own quiz results"
  ON public.user_quiz_results
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
REVOKE ALL ON public.user_quiz_results FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.user_quiz_results TO authenticated;

CREATE OR REPLACE FUNCTION public.record_achievement(p_user uuid, p_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  achievement_id uuid;
  awarded_id uuid;
BEGIN
  IF p_user IS NULL
    OR (
      COALESCE(auth.role(), '') <> 'service_role'
      AND (auth.uid() IS NULL OR auth.uid() <> p_user)
    ) THEN
    RAISE EXCEPTION 'Cannot award an achievement to another user'
      USING ERRCODE = '42501';
  END IF;

  SELECT id INTO achievement_id
  FROM public.achievements
  WHERE code = p_code;

  IF achievement_id IS NULL THEN
    RAISE EXCEPTION 'Achievement code not found'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_achievements(user_id, achievement_id)
  VALUES (p_user, achievement_id)
  ON CONFLICT (user_id, achievement_id) DO NOTHING
  RETURNING id INTO awarded_id;

  RETURN awarded_id;
END;
$$;
REVOKE ALL ON FUNCTION public.record_achievement(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_achievement(uuid, text) TO authenticated, service_role;

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
  existing_policy record;
BEGIN
  FOR existing_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_achievements'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.user_achievements', existing_policy.policyname);
  END LOOP;
END;
$$;
CREATE POLICY "Users can view their own achievements"
  ON public.user_achievements
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
REVOKE ALL ON public.user_achievements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.user_achievements TO authenticated;

DO $$
DECLARE
  existing_policy record;
BEGIN
  IF to_regclass('public.user_certificates') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.user_certificates ENABLE ROW LEVEL SECURITY';
    FOR existing_policy IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'user_certificates'
    LOOP
      EXECUTE format('DROP POLICY %I ON public.user_certificates', existing_policy.policyname);
    END LOOP;
    EXECUTE 'CREATE POLICY "Users can view their own certificates" ON public.user_certificates FOR SELECT TO authenticated USING (auth.uid() = user_id)';
    EXECUTE 'CREATE POLICY "Admins can view all user certificates" ON public.user_certificates FOR SELECT TO authenticated USING (public.is_admin())';
    EXECUTE 'REVOKE ALL ON public.user_certificates FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT SELECT ON public.user_certificates TO authenticated';
    IF to_regprocedure('public.issue_certificate(uuid,uuid,text)') IS NOT NULL THEN
      EXECUTE 'REVOKE ALL ON FUNCTION public.issue_certificate(uuid,uuid,text) FROM PUBLIC, anon, authenticated';
      EXECUTE 'GRANT EXECUTE ON FUNCTION public.issue_certificate(uuid,uuid,text) TO service_role';
    END IF;
  ELSE
    EXECUTE 'ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY';
    FOR existing_policy IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'certificates'
    LOOP
      EXECUTE format('DROP POLICY %I ON public.certificates', existing_policy.policyname);
    END LOOP;
    EXECUTE 'CREATE POLICY "Users can view their own certificates" ON public.certificates FOR SELECT TO authenticated USING (auth.uid() = user_id)';
    EXECUTE 'CREATE POLICY "Admins can view all user certificates" ON public.certificates FOR SELECT TO authenticated USING (public.is_admin())';
    EXECUTE 'REVOKE ALL ON public.certificates FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT SELECT ON public.certificates TO authenticated';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_certificate(p_code text)
RETURNS TABLE (
  certificate_id uuid,
  certificate_name text,
  course_id uuid,
  issued_at timestamptz,
  verification_code text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
BEGIN
  IF p_code IS NULL OR length(p_code) NOT BETWEEN 1 AND 128 THEN
    RETURN;
  END IF;

  IF to_regclass('public.user_certificates') IS NOT NULL THEN
    RETURN QUERY EXECUTE '
      SELECT
        certificate_row.certificate_id,
        certificate_meta.title,
        certificate_meta.course_id,
        certificate_row.issued_at,
        certificate_row.verification_code
      FROM public.user_certificates AS certificate_row
      JOIN public.certificates AS certificate_meta
        ON certificate_meta.id = certificate_row.certificate_id
      WHERE certificate_row.verification_code = $1
      LIMIT 1
    ' USING p_code;
  ELSE
    RETURN QUERY EXECUTE '
      SELECT
        certificate_row.id,
        certificate_row.certificate_name,
        certificate_row.course_id,
        certificate_row.issued_date,
        certificate_row.certificate_number
      FROM public.certificates AS certificate_row
      WHERE certificate_row.certificate_number = $1
        AND certificate_row.is_verified IS TRUE
      LIMIT 1
    ' USING p_code;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.verify_certificate(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_certificate(text) TO anon, authenticated;

ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_replies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can update likes on posts" ON public.community_posts;
DROP POLICY IF EXISTS "Authors can update own posts" ON public.community_posts;
CREATE POLICY "Authors can update own posts"
  ON public.community_posts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update community posts" ON public.community_posts;
CREATE POLICY "Admins can update community posts"
  ON public.community_posts
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete community posts" ON public.community_posts;
CREATE POLICY "Admins can delete community posts"
  ON public.community_posts
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Authenticated users can create community posts" ON public.community_posts;
CREATE POLICY "Authenticated users can create community posts"
  ON public.community_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can create community replies" ON public.community_replies;
CREATE POLICY "Authenticated users can create community replies"
  ON public.community_replies
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

REVOKE UPDATE ON public.community_posts FROM PUBLIC, anon, authenticated;
GRANT UPDATE (title, content, tag) ON public.community_posts TO authenticated;

CREATE TABLE IF NOT EXISTS public.community_post_likes (
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

ALTER TABLE public.community_post_likes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own community likes" ON public.community_post_likes;
CREATE POLICY "Users can view own community likes"
  ON public.community_post_likes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
REVOKE ALL ON public.community_post_likes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.community_post_likes TO authenticated;

CREATE OR REPLACE FUNCTION public.like_community_post(p_post_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  updated_likes integer;
  inserted_like integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to like a post'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.community_post_likes(post_id, user_id)
  VALUES (p_post_id, auth.uid())
  ON CONFLICT (post_id, user_id) DO NOTHING
  RETURNING 1 INTO inserted_like;

  IF inserted_like = 1 THEN
    UPDATE public.community_posts
    SET likes = likes + 1
    WHERE id = p_post_id
    RETURNING likes INTO updated_likes;
  ELSE
    SELECT likes INTO updated_likes
    FROM public.community_posts
    WHERE id = p_post_id;
  END IF;

  IF updated_likes IS NULL THEN
    RAISE EXCEPTION 'Community post not found'
      USING ERRCODE = 'P0002';
  END IF;

  RETURN updated_likes;
END;
$$;

REVOKE ALL ON FUNCTION public.like_community_post(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.like_community_post(uuid) TO authenticated;
