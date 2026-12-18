-- Optional search performance indexes for Martyrs text search (pg_trgm)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_martyrs_en_name_trgm
  ON public.martyrs USING gin (en_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_martyrs_name_trgm
  ON public.martyrs USING gin (name gin_trgm_ops);
