ALTER TABLE public.user_game_scores
  ADD COLUMN IF NOT EXISTS total_score integer NOT NULL DEFAULT 0;

UPDATE public.user_game_scores
SET total_score = GREATEST(COALESCE(score, 0), 0)
WHERE total_score = 0 AND COALESCE(score, 0) > 0;

INSERT INTO public.mini_games (id, title, description, difficulty, duration, game_type)
VALUES
  (
    '00000000-0000-4000-8000-000000000001',
    'Pest Detective',
    'Identify crop diseases and pests from field clues.',
    'Medium',
    '7 min',
    'educational'
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'Weather Pattern Quiz',
    'Read farm weather forecasts and choose informed responses.',
    'Medium',
    '3 min',
    'quiz'
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  difficulty = EXCLUDED.difficulty,
  duration = EXCLUDED.duration,
  game_type = EXCLUDED.game_type;

CREATE TABLE IF NOT EXISTS public.user_nasa_data_views (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_viewed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_nasa_data_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_nasa_data_views FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.user_nasa_data_views TO authenticated;

DROP POLICY IF EXISTS "Users can view their own NASA data activity" ON public.user_nasa_data_views;
CREATE POLICY "Users can view their own NASA data activity"
  ON public.user_nasa_data_views
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.record_nasa_data_view()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to record NASA data activity'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.user_nasa_data_views (user_id)
  VALUES (current_user_id)
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.record_nasa_data_view() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_nasa_data_view() TO authenticated;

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
    '00000000-0000-4000-8000-000000000002'::uuid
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

CREATE OR REPLACE FUNCTION public.get_public_game_stats()
RETURNS TABLE(total_players bigint, total_plays bigint, highest_score integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT
    COUNT(DISTINCT user_id)::bigint,
    COALESCE(SUM(times_played), 0)::bigint,
    COALESCE(MAX(high_score), 0)::integer
  FROM public.user_game_scores
  WHERE COALESCE(times_played, 0) > 0;
$$;

CREATE OR REPLACE FUNCTION public.get_public_game_leaderboard(p_limit integer DEFAULT 10)
RETURNS TABLE(rank_number bigint, player_label text, total_score bigint, games_played bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  WITH player_totals AS (
    SELECT
      user_id,
      SUM(total_score)::bigint AS total_score,
      SUM(COALESCE(times_played, 0))::bigint AS games_played
    FROM public.user_game_scores
    WHERE COALESCE(times_played, 0) > 0
    GROUP BY user_id
  ),
  ranked_players AS (
    SELECT
      (ROW_NUMBER() OVER (ORDER BY player_totals.total_score DESC, player_totals.games_played DESC, player_totals.user_id))::bigint AS rank_number,
      COALESCE(
        NULLIF(LEFT(BTRIM(profiles.display_name), 40), ''),
        'Farmer-' || UPPER(RIGHT(REPLACE(player_totals.user_id::text, '-', ''), 6))
      ) AS player_label,
      player_totals.total_score,
      player_totals.games_played
    FROM player_totals
    LEFT JOIN public.profiles ON profiles.user_id = player_totals.user_id
  )
  SELECT rank_number, player_label, total_score, games_played
  FROM ranked_players
  WHERE rank_number <= LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50)
  ORDER BY rank_number;
$$;

REVOKE ALL ON FUNCTION public.get_public_game_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_public_game_leaderboard(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_game_stats() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_game_leaderboard(integer) TO anon, authenticated;
