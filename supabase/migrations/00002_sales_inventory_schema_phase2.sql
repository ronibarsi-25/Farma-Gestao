
-- Prescriptions (Prescrições Médicas)
CREATE TABLE public.prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  doctor_name text,
  doctor_crm text,
  prescribed_products text,
  image_url text,
  notes text,
  branch_id uuid REFERENCES public.branches(id),
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Function to generate sale number
CREATE OR REPLACE FUNCTION public.generate_sale_number()
RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  RETURN 'VND-' || TO_CHAR(now(), 'YYYYMMDD') || '-' || LPAD(CAST(floor(random()*99999+1) AS text), 5, '0');
END;
$$;

-- Sales (Vendas)
CREATE TABLE public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_number text UNIQUE NOT NULL DEFAULT public.generate_sale_number(),
  client_id uuid REFERENCES public.clients(id),
  seller_id uuid REFERENCES public.profiles(id),
  branch_id uuid REFERENCES public.branches(id),
  payment_method public.payment_method NOT NULL DEFAULT 'dinheiro',
  health_plan_id uuid REFERENCES public.health_plans(id),
  prescription_id uuid REFERENCES public.prescriptions(id),
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  discount numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL DEFAULT 0,
  points_earned integer NOT NULL DEFAULT 0,
  cashback_earned numeric(10,2) NOT NULL DEFAULT 0,
  cashback_used numeric(10,2) NOT NULL DEFAULT 0,
  points_used integer NOT NULL DEFAULT 0,
  status public.sale_status NOT NULL DEFAULT 'concluida',
  cancel_reason text,
  nfe_number text,
  nfe_xml_url text,
  sngpc_sent boolean NOT NULL DEFAULT false,
  delivery_id uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER sales_updated_at BEFORE UPDATE ON sales FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Sale Items (Itens da Venda)
CREATE TABLE public.sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id),
  quantity numeric(10,3) NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL,
  discount numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL,
  is_controlled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Crediário (Credit Sales)
CREATE TABLE public.credit_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES public.sales(id),
  client_id uuid NOT NULL REFERENCES public.clients(id),
  total_amount numeric(10,2) NOT NULL,
  installments integer NOT NULL DEFAULT 1,
  installment_amount numeric(10,2) NOT NULL,
  paid_amount numeric(10,2) NOT NULL DEFAULT 0,
  remaining_amount numeric(10,2) NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'aberto',
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER credit_sales_updated_at BEFORE UPDATE ON credit_sales FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Credit Payments
CREATE TABLE public.credit_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_sale_id uuid NOT NULL REFERENCES public.credit_sales(id),
  amount numeric(10,2) NOT NULL,
  payment_method public.payment_method NOT NULL DEFAULT 'dinheiro',
  paid_at timestamptz NOT NULL DEFAULT now(),
  received_by uuid REFERENCES public.profiles(id)
);

-- Stock Movements (Movimentações de Estoque)
CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id),
  branch_id uuid REFERENCES public.branches(id),
  movement_type text NOT NULL,
  quantity integer NOT NULL,
  reason text,
  reference_id uuid,
  reference_type text,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Purchase Orders (Pedidos de Compra)
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  RETURN 'PED-' || TO_CHAR(now(),'YYYYMMDD') || '-' || LPAD(CAST(floor(random()*99999+1) AS text),5,'0');
END;
$$;

CREATE TABLE public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL DEFAULT public.generate_order_number(),
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id),
  branch_id uuid REFERENCES public.branches(id),
  status public.order_status NOT NULL DEFAULT 'pendente',
  total numeric(10,2) NOT NULL DEFAULT 0,
  notes text,
  ordered_by uuid REFERENCES public.profiles(id),
  received_by uuid REFERENCES public.profiles(id),
  ordered_at timestamptz NOT NULL DEFAULT now(),
  received_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER purchase_orders_updated_at BEFORE UPDATE ON purchase_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Purchase Order Items
CREATE TABLE public.purchase_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id),
  quantity integer NOT NULL,
  unit_cost numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL DEFAULT 0
);

-- Temperature Readings (Leituras de Temperatura)
CREATE TABLE public.temperature_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id),
  location text NOT NULL,
  temperature numeric(5,2) NOT NULL,
  min_temp numeric(5,2) NOT NULL DEFAULT 2,
  max_temp numeric(5,2) NOT NULL DEFAULT 8,
  is_alert boolean NOT NULL DEFAULT false,
  recorded_by uuid REFERENCES public.profiles(id),
  recorded_at timestamptz NOT NULL DEFAULT now()
);

-- NF-e (Notas Fiscais)
CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES public.sales(id),
  invoice_number text,
  series text,
  access_key text,
  xml_url text,
  pdf_url text,
  status text NOT NULL DEFAULT 'pendente',
  issued_at timestamptz,
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- SNGPC Entries
CREATE TABLE public.sngpc_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES public.sales(id),
  product_id uuid REFERENCES public.products(id),
  client_id uuid REFERENCES public.clients(id),
  prescription_id uuid REFERENCES public.prescriptions(id),
  quantity numeric(10,3) NOT NULL,
  sent_at timestamptz,
  status text NOT NULL DEFAULT 'pendente',
  error_message text,
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Loyalty Rules
CREATE TABLE public.loyalty_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id),
  reais_per_point numeric(10,2) NOT NULL DEFAULT 1,
  points_per_discount integer NOT NULL DEFAULT 100,
  discount_value numeric(10,2) NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Cashback Rules
CREATE TABLE public.cashback_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id),
  percent numeric(5,2) NOT NULL DEFAULT 2,
  validity_days integer NOT NULL DEFAULT 90,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS for new tables
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temperature_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sngpc_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cashback_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated manage prescriptions" ON public.prescriptions FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage sales" ON public.sales FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage sale_items" ON public.sale_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage credit_sales" ON public.credit_sales FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage credit_payments" ON public.credit_payments FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage stock_movements" ON public.stock_movements FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage purchase_orders" ON public.purchase_orders FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage purchase_order_items" ON public.purchase_order_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage temperature_readings" ON public.temperature_readings FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage invoices" ON public.invoices FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage sngpc" ON public.sngpc_entries FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage loyalty" ON public.loyalty_rules FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage cashback" ON public.cashback_rules FOR ALL TO authenticated USING (true);

CREATE INDEX idx_sales_client ON public.sales(client_id);
CREATE INDEX idx_sales_branch ON public.sales(branch_id);
CREATE INDEX idx_sales_created_at ON public.sales(created_at);
CREATE INDEX idx_sale_items_sale ON public.sale_items(sale_id);
CREATE INDEX idx_stock_movements_product ON public.stock_movements(product_id);
