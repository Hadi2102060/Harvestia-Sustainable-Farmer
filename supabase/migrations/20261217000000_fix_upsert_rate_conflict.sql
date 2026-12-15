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
