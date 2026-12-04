
-- Tabela de configurações do sistema
CREATE TABLE public.configurations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value text,
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.configurations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin full access configurations" ON public.configurations FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Tabela de ponto eletrônico (versão simplificada com entrada/saída)
CREATE TABLE public.time_clocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.profiles(id),
  check_in timestamptz NOT NULL DEFAULT now(),
  check_out timestamptz,
  worked_hours numeric(5,2),
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.time_clocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Employees access own time_clocks" ON public.time_clocks FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Adicionar campo status à tabela campaigns (já tem is_active, adicionamos status text)
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ativa';

-- Adicionar campo description à tabela training_modules
ALTER TABLE public.training_modules ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.training_modules ADD COLUMN IF NOT EXISTS duration_minutes integer DEFAULT 30;

-- Adicionar campos scheduled_at para telemedicina (conveniência)
ALTER TABLE public.telemedicine_appointments ADD COLUMN IF NOT EXISTS scheduled_at timestamptz;
UPDATE public.telemedicine_appointments SET scheduled_at = (appointment_date::text || ' ' || appointment_time::text)::timestamptz WHERE scheduled_at IS NULL;

-- Garantir campos corretos no reverse_logistics
ALTER TABLE public.reverse_logistics ADD COLUMN IF NOT EXISTS reason text;
UPDATE public.reverse_logistics SET reason = return_reason WHERE reason IS NULL;
ALTER TABLE public.reverse_logistics ADD COLUMN IF NOT EXISTS received_by uuid REFERENCES public.profiles(id);
ALTER TABLE public.reverse_logistics ADD COLUMN IF NOT EXISTS discarded_at timestamptz;
ALTER TABLE public.reverse_logistics ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.reverse_logistics ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pendente';
