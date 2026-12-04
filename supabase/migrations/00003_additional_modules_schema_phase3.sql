
-- Deliveries (Entregas)
CREATE TABLE public.deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES public.sales(id),
  client_id uuid REFERENCES public.clients(id),
  deliverer_id uuid REFERENCES public.profiles(id),
  address text NOT NULL,
  status public.delivery_status NOT NULL DEFAULT 'pendente',
  notes text,
  branch_id uuid REFERENCES public.branches(id),
  assigned_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER deliveries_updated_at BEFORE UPDATE ON deliveries FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Marketing Campaigns
CREATE TABLE public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  discount_percent numeric(5,2) DEFAULT 0,
  discount_value numeric(10,2) DEFAULT 0,
  start_date date NOT NULL,
  end_date date NOT NULL,
  target_segment text,
  is_active boolean NOT NULL DEFAULT true,
  branch_id uuid REFERENCES public.branches(id),
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Campaign Products
CREATE TABLE public.campaign_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id)
);

-- Manipulation Formulas (Receituário)
CREATE TABLE public.manipulation_formulas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  components text NOT NULL,
  preparation_method text,
  is_controlled boolean NOT NULL DEFAULT false,
  branch_id uuid REFERENCES public.branches(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Manipulation Orders
CREATE TABLE public.manipulation_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  formula_id uuid REFERENCES public.manipulation_formulas(id),
  prescription_id uuid REFERENCES public.prescriptions(id),
  quantity integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pendente',
  delivery_date date,
  notes text,
  branch_id uuid REFERENCES public.branches(id),
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER manipulation_orders_updated_at BEFORE UPDATE ON manipulation_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Telemedicine Appointments
CREATE TABLE public.telemedicine_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  doctor_name text,
  specialty text,
  appointment_date date NOT NULL,
  appointment_time time NOT NULL,
  meeting_link text,
  status text NOT NULL DEFAULT 'agendado',
  prescription_id uuid REFERENCES public.prescriptions(id),
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER telemedicine_updated_at BEFORE UPDATE ON telemedicine_appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Commissions
CREATE TABLE public.commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.profiles(id),
  sale_id uuid NOT NULL REFERENCES public.sales(id),
  sale_total numeric(10,2) NOT NULL,
  commission_percent numeric(5,2) NOT NULL,
  commission_value numeric(10,2) NOT NULL,
  period_month integer NOT NULL,
  period_year integer NOT NULL,
  is_paid boolean NOT NULL DEFAULT false,
  paid_at timestamptz,
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Timeclock (Controle de Ponto)
CREATE TABLE public.timeclock_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.profiles(id),
  entry_type text NOT NULL, -- 'entrada', 'saida'
  recorded_at timestamptz NOT NULL DEFAULT now(),
  branch_id uuid REFERENCES public.branches(id),
  notes text
);

-- Product Pickup Schedules (Agendamento de Retirada)
CREATE TABLE public.pickup_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  product_id uuid REFERENCES public.products(id),
  scheduled_date date NOT NULL,
  scheduled_time time NOT NULL,
  status text NOT NULL DEFAULT 'agendado',
  notes text,
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER pickup_schedules_updated_at BEFORE UPDATE ON pickup_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Reverse Logistics (Logística Reversa)
CREATE TABLE public.reverse_logistics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  product_id uuid REFERENCES public.products(id),
  return_reason text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'recebido', -- 'recebido', 'descartado'
  disposal_date date,
  disposal_method text,
  branch_id uuid REFERENCES public.branches(id),
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Training Modules
CREATE TABLE public.training_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text,
  duration_hours numeric(5,2) DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Training Assignments
CREATE TABLE public.training_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.training_modules(id),
  employee_id uuid NOT NULL REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'pendente',
  score numeric(5,2),
  completed_at timestamptz,
  assigned_at timestamptz NOT NULL DEFAULT now()
);

-- Chatbot FAQs
CREATE TABLE public.chatbot_faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  answer text NOT NULL,
  category text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Online Catalog Orders
CREATE TABLE public.catalog_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  items jsonb NOT NULL DEFAULT '[]',
  total numeric(10,2) NOT NULL DEFAULT 0,
  payment_method public.payment_method NOT NULL DEFAULT 'pix',
  delivery_type text NOT NULL DEFAULT 'entrega', -- 'entrega', 'retirada'
  address text,
  status text NOT NULL DEFAULT 'pendente',
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER catalog_orders_updated_at BEFORE UPDATE ON catalog_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- SNGPC Credentials
CREATE TABLE public.sngpc_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id),
  login text,
  password_encrypted text,
  cnpj text,
  last_sync timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Integration Settings
CREATE TABLE public.integration_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id),
  integration_type text NOT NULL, -- 'nfe', 'ifood', 'rappi', 'telemedicina', 'contabilidade', 'balanca'
  config jsonb NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER integration_settings_updated_at BEFORE UPDATE ON integration_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Notification Templates
CREATE TABLE public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  template_type text NOT NULL, -- 'sms', 'email'
  event_type text NOT NULL,
  subject text,
  body text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Client Segments
CREATE TABLE public.client_segments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  criteria jsonb NOT NULL DEFAULT '{}',
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manipulation_formulas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manipulation_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemedicine_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timeclock_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pickup_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reverse_logistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chatbot_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sngpc_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_segments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated manage deliveries" ON public.deliveries FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage campaigns" ON public.campaigns FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage campaign_products" ON public.campaign_products FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage manipulation_formulas" ON public.manipulation_formulas FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage manipulation_orders" ON public.manipulation_orders FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage telemedicine" ON public.telemedicine_appointments FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage commissions" ON public.commissions FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage timeclock" ON public.timeclock_entries FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage pickup" ON public.pickup_schedules FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage reverse_logistics" ON public.reverse_logistics FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage training_modules" ON public.training_modules FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage training_assignments" ON public.training_assignments FOR ALL TO authenticated USING (true);
CREATE POLICY "Anon view chatbot_faqs" ON public.chatbot_faqs FOR SELECT USING (true);
CREATE POLICY "Authenticated manage chatbot_faqs" ON public.chatbot_faqs FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage catalog_orders" ON public.catalog_orders FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage sngpc_credentials" ON public.sngpc_credentials FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('admin','manager','pharmacist'));
CREATE POLICY "Authenticated manage integration_settings" ON public.integration_settings FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage notification_templates" ON public.notification_templates FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated manage client_segments" ON public.client_segments FOR ALL TO authenticated USING (true);
