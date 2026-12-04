
-- Caixas (abertura e fechamento)
CREATE TABLE IF NOT EXISTS cash_registers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id UUID REFERENCES auth.users(id),
  branch_id UUID REFERENCES branches(id),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  opening_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  -- valores esperados pelo sistema (calculados)
  expected_cash NUMERIC(12,2) DEFAULT 0,
  expected_card_credit NUMERIC(12,2) DEFAULT 0,
  expected_card_debit NUMERIC(12,2) DEFAULT 0,
  expected_pix NUMERIC(12,2) DEFAULT 0,
  expected_convenio NUMERIC(12,2) DEFAULT 0,
  expected_cashback NUMERIC(12,2) DEFAULT 0,
  -- valores contados pelo operador no fechamento
  informed_cash NUMERIC(12,2),
  informed_card_credit NUMERIC(12,2),
  informed_card_debit NUMERIC(12,2),
  informed_pix NUMERIC(12,2),
  informed_convenio NUMERIC(12,2),
  informed_cashback NUMERIC(12,2),
  -- diferença total
  difference NUMERIC(12,2),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Contas a Receber (Crediário - parcelas)
CREATE TABLE IF NOT EXISTS accounts_receivable (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID REFERENCES sales(id),
  client_id UUID REFERENCES clients(id),
  branch_id UUID REFERENCES branches(id),
  description TEXT,
  installment_number INT NOT NULL DEFAULT 1,
  total_installments INT NOT NULL DEFAULT 1,
  amount NUMERIC(12,2) NOT NULL,
  amount_paid NUMERIC(12,2) DEFAULT 0,
  due_date DATE NOT NULL,
  paid_at DATE,
  payment_method TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','overdue','partial')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Contas a Pagar
CREATE TABLE IF NOT EXISTS accounts_payable (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id),
  supplier_id UUID REFERENCES suppliers(id),
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'outros' CHECK (category IN ('fornecedor','aluguel','energia','salario','impostos','outros')),
  amount NUMERIC(12,2) NOT NULL,
  amount_paid NUMERIC(12,2) DEFAULT 0,
  due_date DATE NOT NULL,
  paid_at DATE,
  payment_method TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','overdue','partial')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE cash_registers ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts_receivable ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts_payable ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users manage cash_registers" ON cash_registers
  FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users manage accounts_receivable" ON accounts_receivable
  FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users manage accounts_payable" ON accounts_payable
  FOR ALL USING (auth.role() = 'authenticated');

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE cash_registers;
ALTER PUBLICATION supabase_realtime ADD TABLE accounts_receivable;
ALTER PUBLICATION supabase_realtime ADD TABLE accounts_payable;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_cash_registers_status ON cash_registers(status);
CREATE INDEX IF NOT EXISTS idx_cash_registers_operator ON cash_registers(operator_id);
CREATE INDEX IF NOT EXISTS idx_accounts_receivable_client ON accounts_receivable(client_id);
CREATE INDEX IF NOT EXISTS idx_accounts_receivable_due ON accounts_receivable(due_date);
CREATE INDEX IF NOT EXISTS idx_accounts_receivable_status ON accounts_receivable(status);
CREATE INDEX IF NOT EXISTS idx_accounts_payable_due ON accounts_payable(due_date);
CREATE INDEX IF NOT EXISTS idx_accounts_payable_status ON accounts_payable(status);
