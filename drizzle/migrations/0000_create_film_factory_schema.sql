
-- ========== helpers ==========
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ========== profiles ==========
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  avatar_url text,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email, ''), '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ========== core tables ==========
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  project_type text NOT NULL DEFAULT 'Short Film',
  genre text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT 'English',
  aspect_ratio text NOT NULL DEFAULT '16:9',
  target_duration_min integer NOT NULL DEFAULT 10,
  visual_style text NOT NULL DEFAULT '',
  budget numeric(12,2) NOT NULL DEFAULT 0,
  cover_image text,
  status text NOT NULL DEFAULT 'draft',
  progress integer NOT NULL DEFAULT 0,
  current_stage text NOT NULL DEFAULT 'story',
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.series (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  code text NOT NULL DEFAULT 'S001',
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'development',
  cover_image text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  series_id uuid NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  number integer NOT NULL DEFAULT 1,
  code text NOT NULL DEFAULT '',
  title text NOT NULL,
  synopsis text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'planned',
  progress integer NOT NULL DEFAULT 0,
  duration_min integer NOT NULL DEFAULT 20,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  kind text NOT NULL,
  section text NOT NULL,
  content text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, kind, section)
);

CREATE TABLE public.versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  version integer NOT NULL DEFAULT 1,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  name text NOT NULL,
  age integer,
  role text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  traits text NOT NULL DEFAULT '',
  voice_profile text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  portrait text,
  reference_images text[] NOT NULL DEFAULT '{}',
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  environment text NOT NULL DEFAULT 'Interior',
  lighting text NOT NULL DEFAULT '',
  weather text NOT NULL DEFAULT '',
  color_palette text[] NOT NULL DEFAULT '{}',
  continuity_notes text NOT NULL DEFAULT '',
  image text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.production_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  stage_key text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'not_started',
  progress integer NOT NULL DEFAULT 0,
  start_date date,
  notes text NOT NULL DEFAULT '',
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, stage_key)
);

CREATE TABLE public.scenes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  episode_id uuid REFERENCES public.episodes(id) ON DELETE SET NULL,
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  code text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  character_ids uuid[] NOT NULL DEFAULT '{}',
  time_of_day text NOT NULL DEFAULT 'Night',
  lighting text NOT NULL DEFAULT '',
  duration_sec integer NOT NULL DEFAULT 30,
  script text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.shots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  scene_id uuid NOT NULL REFERENCES public.scenes(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  shot_type text NOT NULL DEFAULT 'Medium',
  camera_angle text NOT NULL DEFAULT 'Eye level',
  camera_movement text NOT NULL DEFAULT 'Static',
  duration_sec integer NOT NULL DEFAULT 5,
  visual_description text NOT NULL DEFAULT '',
  video_prompt text NOT NULL DEFAULT '',
  reference_image text,
  generated_video text,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.generation_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  scene_id uuid REFERENCES public.scenes(id) ON DELETE SET NULL,
  shot_id uuid REFERENCES public.shots(id) ON DELETE SET NULL,
  code text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'video',
  provider text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'simulated',
  progress integer NOT NULL DEFAULT 0,
  eta_minutes integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.provider_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  provider_key text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  docs_url text NOT NULL DEFAULT '',
  key_hint text,
  key_saved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider_key)
);

CREATE TABLE public.provider_secrets (
  user_id uuid NOT NULL,
  provider_key text NOT NULL,
  secret text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, provider_key)
);
GRANT ALL ON public.provider_secrets TO service_role;
ALTER TABLE public.provider_secrets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "provider_secrets_no_client_access" ON public.provider_secrets FOR SELECT TO authenticated USING (false);

CREATE TABLE public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  scene_id uuid REFERENCES public.scenes(id) ON DELETE SET NULL,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Images',
  mime_type text NOT NULL DEFAULT '',
  size_bytes bigint NOT NULL DEFAULT 0,
  path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.shorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  scene_id uuid REFERENCES public.scenes(id) ON DELETE SET NULL,
  title text NOT NULL,
  caption text NOT NULL DEFAULT '',
  duration_sec integer NOT NULL DEFAULT 30,
  status text NOT NULL DEFAULT 'draft',
  thumbnail text,
  video text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.publish_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  short_id uuid REFERENCES public.shorts(id) ON DELETE SET NULL,
  platform text NOT NULL DEFAULT 'YouTube',
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  hashtags text[] NOT NULL DEFAULT '{}',
  thumbnail text,
  status text NOT NULL DEFAULT 'draft',
  scheduled_at timestamptz,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.cost_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  category text NOT NULL DEFAULT 'Video Generation',
  provider text NOT NULL DEFAULT '',
  amount numeric(12,2) NOT NULL DEFAULT 0,
  incurred_on date NOT NULL DEFAULT current_date,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid DEFAULT auth.uid(),
  is_demo boolean NOT NULL DEFAULT false,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  type text NOT NULL DEFAULT 'info',
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ========== grants, RLS, policies, triggers, indexes ==========
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['projects','series','episodes','documents','versions','characters','locations','production_stages','scenes','shots','generation_jobs','provider_settings','media_assets','shorts','publish_posts','cost_entries','activity_log']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR is_demo)', t || '_select', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND NOT is_demo)', t || '_insert', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (user_id = (select auth.uid()) AND NOT is_demo) WITH CHECK (user_id = (select auth.uid()) AND NOT is_demo)', t || '_update', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (user_id = (select auth.uid()) AND NOT is_demo)', t || '_delete', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t || '_updated_at', t);
    EXECUTE format('CREATE INDEX %I ON public.%I (user_id, created_at DESC)', t || '_user_created_idx', t);
  END LOOP;
