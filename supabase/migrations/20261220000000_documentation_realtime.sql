-- Enable Postgres Changes for the public documentation row so published edits
-- are reflected in open /docs pages without a reload.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
    AND NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'project_documentation'
    ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.project_documentation;
  END IF;
END;
$$;
