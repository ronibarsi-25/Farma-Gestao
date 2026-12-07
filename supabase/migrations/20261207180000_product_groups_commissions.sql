-- Grupos de produtos com comissão, comissão por item de venda e conferência de caixa.

CREATE TABLE IF NOT EXISTS public.product_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  commission_percent numeric NOT NULL DEFAULT 0,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.product_groups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated can manage product_groups" ON public.product_groups;
CREATE POLICY "Authenticated can manage product_groups" ON public.product_groups
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES public.product_groups(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_products_group_id ON public.products(group_id);

ALTER TABLE public.sale_items ADD COLUMN IF NOT EXISTS commission_percent numeric NOT NULL DEFAULT 0;
ALTER TABLE public.sale_items ADD COLUMN IF NOT EXISTS commission_value numeric NOT NULL DEFAULT 0;

ALTER TABLE public.cash_registers ADD COLUMN IF NOT EXISTS conference_status text NOT NULL DEFAULT 'pendente';
ALTER TABLE public.cash_registers ADD COLUMN IF NOT EXISTS conference_notes text;
ALTER TABLE public.cash_registers ADD COLUMN IF NOT EXISTS conference_by uuid;
ALTER TABLE public.cash_registers ADD COLUMN IF NOT EXISTS conference_at timestamptz;

INSERT INTO public.product_groups (name, commission_percent, description)
SELECT v.name, v.commission_percent, v.description
FROM (VALUES
  ('Medicamentos', 0, 'Medicamentos em geral'),
  ('Genéricos', 0, 'Medicamentos genéricos'),
  ('Higiene e Beleza', 0, 'Perfumaria e higiene'),
  ('Suplementos', 0, 'Suplementos e vitaminas')
) AS v(name, commission_percent, description)
WHERE NOT EXISTS (SELECT 1 FROM public.product_groups);
