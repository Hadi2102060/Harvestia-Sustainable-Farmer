-- Keep one cache record per NASA product and normalized location.
WITH ranked_cache AS (
  SELECT id, ROW_NUMBER() OVER (
    PARTITION BY data_type, location
    ORDER BY cached_at DESC NULLS LAST, expires_at DESC NULLS LAST, id DESC
  ) AS row_number
  FROM public.nasa_data_cache
  WHERE location IS NOT NULL
)
DELETE FROM public.nasa_data_cache AS cache
USING ranked_cache
WHERE cache.id = ranked_cache.id
  AND ranked_cache.row_number > 1;

CREATE UNIQUE INDEX IF NOT EXISTS nasa_data_cache_data_type_location_uidx
  ON public.nasa_data_cache (data_type, location)
  WHERE location IS NOT NULL;
