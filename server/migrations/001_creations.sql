-- Run in the configured Neon project's SQL editor, or against DATABASE_URL.
-- Idempotent: does not delete or replace existing creations.
CREATE TABLE IF NOT EXISTS public.creations (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  prompt TEXT NOT NULL,
  content TEXT NOT NULL,
  type TEXT NOT NULL,
  publish BOOLEAN NOT NULL DEFAULT FALSE,
  likes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.creations ADD COLUMN IF NOT EXISTS publish BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.creations ADD COLUMN IF NOT EXISTS likes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
CREATE INDEX IF NOT EXISTS creations_user_created_idx ON public.creations(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS creations_published_created_idx ON public.creations(created_at DESC) WHERE publish = TRUE;
