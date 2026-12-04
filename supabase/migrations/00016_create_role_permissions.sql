
-- Tabela para permissões configuráveis por perfil
CREATE TABLE IF NOT EXISTS role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL,
  module_key text NOT NULL,
  allowed boolean NOT NULL DEFAULT true,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(role, module_key)
);

ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

-- Leitura: qualquer autenticado
CREATE POLICY "role_permissions_read" ON role_permissions
  FOR SELECT TO authenticated USING (true);

-- Escrita: apenas admins via SECURITY DEFINER
CREATE OR REPLACE FUNCTION upsert_role_permission(
  p_role text,
  p_module_key text,
  p_allowed boolean
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  caller_role text;
BEGIN
  SELECT role INTO caller_role FROM profiles WHERE id = auth.uid();
  IF caller_role != 'admin' THEN
    RAISE EXCEPTION 'Apenas administradores podem alterar permissões';
  END IF;
  INSERT INTO role_permissions (role, module_key, allowed)
  VALUES (p_role, p_module_key, p_allowed)
  ON CONFLICT (role, module_key) DO UPDATE
    SET allowed = EXCLUDED.allowed, updated_at = now();
END;
$$;
