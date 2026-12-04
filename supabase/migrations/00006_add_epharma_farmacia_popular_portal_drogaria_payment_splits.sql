
-- payment_splits: múltiplos pagamentos por venda no PDV
CREATE TYPE public.payment_method_type AS ENUM (
  'dinheiro','cartao_debito','cartao_credito','pix','crediario',
  'convenio','farmacia_popular','epharma','cashback','pontos'
);

CREATE TABLE public.payment_splits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES public.sales(id) ON DELETE CASCADE,
  method public.payment_method_type NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  installments int DEFAULT 1,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.payment_splits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_payment_splits" ON public.payment_splits FOR ALL USING (true) WITH CHECK (true);

-- epharma_sales: vendas com desconto Epharma
CREATE TABLE public.epharma_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES public.sales(id) ON DELETE CASCADE,
  patient_cpf text NOT NULL,
  patient_name text,
  authorization_code text,
  discount_amount numeric(10,2) DEFAULT 0,
  status text DEFAULT 'pendente' CHECK (status IN ('pendente','autorizado','negado','reembolsado')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.epharma_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_epharma_sales" ON public.epharma_sales FOR ALL USING (true) WITH CHECK (true);

-- farmacia_popular_sales: vendas subsidiadas pelo programa Farmácia Popular
CREATE TABLE public.farmacia_popular_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES public.sales(id) ON DELETE CASCADE,
  patient_cpf text NOT NULL,
  patient_name text,
  authorization_code text,
  subsidy_amount numeric(10,2) DEFAULT 0,
  status text DEFAULT 'pendente' CHECK (status IN ('pendente','autorizado','negado','reembolsado')),
  submitted_at timestamptz,
  reimbursed_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.farmacia_popular_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_fp_sales" ON public.farmacia_popular_sales FOR ALL USING (true) WITH CHECK (true);

-- farmacia_popular_products: produtos cobertos pelo programa
CREATE TABLE public.farmacia_popular_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  coverage_percent numeric(5,2) DEFAULT 100,
  disease_category text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.farmacia_popular_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_fp_products" ON public.farmacia_popular_products FOR ALL USING (true) WITH CHECK (true);

-- portal_drogaria_orders: pedidos sincronizados com Portal da Drogaria
CREATE TABLE public.portal_drogaria_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id uuid REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  external_id text,
  supplier_name text,
  total_amount numeric(10,2),
  status text DEFAULT 'pendente' CHECK (status IN ('pendente','enviado','confirmado','recebido','cancelado')),
  response_data jsonb,
  sent_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.portal_drogaria_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_portal_orders" ON public.portal_drogaria_orders FOR ALL USING (true) WITH CHECK (true);

-- Expand sngpc_entries to support entrada and saida clearly
ALTER TABLE public.sngpc_entries
  ADD COLUMN IF NOT EXISTS entry_type text DEFAULT 'saida' CHECK (entry_type IN ('entrada','saida')),
  ADD COLUMN IF NOT EXISTS xml_content text,
  ADD COLUMN IF NOT EXISTS sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS retries int DEFAULT 0;

-- sales: add tele-entrega address and payment method info
ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS delivery_requested boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS delivery_address text,
  ADD COLUMN IF NOT EXISTS change_amount numeric(10,2) DEFAULT 0;
