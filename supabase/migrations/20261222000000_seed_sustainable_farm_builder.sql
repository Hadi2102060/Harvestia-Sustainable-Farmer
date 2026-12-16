INSERT INTO public.mini_games (id, title, description, difficulty, duration, game_type)
VALUES (
  '00000000-0000-4000-8000-000000000003',
  'Sustainable Farm Builder',
  'Build a sustainable farm using crops, rainwater, renewable energy, and compost.',
  'Easy',
  '15 min',
  'simulation'
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  difficulty = EXCLUDED.difficulty,
  duration = EXCLUDED.duration,
  game_type = EXCLUDED.game_type;

CREATE OR REPLACE FUNCTION public.record_game_score(p_game_id uuid, p_score integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to record game progress'
      USING ERRCODE = '42501';
  END IF;

  IF p_game_id IS NULL OR p_score IS NULL OR p_score < 0 THEN
    RAISE EXCEPTION 'A valid game and non-negative score are required'
      USING ERRCODE = '22023';
  END IF;

  IF p_game_id IN (
    '00000000-0000-4000-8000-000000000001'::uuid,
    '00000000-0000-4000-8000-000000000002'::uuid,
    '00000000-0000-4000-8000-000000000003'::uuid
  ) AND p_score > 600 THEN
    RAISE EXCEPTION 'This game score cannot exceed 600 points'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_game_scores (
    user_id,
    game_id,
    score,
    high_score,
    total_score,
    times_played,
    last_played
  )
  VALUES (
    current_user_id,
    p_game_id,
    p_score,
    p_score,
    p_score,
    1,
    now()
  )
  ON CONFLICT (user_id, game_id) DO UPDATE SET
    score = EXCLUDED.score,
    high_score = GREATEST(public.user_game_scores.high_score, EXCLUDED.high_score),
    total_score = public.user_game_scores.total_score + EXCLUDED.total_score,
    times_played = COALESCE(public.user_game_scores.times_played, 0) + 1,
    last_played = EXCLUDED.last_played;

  UPDATE public.profiles
  SET experience_points = COALESCE(experience_points, 0) + p_score,
      level = GREATEST(
        1,
        FLOOR((COALESCE(experience_points, 0) + p_score)::numeric / 200)::integer + 1
      )
  WHERE user_id = current_user_id;

  IF NOT FOUND THEN
    INSERT INTO public.profiles (user_id, experience_points, level)
    VALUES (
      current_user_id,
      p_score,
      GREATEST(1, FLOOR(p_score::numeric / 200)::integer + 1)
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.record_game_score(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_game_score(uuid, integer) TO authenticated;