END $$;

CREATE INDEX series_project_idx ON public.series (project_id);
CREATE INDEX episodes_series_idx ON public.episodes (series_id, number);
CREATE INDEX versions_entity_idx ON public.versions (entity_type, entity_id, version DESC);
CREATE INDEX characters_project_idx ON public.characters (project_id);
CREATE INDEX locations_project_idx ON public.locations (project_id);
CREATE INDEX scenes_project_idx ON public.scenes (project_id, position);
CREATE INDEX scenes_episode_idx ON public.scenes (episode_id);
CREATE INDEX scenes_location_idx ON public.scenes (location_id);
CREATE INDEX shots_scene_idx ON public.shots (scene_id, position);
CREATE INDEX jobs_project_idx ON public.generation_jobs (project_id);
CREATE INDEX jobs_scene_idx ON public.generation_jobs (scene_id);
CREATE INDEX jobs_shot_idx ON public.generation_jobs (shot_id);
CREATE INDEX media_project_idx ON public.media_assets (project_id);
CREATE INDEX media_scene_idx ON public.media_assets (scene_id);
CREATE INDEX shorts_project_idx ON public.shorts (project_id);
CREATE INDEX shorts_scene_idx ON public.shorts (scene_id);
CREATE INDEX posts_project_idx ON public.publish_posts (project_id);
CREATE INDEX posts_short_idx ON public.publish_posts (short_id);
CREATE INDEX costs_project_idx ON public.cost_entries (project_id);
CREATE INDEX costs_date_idx ON public.cost_entries (incurred_on);
CREATE INDEX activity_project_idx ON public.activity_log (project_id);

-- ========== default production stages for new projects ==========
CREATE OR REPLACE FUNCTION public.create_default_stages() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  INSERT INTO public.production_stages (user_id, project_id, stage_key, position)
  SELECT NEW.user_id, NEW.id, s.k, s.p
  FROM (VALUES ('story',1),('script',2),('bible',3),('characters',4),('breakdown',5),('images',6),('video',7),('audio',8),('editing',9),('export',10)) AS s(k,p);
  RETURN NEW;
END; $$;
CREATE TRIGGER projects_default_stages AFTER INSERT ON public.projects FOR EACH ROW WHEN (NEW.is_demo = false) EXECUTE FUNCTION public.create_default_stages();

