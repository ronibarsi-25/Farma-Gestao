-- Reforma Tributária: CBS, IBS e IS (retrocompatível, colunas com default)
ALTER TABLE products
  ADD COLUMN tax_benefit text NOT NULL DEFAULT 'integral',
  ADD COLUMN cclass_trib text,
  ADD COLUMN cbs_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN ibs_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN is_rate numeric NOT NULL DEFAULT 0;

ALTER TABLE sale_items
  ADD COLUMN tax_benefit text,
  ADD COLUMN cclass_trib text,
  ADD COLUMN cbs_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN cbs_value numeric NOT NULL DEFAULT 0,
  ADD COLUMN ibs_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN ibs_value numeric NOT NULL DEFAULT 0,
  ADD COLUMN is_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN is_value numeric NOT NULL DEFAULT 0;

ALTER TABLE sales
  ADD COLUMN tax_regime_year integer,
  ADD COLUMN cbs_total numeric NOT NULL DEFAULT 0,
  ADD COLUMN ibs_total numeric NOT NULL DEFAULT 0,
  ADD COLUMN is_total numeric NOT NULL DEFAULT 0;

ALTER TABLE pre_sale_items
  ADD COLUMN tax_benefit text,
  ADD COLUMN cclass_trib text,
  ADD COLUMN cbs_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN cbs_value numeric NOT NULL DEFAULT 0,
  ADD COLUMN ibs_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN ibs_value numeric NOT NULL DEFAULT 0,
  ADD COLUMN is_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN is_value numeric NOT NULL DEFAULT 0;

CREATE TABLE tax_module_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module text NOT NULL,
  description text,
  sample_value numeric NOT NULL DEFAULT 0,
  tax_benefit text NOT NULL DEFAULT 'integral',
  cbs_rate numeric NOT NULL DEFAULT 0,
  cbs_value numeric NOT NULL DEFAULT 0,
  ibs_rate numeric NOT NULL DEFAULT 0,
  ibs_value numeric NOT NULL DEFAULT 0,
  is_rate numeric NOT NULL DEFAULT 0,
  is_value numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'aprovado',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE tax_module_tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated manage tax_module_tests" ON tax_module_tests
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
