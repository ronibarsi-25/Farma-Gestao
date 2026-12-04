-- Tokens de recuperação de senha (uso único, expiração curta)
CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token      text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token
  ON public.password_reset_tokens (token);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user
  ON public.password_reset_tokens (user_id);

-- Sem acesso direto pelo cliente: apenas a Edge Function (service_role) manipula esta tabela
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "password_reset_tokens_no_client_access" ON public.password_reset_tokens;
CREATE POLICY "password_reset_tokens_no_client_access"
  ON public.password_reset_tokens
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);

-- Limpeza automática de tokens expirados
CREATE OR REPLACE FUNCTION public.cleanup_password_reset_tokens()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  DELETE FROM public.password_reset_tokens
  WHERE expires_at < now() - interval '1 day';
$$;