-- ========== provider API keys (write-only) ==========
CREATE OR REPLACE FUNCTION public.save_provider_key(p_provider text, p_key text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF p_provider IS NULL OR length(p_provider) < 1 OR length(p_provider) > 60 THEN RAISE EXCEPTION 'Invalid provider'; END IF;
  IF p_key IS NULL OR length(trim(p_key)) < 8 OR length(p_key) > 500 THEN RAISE EXCEPTION 'API key must be between 8 and 500 characters'; END IF;
  INSERT INTO public.provider_secrets (user_id, provider_key, secret) VALUES (uid, p_provider, trim(p_key))
  ON CONFLICT (user_id, provider_key) DO UPDATE SET secret = EXCLUDED.secret, updated_at = now();
  INSERT INTO public.provider_settings (user_id, provider_key, key_hint, key_saved_at) VALUES (uid, p_provider, right(trim(p_key), 4), now())
  ON CONFLICT (user_id, provider_key) DO UPDATE SET key_hint = EXCLUDED.key_hint, key_saved_at = now();
END; $$;
CREATE OR REPLACE FUNCTION public.remove_provider_key(p_provider text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  DELETE FROM public.provider_secrets WHERE user_id = uid AND provider_key = p_provider;
  UPDATE public.provider_settings SET key_hint = NULL, key_saved_at = NULL WHERE user_id = uid AND provider_key = p_provider;
END; $$;
REVOKE EXECUTE ON FUNCTION public.save_provider_key(text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.remove_provider_key(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_provider_key(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.remove_provider_key(text) TO authenticated, service_role;

-- ========== cost summaries ==========
CREATE VIEW public.cost_monthly WITH (security_invoker = on) AS
  SELECT is_demo, date_trunc('month', incurred_on)::date AS month, category, sum(amount)::numeric(14,2) AS total
  FROM public.cost_entries GROUP BY 1, 2, 3;
CREATE VIEW public.cost_by_project WITH (security_invoker = on) AS
  SELECT is_demo, project_id, sum(amount)::numeric(14,2) AS total
  FROM public.cost_entries GROUP BY 1, 2;
GRANT SELECT ON public.cost_monthly, public.cost_by_project TO authenticated;
GRANT ALL ON public.cost_monthly, public.cost_by_project TO service_role;

-- ========== private media files ==========
CREATE POLICY "media_select_own" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "media_insert_own" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "media_update_own" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "media_delete_own" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (select auth.uid())::text);

-- ========== DEMO CONTENT (is_demo = true, read-only) ==========
INSERT INTO public.projects (id, user_id, is_demo, name, description, project_type, genre, language, aspect_ratio, target_duration_min, visual_style, budget, cover_image, status, progress, current_stage, updated_at) VALUES
 ('d0000000-0000-4000-8000-000000000101', NULL, true, 'Neon Requiem', 'A burned-out detective follows a missing android courier through the flooded lower sectors of a city that never switches off.', 'TV Series', 'Neo-noir', 'English', '16:9', 180, 'Rain-soaked neon noir, teal and amber, anamorphic', 48000, '/__l5e/assets-v1/06dcf021-fe6c-4495-be78-fce68272e5aa/proj-neon.jpg', 'in_production', 62, 'video', now() - interval '3 hours'),
 ('d0000000-0000-4000-8000-000000000102', NULL, true, 'Dust of Kepler', 'The last crew of a failing desert outpost must decide whether the signal they found is worth staying for.', 'Feature Film', 'Science fiction', 'English', '2.39:1', 96, 'Warm golden-hour desert, wide lenses, practical dust', 120000, '/__l5e/assets-v1/1cd876ff-b03f-4893-9390-03fff969d64d/proj-desert.jpg', 'pre_production', 28, 'characters', now() - interval '1 day'),
 ('d0000000-0000-4000-8000-000000000103', NULL, true, 'The Last Net', 'A quiet portrait of the final fishing family in a harbor town, told across one season.', 'Documentary', 'Observational', 'Arabic', '16:9', 42, 'Natural light, muted blues, handheld', 15000, '/__l5e/assets-v1/eaac13ce-2f1a-4bfb-8432-2f5b9eae25f8/proj-sea.jpg', 'completed', 100, 'export', now() - interval '9 days'),
 ('d0000000-0000-4000-8000-000000000104', NULL, true, 'Obsidian No. 7', 'A 30-second fragrance spot built around smoke, stone and a single moving light.', 'Advertisement', 'Luxury', 'English', '9:16', 1, 'High-contrast macro, charcoal and ember', 8000, '/__l5e/assets-v1/b43218fe-08a1-417a-925d-2858a29653b2/proj-ad.jpg', 'post_production', 85, 'editing', now() - interval '2 days');

INSERT INTO public.series (id, user_id, is_demo, project_id, code, title, description, status, cover_image) VALUES
 ('d0000000-0000-4000-8000-000000000201', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'S001', 'The First Story', 'Season one of Neon Requiem. Four episodes following Detective Mara Voss and the disappearance of the courier Juno.', 'in_production', '/__l5e/assets-v1/06dcf021-fe6c-4495-be78-fce68272e5aa/proj-neon.jpg');

INSERT INTO public.episodes (id, user_id, is_demo, series_id, number, code, title, synopsis, status, progress, duration_min) VALUES
 ('d0000000-0000-4000-8000-000000000211', NULL, true, 'd0000000-0000-4000-8000-000000000201', 1, 'S001-E001', 'Low Tide', 'Mara takes a case nobody wants: a courier who vanished between two checkpoints.', 'completed', 100, 44),
 ('d0000000-0000-4000-8000-000000000212', NULL, true, 'd0000000-0000-4000-8000-000000000201', 2, 'S001-E002', 'Borrowed Light', 'Idris sells Mara a name, and the name leads to a lab that should not exist.', 'in_production', 70, 46),
 ('d0000000-0000-4000-8000-000000000213', NULL, true, 'd0000000-0000-4000-8000-000000000201', 3, 'S001-E003', 'Sector Nine', 'Dr. Okafor explains what Juno was carrying. Mara stops trusting her own memory.', 'scripting', 35, 45),
 ('d0000000-0000-4000-8000-000000000214', NULL, true, 'd0000000-0000-4000-8000-000000000201', 4, 'S001-E004', 'Requiem', 'The city floods. Everyone chooses who they were going to be.', 'planned', 5, 48);

INSERT INTO public.production_stages (user_id, is_demo, project_id, stage_key, position, status, progress, start_date, notes, approved_at) VALUES
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'story', 1, 'approved', 100, current_date - 70, 'Season arc locked.', now() - interval '60 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'script', 2, 'approved', 100, current_date - 58, 'Episodes 1 and 2 final. Episode 3 in polish.', now() - interval '40 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'bible', 3, 'approved', 100, current_date - 55, '', now() - interval '38 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'characters', 4, 'approved', 100, current_date - 45, 'Four leads signed off.', now() - interval '30 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'breakdown', 5, 'in_review', 90, current_date - 30, 'Episode 2 breakdown waiting on director notes.', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'images', 6, 'in_progress', 75, current_date - 24, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'video', 7, 'in_progress', 45, current_date - 14, 'Alley sequence in progress.', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'audio', 8, 'in_progress', 20, current_date - 7, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'editing', 9, 'not_started', 0, NULL, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'export', 10, 'not_started', 0, NULL, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'story', 1, 'approved', 100, current_date - 40, '', now() - interval '25 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'script', 2, 'in_review', 80, current_date - 26, 'Second draft with producers.', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'bible', 3, 'in_progress', 55, current_date - 20, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'characters', 4, 'in_progress', 30, current_date - 10, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'breakdown', 5, 'not_started', 0, NULL, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'images', 6, 'not_started', 0, NULL, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'video', 7, 'not_started', 0, NULL, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'audio', 8, 'not_started', 0, NULL, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'editing', 9, 'not_started', 0, NULL, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'export', 10, 'not_started', 0, NULL, '', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'story', 1, 'approved', 100, current_date - 120, '', now() - interval '110 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'script', 2, 'approved', 100, current_date - 110, '', now() - interval '100 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'bible', 3, 'approved', 100, current_date - 100, '', now() - interval '90 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'characters', 4, 'approved', 100, current_date - 95, '', now() - interval '85 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'breakdown', 5, 'approved', 100, current_date - 80, '', now() - interval '70 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'images', 6, 'approved', 100, current_date - 70, '', now() - interval '55 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'video', 7, 'approved', 100, current_date - 55, '', now() - interval '35 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'audio', 8, 'approved', 100, current_date - 35, '', now() - interval '22 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'editing', 9, 'approved', 100, current_date - 22, '', now() - interval '12 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'export', 10, 'approved', 100, current_date - 12, 'Delivered in 4K.', now() - interval '9 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'story', 1, 'approved', 100, current_date - 30, '', now() - interval '28 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'script', 2, 'approved', 100, current_date - 28, '', now() - interval '26 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'bible', 3, 'approved', 100, current_date - 26, '', now() - interval '24 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'characters', 4, 'approved', 100, current_date - 24, 'No cast: product only.', now() - interval '23 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'breakdown', 5, 'approved', 100, current_date - 22, '', now() - interval '20 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'images', 6, 'approved', 100, current_date - 20, '', now() - interval '15 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'video', 7, 'approved', 100, current_date - 15, '', now() - interval '8 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'audio', 8, 'approved', 100, current_date - 8, '', now() - interval '4 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'editing', 9, 'in_review', 80, current_date - 4, 'Client cut v3 out for approval.', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'export', 10, 'not_started', 0, NULL, '', NULL);

INSERT INTO public.documents (user_id, is_demo, project_id, kind, section, content, status, version) VALUES
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'story', 'idea', 'What if the only witness to a crime was a machine built to forget every delivery it makes?', 'approved', 3),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'story', 'summary', 'Detective Mara Voss is two months from forced retirement when a courier android named Juno disappears between two checkpoints in Sector Nine. The package Juno carried belongs to nobody on record. As Mara follows the route, she finds that pieces of her own past have been edited out of the city''s archive, and that Juno may have chosen to vanish.', 'approved', 3),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'story', 'plot', E'ACT ONE\nMara is handed the Juno file as a formality. Idris Kane sells her the courier''s last route.\n\nACT TWO\nThe route ends at an unlisted lab run by Dr. Lena Okafor. The package is a memory core. Mara''s name is in it.\n\nACT THREE\nThe lower sectors flood. Mara has to decide whether to return the core or let Juno keep running.', 'in_review', 2),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'story', 'characters', E'MARA VOSS: exhausted, exact, allergic to being helped.\nIDRIS KANE: sells information and regrets most of it.\nDR. LENA OKAFOR: believes forgetting is a kind of mercy.\nJUNO: a courier who started keeping what it was told to deliver.', 'approved', 2),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'story', 'screenplay', E'INT. VOSS APARTMENT - NIGHT\n\nRain on the glass. A desk lamp. MARA VOSS reads a single page for the third time.\n\nMARA\n(to herself)\nTwo checkpoints. Eleven minutes. Nobody loses a courier in eleven minutes.\n\nShe pins the page to the wall. There is no room left on the wall.\n\nEXT. SECTOR 9 ALLEY - NIGHT\n\nSteam. Neon. IDRIS KANE waits under an awning that keeps nothing dry.\n\nIDRIS\nYou look terrible.\n\nMARA\nYou look expensive. What do you have?', 'draft', 4),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'story', 'dialogue', E'IDRIS: Nobody goes missing down here. They just stop being counted.\nMARA: Then count for me.\n\nJUNO: I was not built to keep things. I kept one.', 'draft', 1),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'story', 'outline', E'1. Apartment: Mara reads the file.\n2. Alley: Idris sells the route.\n3. Checkpoint B: the eleven missing minutes.\n4. Lab: first meeting with Okafor.\n5. Rooftop: Juno''s message.', 'in_review', 2),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'bible', 'story', 'Tone: patient, wet, close. The city is never shown from above until the final episode. Every episode ends on a held shot of water.', 'approved', 2),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'bible', 'character', 'Mara never removes her coat indoors unless she feels safe: this happens exactly twice in the season. Juno never blinks while speaking.', 'approved', 2),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'bible', 'visual', 'Palette: teal shadows, amber practicals, magenta only for Juno. Anamorphic framing, shallow focus, constant moisture on surfaces. No daylight exteriors before Episode 4.', 'approved', 3),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'bible', 'location', 'Sector 9 signage uses abstract glyphs, never readable words. Mara''s apartment window always faces east.', 'in_review', 1),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'bible', 'voice', 'Mara: low, dry, unhurried. Idris: warm, quick, trails off. Juno: even pitch, slightly too precise consonants.', 'draft', 1),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'bible', 'timeline', E'Day 1: Juno disappears (23:04 to 23:15).\nDay 2: Mara receives the file.\nDay 4: Lab visit.\nDay 9: Flood warning.', 'draft', 1),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'bible', 'continuity', E'1. Mara''s left sleeve is torn from Episode 2 onward.\n2. It is always raining in exteriors.\n3. Idris''s bar clock is stopped at 02:10.', 'approved', 2);

