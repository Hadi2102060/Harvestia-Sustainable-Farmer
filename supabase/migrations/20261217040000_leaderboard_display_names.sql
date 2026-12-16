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

REVOKE ALL ON FUNCTION public.get_public_game_leaderboard(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_game_leaderboard(integer) TO anon, authenticated;
