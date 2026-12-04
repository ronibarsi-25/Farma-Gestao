
-- Tabela de pré-vendas (orçamentos)
CREATE TABLE pre_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  branch_id uuid REFERENCES branches(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'em_aberto' CHECK (status IN ('em_aberto','finalizada','cancelada')),
  notes text,
  finalized_sale_id uuid REFERENCES sales(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Itens de pré-venda
CREATE TABLE pre_sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pre_sale_id uuid NOT NULL REFERENCES pre_sales(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity numeric NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price numeric NOT NULL DEFAULT 0,
  discount numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Histórico de tentativas de emissão NF-e
CREATE TABLE nfe_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('enviando','autorizada','rejeitada','denegada','processamento','erro')),
  sefaz_code text,
  sefaz_message text,
  xml_sent text,
  xml_received text,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

-- Adicionar campos de controle SEFAZ na tabela invoices
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS sefaz_code text,
  ADD COLUMN IF NOT EXISTS sefaz_message text,
  ADD COLUMN IF NOT EXISTS environment text NOT NULL DEFAULT 'homologacao' CHECK (environment IN ('homologacao','producao')),
  ADD COLUMN IF NOT EXISTS retry_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_attempt_at timestamptz;

-- Índices de performance
CREATE INDEX idx_pre_sales_status ON pre_sales(status);
CREATE INDEX idx_pre_sales_client ON pre_sales(client_id);
CREATE INDEX idx_pre_sale_items_pre_sale ON pre_sale_items(pre_sale_id);
CREATE INDEX idx_nfe_attempts_invoice ON nfe_attempts(invoice_id);
CREATE INDEX idx_nfe_attempts_attempted ON nfe_attempts(attempted_at DESC);

-- RLS pre_sales
ALTER TABLE pre_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pre_sales_auth" ON pre_sales FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- RLS pre_sale_items
ALTER TABLE pre_sale_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pre_sale_items_auth" ON pre_sale_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- RLS nfe_attempts
ALTER TABLE nfe_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "nfe_attempts_auth" ON nfe_attempts FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Trigger updated_at para pre_sales
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER pre_sales_updated_at
  BEFORE UPDATE ON pre_sales
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE pre_sales;
