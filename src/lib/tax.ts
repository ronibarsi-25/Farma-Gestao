import { supabase } from '@/db/supabase';

export type TaxBenefit = 'integral' | 'reducao60' | 'zero' | 'isento' | 'seletivo';

export const TAX_BENEFITS: { value: TaxBenefit; label: string; description: string }[] = [
  { value: 'integral', label: 'Tributação Integral', description: 'Aplica as alíquotas cheias de CBS e IBS.' },
  { value: 'reducao60', label: 'Redução de 60%', description: 'Medicamentos e alimentos básicos: 40% da alíquota padrão.' },
  { value: 'zero', label: 'Alíquota Zero', description: 'Cesta Básica Nacional e medicamentos específicos.' },
  { value: 'isento', label: 'Isento', description: 'Sem incidência de CBS e IBS.' },
  { value: 'seletivo', label: 'Imposto Seletivo', description: 'Produtos sujeitos ao IS (bebidas açucaradas, cigarros etc.).' },
];

export const TAX_MODULES = [
  'Farmácia Popular',
  'SNGPC',
  'Portal da Drogaria',
  'Epharma',
  'PDV / NFC-e',
  'NF-e',
] as const;

export interface TaxSettings {
  regimeYear: number;
  cbsRate: number;
  cbsCst: string;
  ibsRate: number;
  ibsClass: string;
  isEnabled: boolean;
  isRate: number;
  icmsRate: number;
  pisRate: number;
  cofinsRate: number;
}

export const DEFAULT_TAX_SETTINGS: TaxSettings = {
  regimeYear: 2026,
  cbsRate: 0.9,
  cbsCst: '01',
  ibsRate: 0.1,
  ibsClass: '000001',
  isEnabled: false,
  isRate: 0,
  icmsRate: 18,
  pisRate: 1.65,
  cofinsRate: 7.6,
};

const KEYS = {
  regimeYear: 'tax_regime_year',
  cbsRate: 'tax_cbs_rate',
  cbsCst: 'tax_cbs_cst',
  ibsRate: 'tax_ibs_rate',
  ibsClass: 'tax_ibs_class',
  isEnabled: 'tax_is_enabled',
  isRate: 'tax_is_rate',
  icmsRate: 'tax_icms_rate',
  pisRate: 'tax_pis_rate',
  cofinsRate: 'tax_cofins_rate',
} as const;

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export async function loadTaxSettings(): Promise<TaxSettings> {
  const { data } = await supabase.from('configurations').select('key, value').in('key', Object.values(KEYS));
  const map: Record<string, string> = {};
  (data || []).forEach((r: { key: string; value: string | null }) => { map[r.key] = r.value ?? ''; });
  return {
    regimeYear: num(map[KEYS.regimeYear], DEFAULT_TAX_SETTINGS.regimeYear),
    cbsRate: num(map[KEYS.cbsRate], DEFAULT_TAX_SETTINGS.cbsRate),
    cbsCst: map[KEYS.cbsCst] || DEFAULT_TAX_SETTINGS.cbsCst,
    ibsRate: num(map[KEYS.ibsRate], DEFAULT_TAX_SETTINGS.ibsRate),
    ibsClass: map[KEYS.ibsClass] || DEFAULT_TAX_SETTINGS.ibsClass,
    isEnabled: map[KEYS.isEnabled] === 'true',
    isRate: num(map[KEYS.isRate], DEFAULT_TAX_SETTINGS.isRate),
    icmsRate: num(map[KEYS.icmsRate], DEFAULT_TAX_SETTINGS.icmsRate),
    pisRate: num(map[KEYS.pisRate], DEFAULT_TAX_SETTINGS.pisRate),
    cofinsRate: num(map[KEYS.cofinsRate], DEFAULT_TAX_SETTINGS.cofinsRate),
  };
}