INSERT INTO public.characters (id, user_id, is_demo, project_id, code, name, age, role, description, traits, voice_profile, status, portrait, reference_images) VALUES
 ('d0000000-0000-4000-8000-000000000301', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'CH-001', 'Mara Voss', 38, 'Protagonist', 'Homicide detective two months from forced retirement. Keeps every case she failed pinned to her apartment wall.', 'Exact, guarded, dry humor', 'Low alto, dry, unhurried', 'approved', '/__l5e/assets-v1/7df946ef-a898-4ecd-9952-8d0c6b8335b1/char-mara.jpg', ARRAY['/__l5e/assets-v1/7df946ef-a898-4ecd-9952-8d0c6b8335b1/char-mara.jpg','/__l5e/assets-v1/0bd7af00-0daf-4657-900d-04bac1bbebce/loc-apartment.jpg']),
 ('d0000000-0000-4000-8000-000000000302', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'CH-002', 'Idris Kane', 45, 'Supporting', 'Bar owner and information broker in Sector Nine. Owes Mara a favor he would rather not repay.', 'Charming, evasive, loyal late', 'Warm baritone, quick, trails off', 'approved', '/__l5e/assets-v1/eef054a9-ac75-4d19-85ec-df0aa8324410/char-idris.jpg', ARRAY['/__l5e/assets-v1/eef054a9-ac75-4d19-85ec-df0aa8324410/char-idris.jpg']),
 ('d0000000-0000-4000-8000-000000000303', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'CH-003', 'Dr. Lena Okafor', 52, 'Antagonist', 'Neuroscientist running an unlisted memory lab. Sincerely believes she is helping.', 'Calm, precise, persuasive', 'Measured mezzo, soft consonants', 'in_review', '/__l5e/assets-v1/2d585e93-dbf6-427d-85d9-c484371a75e1/char-lena.jpg', ARRAY['/__l5e/assets-v1/2d585e93-dbf6-427d-85d9-c484371a75e1/char-lena.jpg']),
 ('d0000000-0000-4000-8000-000000000304', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'CH-004', 'Juno', 24, 'Deuteragonist', 'Courier android built to forget each delivery. Has started keeping one.', 'Still, curious, literal', 'Even pitch, slightly too precise', 'approved', '/__l5e/assets-v1/dc7cf54a-ca74-4896-8fca-2edf63afdc30/char-juno.jpg', ARRAY['/__l5e/assets-v1/dc7cf54a-ca74-4896-8fca-2edf63afdc30/char-juno.jpg','/__l5e/assets-v1/863a01b8-ab49-4269-aaa3-8cc7e4615577/loc-alley.jpg']),
 ('d0000000-0000-4000-8000-000000000305', NULL, true, 'd0000000-0000-4000-8000-000000000102', 'CH-001', 'Commander Elias Hale', 56, 'Protagonist', 'Leads the last six people at Kepler Outpost. Has not told them the resupply was cancelled.', 'Steady, private, stubborn', 'Gravel bass, short sentences', 'draft', '/__l5e/assets-v1/bb638f2f-29fb-48ad-b741-216617c03087/char-hale.jpg', ARRAY['/__l5e/assets-v1/bb638f2f-29fb-48ad-b741-216617c03087/char-hale.jpg']);

