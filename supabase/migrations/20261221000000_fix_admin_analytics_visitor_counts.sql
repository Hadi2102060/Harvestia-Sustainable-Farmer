CREATE OR REPLACE FUNCTION public.get_admin_analytics()
RETURNS TABLE (
  total_users bigint,
  farmers bigint,
  students bigint,
  admins bigint,
  moderators bigint,
  courses bigint,
  quizzes bigint,
  quiz_attempts bigint,
  certificates bigint,
  forum_posts bigint,
  reminders bigint,
  visitors bigint,
  page_views bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin_or_moderator() THEN
    RAISE EXCEPTION 'Administrator or moderator access required'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT count(*) FROM public.profiles),
    (SELECT count(*) FROM public.profiles
      WHERE lower(coalesce(user_type, '')) = 'farmer'
        OR (coalesce(user_type, '') = '' AND lower(coalesce(farm_type, '')) NOT LIKE '%student%')),
    (SELECT count(*) FROM public.profiles
      WHERE lower(coalesce(user_type, '')) = 'student'
        OR lower(coalesce(farm_type, '')) LIKE '%student%'),
    (SELECT count(*) FROM public.profiles WHERE role = 'admin'),
    (SELECT count(*) FROM public.profiles WHERE role = 'moderator'),
    (SELECT count(*) FROM public.courses),
    (SELECT count(*) FROM public.quizzes),
    (SELECT count(*) FROM public.user_quiz_results),
    (SELECT count(*) FROM public.certificates),
    (SELECT count(*) FROM public.community_posts),
    (SELECT count(*) FROM public.crop_reminders),
    (SELECT count(DISTINCT visitor_id) FROM public.site_visits),
    (SELECT count(*) FROM public.site_visits);
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_analytics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_analytics() TO authenticated, service_role;