export async function saveTaxSettings(s: TaxSettings): Promise<void> {
  const entries: [string, string][] = [
    [KEYS.regimeYear, String(s.regimeYear)],
    [KEYS.cbsRate, String(s.cbsRate)],
    [KEYS.cbsCst, s.cbsCst],
    [KEYS.ibsRate, String(s.ibsRate)],
    [KEYS.ibsClass, s.ibsClass],
    [KEYS.isEnabled, String(s.isEnabled)],
    [KEYS.isRate, String(s.isRate)],
    [KEYS.icmsRate, String(s.icmsRate)],
    [KEYS.pisRate, String(s.pisRate)],
    [KEYS.cofinsRate, String(s.cofinsRate)],
  ];
  for (const [key, value] of entries) {
    const { data: existing } = await supabase.from('configurations').select('id').eq('key', key).maybeSingle();
    if (existing) await supabase.from('configurations').update({ value }).eq('key', key);
    else await supabase.from('configurations').insert({ key, value });
  }
}

export function regimeModel(year: number): { key: string; label: string; description: string } {
  if (year <= 2025) {
    return {
      key: 'atual',
      label: 'Modelo atual',
      description: 'ICMS, PIS e COFINS. CBS, IBS e IS permanecem apenas informativos.',
    };
  }
  if (year === 2026) {
    return {
      key: 'transicao',
      label: 'Transição 2026',
      description: 'Alíquotas de teste de CBS (0,9%) e IBS (0,1%), convivendo com o modelo atual.',
    };
  }
  if (year === 2027) {
    return {
      key: 'hibrido',
      label: 'Híbrido 2027',
      description: 'CBS em vigor e IBS em transição, com redução gradual de ICMS, PIS e COFINS.',
    };
  }
  return {
    key: 'novo',
    label: `Novo modelo ${year}`,
    description: 'CBS e IBS em vigor, com IS para produtos seletivos.',
  };
}

export interface TaxableProduct {
  tax_benefit?: string | null;
  cbs_rate?: number | null;
  ibs_rate?: number | null;
  is_rate?: number | null;
}

export interface ItemTax {
  cbsRate: number;
  cbsValue: number;
  ibsRate: number;
  ibsValue: number;
  isRate: number;
  isValue: number;
}

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export function effectiveRates(product: TaxableProduct, settings: TaxSettings) {
  const benefit = (product.tax_benefit || 'integral') as TaxBenefit;
  const baseCbs = Number(product.cbs_rate) || 0;
  const baseIbs = Number(product.ibs_rate) || 0;
  let cbs = baseCbs;
  let ibs = baseIbs;
  if (benefit === 'reducao60') { cbs = baseCbs * 0.4; ibs = baseIbs * 0.4; }
  if (benefit === 'zero' || benefit === 'isento') { cbs = 0; ibs = 0; }
  const isRate = settings.isEnabled && (benefit === 'seletivo' || Number(product.is_rate) > 0)
    ? (Number(product.is_rate) || settings.isRate)
    : 0;
  return { cbs, ibs, isRate };
}

export function calcItemTax(total: number, product: TaxableProduct, settings: TaxSettings): ItemTax {
  const base = Math.max(0, Number(total) || 0);
  const { cbs, ibs, isRate } = effectiveRates(product, settings);
  return {
    cbsRate: round2(cbs),
    cbsValue: round2(base * cbs / 100),
    ibsRate: round2(ibs),
    ibsValue: round2(base * ibs / 100),
    isRate: round2(isRate),
    isValue: round2(base * isRate / 100),
  };
}

export function calcCurrentModel(total: number, settings: TaxSettings) {
  const base = Math.max(0, Number(total) || 0);
  const icms = round2(base * settings.icmsRate / 100);
  const pis = round2(base * settings.pisRate / 100);
  const cofins = round2(base * settings.cofinsRate / 100);
  return { icms, pis, cofins, total: round2(icms + pis + cofins) };
}

export function summarizeTaxes(items: ItemTax[]) {
  return items.reduce(
    (acc, i) => ({
      cbs: round2(acc.cbs + i.cbsValue),
      ibs: round2(acc.ibs + i.ibsValue),
      is: round2(acc.is + i.isValue),
    }),
    { cbs: 0, ibs: 0, is: 0 },
  );
}

export const fmtBRL = (v: number) => `R$ ${(Number(v) || 0).toFixed(2)}`;