INSERT INTO public.locations (id, user_id, is_demo, project_id, code, name, description, environment, lighting, weather, color_palette, continuity_notes, image) VALUES
 ('d0000000-0000-4000-8000-000000000401', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'LOC-001', 'Sector 9 Alley', 'Narrow service alley behind Idris''s bar. Steam vents, stacked signage, standing water.', 'Exterior', 'Neon practicals, teal fill, amber key', 'Heavy rain', ARRAY['#0E3B43','#E8A23A','#C2337A','#111418'], 'Signage glyphs are never readable. Puddle by the door is always present.', '/__l5e/assets-v1/863a01b8-ab49-4269-aaa3-8cc7e4615577/loc-alley.jpg'),
 ('d0000000-0000-4000-8000-000000000402', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'LOC-002', 'Voss Apartment', 'One room, one window, one lamp. The wall of unsolved cases faces the bed.', 'Interior', 'Single warm lamp, blind shadows, city spill', 'Rain on glass', ARRAY['#1B2A33','#D9903D','#3C4A52','#0B0D10'], 'Window faces east. Lamp is always on, even in day scenes.', '/__l5e/assets-v1/0bd7af00-0daf-4657-900d-04bac1bbebce/loc-apartment.jpg'),
 ('d0000000-0000-4000-8000-000000000403', NULL, true, 'd0000000-0000-4000-8000-000000000102', 'LOC-001', 'Kepler Outpost: Control Room', 'Curved hull, analog consoles, one round viewport onto the dunes.', 'Interior', 'Amber indicators, low sun through viewport', 'Dust haze', ARRAY['#6B3A1E','#E1A35A','#2A1D16','#B5532A'], 'Console 3 has a cracked screen from scene 12 onward.', '/__l5e/assets-v1/4f6fa7de-474e-4ae7-8089-775886f6f647/loc-outpost.jpg'),
 ('d0000000-0000-4000-8000-000000000404', NULL, true, 'd0000000-0000-4000-8000-000000000103', 'LOC-001', 'Old Harbor', 'Stone quay with six working boats. Shot only between first light and 08:00.', 'Exterior', 'Soft dawn, no artificial light', 'Mist, calm', ARRAY['#8FA7B8','#E7C6C0','#4A5A66','#D8DEE3'], 'Blue boat is always moored second from the left.', '/__l5e/assets-v1/d22caed2-d2a1-4c9f-9c2b-16978cb202d1/loc-harbor.jpg');

