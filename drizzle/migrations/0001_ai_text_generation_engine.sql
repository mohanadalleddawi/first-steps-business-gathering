ALTER TABLE public.generation_jobs
  ADD COLUMN IF NOT EXISTS model text,
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS params jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS result jsonb,
  ADD COLUMN IF NOT EXISTS error text,
  ADD COLUMN IF NOT EXISTS error_code text,
  ADD COLUMN IF NOT EXISTS input_tokens integer,
  ADD COLUMN IF NOT EXISTS output_tokens integer,
  ADD COLUMN IF NOT EXISTS estimated_cost numeric,
  ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS saved_at timestamptz;

CREATE INDEX IF NOT EXISTS generation_jobs_user_created_idx ON public.generation_jobs (user_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS generation_jobs_one_active_idx
  ON public.generation_jobs (user_id, project_id, kind)
  WHERE status IN ('pending', 'processing') AND NOT is_demo;

ALTER TABLE public.provider_settings ADD COLUMN IF NOT EXISTS verified_at timestamptz;

GRANT SELECT ON public.provider_secrets TO service_role;

CREATE OR REPLACE FUNCTION public.save_provider_key(p_provider text, p_key text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF p_provider IS NULL OR length(p_provider) < 1 OR length(p_provider) > 60 THEN RAISE EXCEPTION 'Invalid provider'; END IF;
  IF p_key IS NULL OR length(trim(p_key)) < 8 OR length(p_key) > 500 THEN RAISE EXCEPTION 'API key must be between 8 and 500 characters'; END IF;
  INSERT INTO public.provider_secrets (user_id, provider_key, secret) VALUES (uid, p_provider, trim(p_key))
  ON CONFLICT (user_id, provider_key) DO UPDATE SET secret = EXCLUDED.secret, updated_at = now();
  INSERT INTO public.provider_settings (user_id, provider_key, key_hint, key_saved_at) VALUES (uid, p_provider, right(trim(p_key), 4), now())
  ON CONFLICT (user_id, provider_key) DO UPDATE SET key_hint = EXCLUDED.key_hint, key_saved_at = now(), verified_at = NULL;
END; $function$;

CREATE OR REPLACE FUNCTION public.remove_provider_key(p_provider text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  DELETE FROM public.provider_secrets WHERE user_id = uid AND provider_key = p_provider;
  UPDATE public.provider_settings SET key_hint = NULL, key_saved_at = NULL, verified_at = NULL WHERE user_id = uid AND provider_key = p_provider;
END; $function$;