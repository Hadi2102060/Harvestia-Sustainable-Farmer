CREATE TABLE IF NOT EXISTS public.user_game_ratings (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_key text NOT NULL CHECK (game_key IN (
    'farming-sim',
    'crop-rotation',
    'plant-game',
    'weather-pattern-quiz',
    'pest-detective',
    'custom-game',
    'solar-storm-survival',
    'smart-farming-sim-custom'
  )),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_key)
);

ALTER TABLE public.user_game_ratings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_game_ratings FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_game_rating(p_game_key text, p_rating integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to rate a game'
      USING ERRCODE = '42501';
  END IF;

  IF p_game_key IS NULL OR p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Choose a game and a rating from 1 to 5'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_game_ratings (user_id, game_key, rating)
  VALUES (current_user_id, p_game_key, p_rating)
  ON CONFLICT (user_id, game_key) DO UPDATE SET
    rating = EXCLUDED.rating,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.record_game_rating(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_game_rating(text, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_public_game_rating_summary()
RETURNS TABLE(game_key text, rating_sum bigint, rating_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
  SELECT
    game_key,
    SUM(rating)::bigint,
    COUNT(*)::bigint
  FROM public.user_game_ratings
  GROUP BY game_key;
$$;

REVOKE ALL ON FUNCTION public.get_public_game_rating_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_game_rating_summary() TO anon, authenticated;