INSERT INTO public.scenes (id, user_id, is_demo, project_id, episode_id, location_id, code, position, title, description, character_ids, time_of_day, lighting, duration_sec, script, status) VALUES
 ('d0000000-0000-4000-8000-000000000501', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000211', 'd0000000-0000-4000-8000-000000000402', 'SC-001', 1, 'The File', 'Mara reads the Juno file alone and pins it to the wall.', ARRAY['d0000000-0000-4000-8000-000000000301']::uuid[], 'Night', 'Warm lamp, blind shadows', 48, E'MARA\n(to herself)\nTwo checkpoints. Eleven minutes.', 'approved'),
 ('d0000000-0000-4000-8000-000000000502', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000211', 'd0000000-0000-4000-8000-000000000401', 'SC-002', 2, 'What Idris Knows', 'Mara buys the courier''s last route from Idris in the alley.', ARRAY['d0000000-0000-4000-8000-000000000301','d0000000-0000-4000-8000-000000000302']::uuid[], 'Night', 'Neon, steam backlight', 72, E'IDRIS\nYou look terrible.\n\nMARA\nYou look expensive. What do you have?', 'in_review'),
 ('d0000000-0000-4000-8000-000000000503', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000212', 'd0000000-0000-4000-8000-000000000401', 'SC-003', 3, 'Eleven Minutes', 'Juno walks the alley on the night of the disappearance. Shown without dialogue.', ARRAY['d0000000-0000-4000-8000-000000000304']::uuid[], 'Night', 'Magenta rim on Juno only', 55, '', 'in_progress'),
 ('d0000000-0000-4000-8000-000000000504', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000212', NULL, 'SC-004', 4, 'The Lab', 'First meeting between Mara and Dr. Okafor.', ARRAY['d0000000-0000-4000-8000-000000000301','d0000000-0000-4000-8000-000000000303']::uuid[], 'Night', 'Cool overhead, screen glow', 96, E'OKAFOR\nYou are not here about the courier, Detective. You are here about what it kept.', 'draft');

INSERT INTO public.shots (id, user_id, is_demo, scene_id, code, position, shot_type, camera_angle, camera_movement, duration_sec, visual_description, video_prompt, reference_image, status) VALUES
 ('d0000000-0000-4000-8000-000000000601', NULL, true, 'd0000000-0000-4000-8000-000000000501', 'SC-001-A', 1, 'Wide', 'Eye level', 'Slow push in', 8, 'The apartment from the doorway. Rain on the window, one lamp.', 'Slow push in on a dim noir apartment at night, rain streaking the window, single warm desk lamp.', '/__l5e/assets-v1/0bd7af00-0daf-4657-900d-04bac1bbebce/loc-apartment.jpg', 'approved'),
 ('d0000000-0000-4000-8000-000000000602', NULL, true, 'd0000000-0000-4000-8000-000000000501', 'SC-001-B', 2, 'Close-up', 'Slightly low', 'Static', 5, 'Mara''s face lit by the lamp as she reads.', 'Close-up of a tired woman detective reading a page under warm lamp light, rain shadows across her face.', '/__l5e/assets-v1/7df946ef-a898-4ecd-9952-8d0c6b8335b1/char-mara.jpg', 'approved'),
 ('d0000000-0000-4000-8000-000000000603', NULL, true, 'd0000000-0000-4000-8000-000000000501', 'SC-001-C', 3, 'Insert', 'Top down', 'Static', 4, 'The page being pinned to a crowded wall.', 'Insert shot of a hand pinning a paper file onto a wall covered in case notes.', NULL, 'in_review'),
 ('d0000000-0000-4000-8000-000000000604', NULL, true, 'd0000000-0000-4000-8000-000000000502', 'SC-002-A', 1, 'Wide', 'High angle', 'Crane down', 9, 'The alley from above the awning, descending to street level.', 'Crane down into a rain-soaked neon alley with steam vents, teal and amber light.', '/__l5e/assets-v1/863a01b8-ab49-4269-aaa3-8cc7e4615577/loc-alley.jpg', 'approved'),
 ('d0000000-0000-4000-8000-000000000605', NULL, true, 'd0000000-0000-4000-8000-000000000502', 'SC-002-B', 2, 'Medium', 'Eye level', 'Handheld', 7, 'Idris under the awning, half-smiling.', 'Medium shot of a bearded man in a leather jacket under an awning in the rain, warm bar light behind him.', '/__l5e/assets-v1/eef054a9-ac75-4d19-85ec-df0aa8324410/char-idris.jpg', 'in_progress'),
 ('d0000000-0000-4000-8000-000000000606', NULL, true, 'd0000000-0000-4000-8000-000000000502', 'SC-002-C', 3, 'Over the shoulder', 'Eye level', 'Static', 6, 'Over Idris to Mara as she takes the envelope.', 'Over-the-shoulder shot, woman in trench coat accepting an envelope in a neon alley.', NULL, 'draft'),
 ('d0000000-0000-4000-8000-000000000607', NULL, true, 'd0000000-0000-4000-8000-000000000503', 'SC-003-A', 1, 'Tracking', 'Eye level', 'Steadicam follow', 12, 'Following Juno from behind through the alley.', 'Steadicam following a hooded android courier through a wet neon alley, magenta rim light.', '/__l5e/assets-v1/dc7cf54a-ca74-4896-8fca-2edf63afdc30/char-juno.jpg', 'in_progress'),
 ('d0000000-0000-4000-8000-000000000608', NULL, true, 'd0000000-0000-4000-8000-000000000503', 'SC-003-B', 2, 'Extreme close-up', 'Eye level', 'Static', 4, 'Juno''s eyes. No blink.', 'Extreme close-up of pale luminous android eyes, neon reflections, no blinking.', NULL, 'draft');

INSERT INTO public.generation_jobs (user_id, is_demo, project_id, scene_id, shot_id, code, kind, provider, status, progress, eta_minutes, created_at) VALUES
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000502', 'd0000000-0000-4000-8000-000000000605', 'JOB-1042', 'video', 'Kling AI', 'running', 64, 6, now() - interval '12 minutes'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000503', 'd0000000-0000-4000-8000-000000000607', 'JOB-1043', 'video', 'Runway', 'running', 22, 14, now() - interval '5 minutes'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000503', 'd0000000-0000-4000-8000-000000000608', 'JOB-1044', 'image', 'OpenAI', 'queued', 0, 20, now() - interval '3 minutes'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000501', 'd0000000-0000-4000-8000-000000000602', 'JOB-1039', 'voice', 'ElevenLabs', 'completed', 100, 0, now() - interval '2 hours'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000501', 'd0000000-0000-4000-8000-000000000603', 'JOB-1038', 'video', 'Google Veo', 'failed', 41, NULL, now() - interval '3 hours');

INSERT INTO public.media_assets (user_id, is_demo, project_id, scene_id, name, category, mime_type, size_bytes, path) VALUES
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', NULL, 'neon-requiem-key-art.jpg', 'Images', 'image/jpeg', 111268, '/__l5e/assets-v1/06dcf021-fe6c-4495-be78-fce68272e5aa/proj-neon.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', NULL, 'dust-of-kepler-key-art.jpg', 'Images', 'image/jpeg', 80255, '/__l5e/assets-v1/1cd876ff-b03f-4893-9390-03fff969d64d/proj-desert.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', NULL, 'the-last-net-still-01.jpg', 'Images', 'image/jpeg', 76770, '/__l5e/assets-v1/eaac13ce-2f1a-4bfb-8432-2f5b9eae25f8/proj-sea.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', NULL, 'obsidian-hero-frame.jpg', 'Images', 'image/jpeg', 43172, '/__l5e/assets-v1/b43218fe-08a1-417a-925d-2858a29653b2/proj-ad.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000501', 'mara-voss-portrait.jpg', 'Characters', 'image/jpeg', 150305, '/__l5e/assets-v1/7df946ef-a898-4ecd-9952-8d0c6b8335b1/char-mara.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000502', 'idris-kane-portrait.jpg', 'Characters', 'image/jpeg', 111901, '/__l5e/assets-v1/eef054a9-ac75-4d19-85ec-df0aa8324410/char-idris.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', NULL, 'lena-okafor-portrait.jpg', 'Characters', 'image/jpeg', 116342, '/__l5e/assets-v1/2d585e93-dbf6-427d-85d9-c484371a75e1/char-lena.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000503', 'juno-portrait.jpg', 'Characters', 'image/jpeg', 110377, '/__l5e/assets-v1/dc7cf54a-ca74-4896-8fca-2edf63afdc30/char-juno.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000502', 'sector-9-alley-plate.jpg', 'Locations', 'image/jpeg', 147879, '/__l5e/assets-v1/863a01b8-ab49-4269-aaa3-8cc7e4615577/loc-alley.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000501', 'voss-apartment-plate.jpg', 'Locations', 'image/jpeg', 107718, '/__l5e/assets-v1/0bd7af00-0daf-4657-900d-04bac1bbebce/loc-apartment.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', NULL, 'kepler-control-room-plate.jpg', 'Locations', 'image/jpeg', 107450, '/__l5e/assets-v1/4f6fa7de-474e-4ae7-8089-775886f6f647/loc-outpost.jpg'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', NULL, 'old-harbor-plate.jpg', 'Locations', 'image/jpeg', 107960, '/__l5e/assets-v1/d22caed2-d2a1-4c9f-9c2b-16978cb202d1/loc-harbor.jpg');

INSERT INTO public.shorts (id, user_id, is_demo, project_id, scene_id, title, caption, duration_sec, status, thumbnail) VALUES
 ('d0000000-0000-4000-8000-000000000701', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000502', 'You look expensive', 'Mara meets Idris. Neon Requiem, Episode 1.', 28, 'ready', '/__l5e/assets-v1/eef054a9-ac75-4d19-85ec-df0aa8324410/char-idris.jpg'),
 ('d0000000-0000-4000-8000-000000000702', NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000503', 'Eleven minutes', 'Juno never blinks.', 19, 'draft', '/__l5e/assets-v1/dc7cf54a-ca74-4896-8fca-2edf63afdc30/char-juno.jpg'),
 ('d0000000-0000-4000-8000-000000000703', NULL, true, 'd0000000-0000-4000-8000-000000000104', NULL, 'Obsidian No. 7: teaser', 'Smoke. Stone. One light.', 15, 'ready', '/__l5e/assets-v1/b43218fe-08a1-417a-925d-2858a29653b2/proj-ad.jpg');

INSERT INTO public.publish_posts (user_id, is_demo, project_id, short_id, platform, title, description, hashtags, thumbnail, status, scheduled_at, published_at) VALUES
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000701', 'YouTube Shorts', 'You look expensive | Neon Requiem', 'A first look at Episode 1.', ARRAY['neonrequiem','noir','aifilm'], '/__l5e/assets-v1/eef054a9-ac75-4d19-85ec-df0aa8324410/char-idris.jpg', 'scheduled', now() + interval '2 days', NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-000000000702', 'TikTok', 'Eleven minutes', 'Juno never blinks.', ARRAY['neonrequiem','android'], '/__l5e/assets-v1/dc7cf54a-ca74-4896-8fca-2edf63afdc30/char-juno.jpg', 'queued', NULL, NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'd0000000-0000-4000-8000-000000000703', 'Instagram Reels', 'Obsidian No. 7', 'Smoke. Stone. One light.', ARRAY['obsidian','fragrance'], '/__l5e/assets-v1/b43218fe-08a1-417a-925d-2858a29653b2/proj-ad.jpg', 'draft', NULL, NULL),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', NULL, 'YouTube', 'The Last Net: Official Trailer', 'One family. One season. One harbor.', ARRAY['documentary','thelastnet'], '/__l5e/assets-v1/eaac13ce-2f1a-4bfb-8432-2f5b9eae25f8/proj-sea.jpg', 'published', NULL, now() - interval '8 days');

INSERT INTO public.cost_entries (user_id, is_demo, project_id, category, provider, amount, incurred_on, note) VALUES
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'Image Generation', 'OpenAI', 142.00, (date_trunc('month', now()) - interval '5 months' + interval '6 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'Video Generation', 'Runway', 610.00, (date_trunc('month', now()) - interval '5 months' + interval '14 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'Storage', 'Cloud storage', 18.00, (date_trunc('month', now()) - interval '5 months' + interval '27 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'Video Generation', 'Runway', 980.00, (date_trunc('month', now()) - interval '4 months' + interval '4 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'Voice Generation', 'ElevenLabs', 96.00, (date_trunc('month', now()) - interval '4 months' + interval '11 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Image Generation', 'OpenAI', 210.00, (date_trunc('month', now()) - interval '4 months' + interval '19 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'Storage', 'Cloud storage', 22.00, (date_trunc('month', now()) - interval '4 months' + interval '27 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Image Generation', 'OpenAI', 385.00, (date_trunc('month', now()) - interval '3 months' + interval '3 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Video Generation', 'Kling AI', 1240.00, (date_trunc('month', now()) - interval '3 months' + interval '12 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'Rendering', 'Render farm', 320.00, (date_trunc('month', now()) - interval '3 months' + interval '20 days')::date, 'Final 4K master'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Storage', 'Cloud storage', 31.00, (date_trunc('month', now()) - interval '3 months' + interval '27 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Video Generation', 'Kling AI', 1890.00, (date_trunc('month', now()) - interval '2 months' + interval '5 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Voice Generation', 'ElevenLabs', 164.00, (date_trunc('month', now()) - interval '2 months' + interval '9 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'Image Generation', 'OpenAI', 120.00, (date_trunc('month', now()) - interval '2 months' + interval '16 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'Image Generation', 'OpenAI', 95.00, (date_trunc('month', now()) - interval '2 months' + interval '22 days')::date, 'Look development'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Storage', 'Cloud storage', 44.00, (date_trunc('month', now()) - interval '2 months' + interval '27 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Video Generation', 'Runway', 2150.00, (date_trunc('month', now()) - interval '1 month' + interval '4 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'Video Generation', 'Google Veo', 740.00, (date_trunc('month', now()) - interval '1 month' + interval '8 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Image Generation', 'OpenAI', 290.00, (date_trunc('month', now()) - interval '1 month' + interval '13 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'Voice Generation', 'ElevenLabs', 58.00, (date_trunc('month', now()) - interval '1 month' + interval '18 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'Rendering', 'Render farm', 180.00, (date_trunc('month', now()) - interval '1 month' + interval '24 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Storage', 'Cloud storage', 57.00, (date_trunc('month', now()) - interval '1 month' + interval '27 days')::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Video Generation', 'Kling AI', 1420.00, (date_trunc('month', now()))::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Voice Generation', 'ElevenLabs', 121.00, (date_trunc('month', now()))::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'Image Generation', 'OpenAI', 175.00, (date_trunc('month', now()))::date, ''),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'Storage', 'Cloud storage', 61.00, (date_trunc('month', now()))::date, '');

INSERT INTO public.activity_log (user_id, is_demo, project_id, type, message, created_at) VALUES
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'media', 'Media generated for SC-002-B (Neon Requiem)', now() - interval '25 minutes'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'scene', 'Scene SC-001 "The File" approved', now() - interval '3 hours'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000101', 'script', 'Screenplay updated to version 4', now() - interval '6 hours'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'character', 'Character added: Commander Elias Hale', now() - interval '1 day'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000104', 'export', 'Client cut v3 exported for Obsidian No. 7', now() - interval '2 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000102', 'project', 'Project created: Dust of Kepler', now() - interval '40 days'),
 (NULL, true, 'd0000000-0000-4000-8000-000000000103', 'export', 'Production exported: The Last Net (4K master)', now() - interval '9 days');
