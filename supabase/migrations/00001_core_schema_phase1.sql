
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum types
CREATE TYPE public.user_role AS ENUM ('user', 'admin', 'pharmacist', 'cashier', 'manager', 'deliverer');
CREATE TYPE public.product_category AS ENUM ('medicamento', 'higiene', 'cosmetico', 'suplemento', 'equipamento', 'outro');
CREATE TYPE public.payment_method AS ENUM ('dinheiro', 'cartao_credito', 'cartao_debito', 'pix', 'crediario', 'convenio', 'cashback', 'pontos');
CREATE TYPE public.sale_status AS ENUM ('pendente', 'concluida', 'cancelada');
CREATE TYPE public.delivery_status AS ENUM ('pendente', 'em_rota', 'entregue', 'cancelado');
CREATE TYPE public.order_status AS ENUM ('pendente', 'aprovado', 'recebido', 'cancelado');

-- Branches (Filiais)
CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cnpj text,
  address text,
  phone text,
  email text,
  responsible text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Profiles (linked to auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  phone text,
  full_name text,
  role public.user_role NOT NULL DEFAULT 'user',
  branch_id uuid REFERENCES public.branches(id),
  commission_percent numeric(5,2) DEFAULT 0,
  position text,
  hire_date date,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Clients (Clientes)
CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cpf text UNIQUE,
  phone text,
  email text,
  address text,
  city text,
  state text,
  zip_code text,
  birth_date date,
  points integer NOT NULL DEFAULT 0,
  cashback_balance numeric(10,2) NOT NULL DEFAULT 0,
  cashback_expiry date,
  credit_limit numeric(10,2) DEFAULT 0,
  health_plan_id uuid,
  health_plan_number text,
  branch_id uuid REFERENCES public.branches(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Suppliers (Fornecedores)
CREATE TABLE public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cnpj text,
  phone text,
  email text,
  address text,
  contact_name text,
  branch_id uuid REFERENCES public.branches(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Health Plans (Convênios)
CREATE TABLE public.health_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cnpj text,
  phone text,
  coverage_percent numeric(5,2) DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Products (Produtos)
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  barcode text,
  category public.product_category NOT NULL DEFAULT 'outro',
  description text,
  price numeric(10,2) NOT NULL DEFAULT 0,
  cost_price numeric(10,2) DEFAULT 0,
  stock_quantity integer NOT NULL DEFAULT 0,
  min_stock integer NOT NULL DEFAULT 0,
  supplier_id uuid REFERENCES public.suppliers(id),
  is_controlled boolean NOT NULL DEFAULT false,
  is_thermolabile boolean NOT NULL DEFAULT false,
  min_temperature numeric(5,2),
  max_temperature numeric(5,2),
  sold_by_weight boolean NOT NULL DEFAULT false,
  requires_prescription boolean NOT NULL DEFAULT false,
  expiry_date date,
  batch_number text,
  branch_id uuid REFERENCES public.branches(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER branches_updated_at BEFORE UPDATE ON branches FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER suppliers_updated_at BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- handle_new_user trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, phone, role)
  VALUES (NEW.id, NEW.email, NEW.phone, 'user'::public.user_role);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- get_user_role helper
CREATE OR REPLACE FUNCTION public.get_user_role(uid uuid)
RETURNS public.user_role LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.profiles WHERE id = uid;
$$;

-- RLS
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Branches policies
CREATE POLICY "Authenticated can view branches" ON public.branches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin manage branches" ON public.branches FOR ALL TO authenticated USING (get_user_role(auth.uid()) IN ('admin','manager'));

-- Profiles policies
CREATE POLICY "Admins full access profiles" ON public.profiles FOR ALL TO authenticated USING (get_user_role(auth.uid()) = 'admin');
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (role IS NOT DISTINCT FROM get_user_role(auth.uid()));

-- Clients policies
CREATE POLICY "Authenticated can manage clients" ON public.clients FOR ALL TO authenticated USING (true);

-- Suppliers policies
CREATE POLICY "Authenticated can manage suppliers" ON public.suppliers FOR ALL TO authenticated USING (true);

-- Health plans policies
CREATE POLICY "Authenticated can manage health plans" ON public.health_plans FOR ALL TO authenticated USING (true);

-- Products policies
CREATE POLICY "Authenticated can manage products" ON public.products FOR ALL TO authenticated USING (true);

-- Public view
CREATE VIEW public.public_profiles AS SELECT id, role, full_name FROM public.profiles;

-- Indexes
CREATE INDEX idx_products_barcode ON public.products(barcode);
CREATE INDEX idx_products_branch ON public.products(branch_id);
CREATE INDEX idx_clients_cpf ON public.clients(cpf);
CREATE INDEX idx_clients_branch ON public.clients(branch_id);
