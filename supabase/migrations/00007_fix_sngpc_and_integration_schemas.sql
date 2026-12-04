
-- sngpc_credentials: add missing columns
ALTER TABLE public.sngpc_credentials
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS password text,
  ADD COLUMN IF NOT EXISTS crf_number text;

-- Add unique on branch_id for upsert
ALTER TABLE public.sngpc_credentials
  DROP CONSTRAINT IF EXISTS sngpc_credentials_branch_id_key;
ALTER TABLE public.sngpc_credentials
  ADD CONSTRAINT sngpc_credentials_branch_id_key UNIQUE (branch_id);

-- RLS
ALTER TABLE public.sngpc_credentials ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_all_sngpc_cred" ON public.sngpc_credentials;
CREATE POLICY "allow_all_sngpc_cred" ON public.sngpc_credentials
  FOR ALL USING (true) WITH CHECK (true);

-- integration_settings: add key + value columns for simple key-value storage
ALTER TABLE public.integration_settings
  ADD COLUMN IF NOT EXISTS key text,
  ADD COLUMN IF NOT EXISTS value text;

-- Unique on key for global upsert
ALTER TABLE public.integration_settings
  DROP CONSTRAINT IF EXISTS integration_settings_key_key;
ALTER TABLE public.integration_settings
  ADD CONSTRAINT integration_settings_key_key UNIQUE (key);

-- RLS
ALTER TABLE public.integration_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_all_integration_settings" ON public.integration_settings;
CREATE POLICY "allow_all_integration_settings" ON public.integration_settings
  FOR ALL USING (true) WITH CHECK (true);
