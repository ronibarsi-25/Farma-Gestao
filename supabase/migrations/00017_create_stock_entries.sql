
-- Tabela principal de entradas de mercadoria
CREATE TABLE IF NOT EXISTS stock_entries (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_number  text UNIQUE NOT NULL,
  entry_type    text NOT NULL CHECK (entry_type IN ('nfe_xml','nota_avulsa')),
  supplier_id   uuid REFERENCES suppliers(id),
  -- Campos NF
  nfe_number    text,
  nfe_series    text,
  nfe_key       text,
  nfe_date      date,
  -- Fornecedor avulso (quando não cadastrado)
  supplier_name_free  text,
  supplier_cnpj_free  text,
  -- Totais
  subtotal      numeric(12,2) NOT NULL DEFAULT 0,
  discount      numeric(12,2) NOT NULL DEFAULT 0,
  freight       numeric(12,2) NOT NULL DEFAULT 0,
  total         numeric(12,2) NOT NULL DEFAULT 0,
  -- Status
  status        text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','confirmada','cancelada')),
  notes         text,
  xml_content   text,
  branch_id     uuid,
  created_by    uuid REFERENCES auth.users(id) DEFAULT auth.uid(),
  confirmed_at  timestamptz,
  confirmed_by  uuid,
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now()
);

-- Itens da entrada
CREATE TABLE IF NOT EXISTS stock_entry_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id        uuid NOT NULL REFERENCES stock_entries(id) ON DELETE CASCADE,
  product_id      uuid REFERENCES products(id),
  product_name    text,   -- para itens não encontrados no cadastro
  barcode         text,
  quantity        numeric(12,3) NOT NULL DEFAULT 1,
  unit_cost       numeric(12,4) NOT NULL DEFAULT 0,
  total           numeric(12,2) NOT NULL DEFAULT 0,
  batch_number    text,
  expiry_date     date,
  created_at      timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE stock_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_entry_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stock_entries_read"   ON stock_entries      FOR SELECT TO authenticated USING (true);
CREATE POLICY "stock_entries_insert" ON stock_entries      FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "stock_entries_update" ON stock_entries      FOR UPDATE TO authenticated USING (true);
CREATE POLICY "stock_entry_items_read"   ON stock_entry_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "stock_entry_items_insert" ON stock_entry_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "stock_entry_items_update" ON stock_entry_items FOR UPDATE TO authenticated USING (true);

-- Função para confirmar entrada: atualiza stock_quantity e cost_price dos produtos
CREATE OR REPLACE FUNCTION confirm_stock_entry(p_entry_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  item RECORD;
BEGIN
  -- Marca como confirmada
  UPDATE stock_entries
  SET status = 'confirmada', confirmed_at = now(), confirmed_by = auth.uid()
  WHERE id = p_entry_id AND status = 'rascunho';

  -- Soma estoque e atualiza custo médio para cada item com produto vinculado
  FOR item IN
    SELECT * FROM stock_entry_items WHERE entry_id = p_entry_id AND product_id IS NOT NULL
  LOOP
    UPDATE products
    SET
      stock_quantity = stock_quantity + item.quantity,
      cost_price     = item.unit_cost,
      updated_at     = now()
    WHERE id = item.product_id;
  END LOOP;
END;
$$;

-- Número automático de entrada
CREATE OR REPLACE FUNCTION gen_entry_number()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.entry_number := 'ENT-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM()*99999)::text, 5, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_gen_entry_number
  BEFORE INSERT ON stock_entries
  FOR EACH ROW WHEN (NEW.entry_number IS NULL OR NEW.entry_number = '')
  EXECUTE FUNCTION gen_entry_number();
