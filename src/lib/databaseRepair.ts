import { supabase } from '@/db/supabase';

export interface RepairStep {
  key: string;
  label: string;
}

export const REPAIR_STEPS: RepairStep[] = [
  { key: 'clients', label: 'Clientes' },
  { key: 'products', label: 'Produtos' },
  { key: 'sales', label: 'Vendas' },
  { key: 'pre_sales', label: 'Pré-Vendas' },
  { key: 'cash_registers', label: 'Caixa' },
  { key: 'stock', label: 'Estoque' },
  { key: 'profiles', label: 'Usuários' },
];

export interface RepairResult {
  table: string;
  label: string;
  total: number;
  details: Record<string, number>;
  error?: string;
}

export const FIELD_LABELS: Record<string, string> = {
  points: 'pontos',
  cashback_balance: 'cashback',
  credit_limit: 'limite de crédito',
  is_active: 'ativo',
  created_at: 'data de criação',
  ids_ausentes: 'IDs ausentes',
  price: 'preço',
  cost_price: 'custo',
  stock_quantity: 'estoque',
  min_stock: 'estoque mínimo',
  subtotal: 'subtotal',
  discount: 'desconto',
  total: 'total',
  status: 'status',
  opening_amount: 'fundo de troco',
  expected_cash: 'esperado dinheiro',
  expected_card_credit: 'esperado crédito',
  expected_card_debit: 'esperado débito',
  expected_pix: 'esperado PIX',
  expected_convenio: 'esperado convênio',
  expected_cashback: 'esperado cashback',
  informed_cash: 'informado dinheiro',
  informed_card_credit: 'informado crédito',
  informed_card_debit: 'informado débito',
  informed_pix: 'informado PIX',
  informed_convenio: 'informado convênio',
  informed_cashback: 'informado cashback',
  difference: 'diferença',
  freight: 'frete',
  quantity: 'quantidade',
  commission_percent: 'comissão',
  role: 'perfil',
  'stock_entries.subtotal': 'entradas: subtotal',
  'stock_entries.discount': 'entradas: desconto',
  'stock_entries.freight': 'entradas: frete',
  'stock_entries.total': 'entradas: total',
  'stock_entries.status': 'entradas: status',
  'stock_entries.created_at': 'entradas: data',
  'stock_movements.quantity': 'movimentações: quantidade',
  'stock_movements.created_at': 'movimentações: data',
};

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] || key;
}

export async function repairStep(step: RepairStep): Promise<RepairResult> {
  const { data, error } = await supabase.functions.invoke('repair-database', {
    body: { table: step.key },
  });

  if (error || data?.error) {
    let msg = data?.error as string | undefined;
    if (!msg) {
      const ctx = (error as { context?: Response } | null)?.context;
      if (ctx && typeof ctx.json === 'function') {
        try {
          const parsed = await ctx.json();
          if (parsed?.error) msg = String(parsed.error);
        } catch { /* corpo não-JSON */ }
      }
    }
    return { table: step.key, label: step.label, total: 0, details: {}, error: msg || 'Falha ao reparar' };
  }

  return {
    table: step.key,
    label: step.label,
    total: Number(data?.total) || 0,
    details: (data?.details as Record<string, number>) || {},
  };
}
