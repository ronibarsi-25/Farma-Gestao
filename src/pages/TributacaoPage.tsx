import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Landmark, Percent, CalendarClock, FlaskConical, Save, Loader2,
  CheckCircle2, Info, Receipt, ShieldCheck,
} from 'lucide-react';
import {
  DEFAULT_TAX_SETTINGS, TAX_BENEFITS, TAX_MODULES, calcCurrentModel, calcItemTax,
  fmtBRL, loadTaxSettings, regimeModel, saveTaxSettings, summarizeTaxes,
  type TaxBenefit, type TaxSettings,
} from '@/lib/tax';

interface TaxTest {
  id: string;
  module: string;
  description?: string;
  sample_value: number;
  tax_benefit: string;
  cbs_rate: number;
  cbs_value: number;
  ibs_rate: number;
  ibs_value: number;
  is_rate: number;
  is_value: number;
  status: string;
  created_at: string;
}

const YEARS = [2025, 2026, 2027, 2028, 2029, 2030];

export default function TributacaoPage() {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<TaxSettings>(DEFAULT_TAX_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('cbs');

  const [simModule, setSimModule] = useState<string>(TAX_MODULES[0]);
  const [simValue, setSimValue] = useState('100');
  const [simBenefit, setSimBenefit] = useState<TaxBenefit>('integral');
  const [simResult, setSimResult] = useState<ReturnType<typeof calcItemTax> | null>(null);
  const [tests, setTests] = useState<TaxTest[]>([]);
  const [savingTest, setSavingTest] = useState(false);

  const load = async () => {
    setLoading(true);
    const s = await loadTaxSettings();
    setSettings(s);
    const { data } = await supabase.from('tax_module_tests').select('*').order('created_at', { ascending: false }).limit(20);
    setTests((data || []) as TaxTest[]);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const set = <K extends keyof TaxSettings,>(key: K, value: TaxSettings[K]) =>
    setSettings(s => ({ ...s, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      await saveTaxSettings(settings);
      toast.success('Configuração tributária salva');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao salvar configuração');
    } finally {
      setSaving(false);
    }
  };

  const model = regimeModel(settings.regimeYear);

  const simulate = () => {
    const value = Number(simValue) || 0;
    const result = calcItemTax(value, {
      tax_benefit: simBenefit,
      cbs_rate: settings.cbsRate,
      ibs_rate: settings.ibsRate,
      is_rate: settings.isRate,
    }, settings);
    setSimResult(result);
  };

  const saveTest = async () => {
    if (!simResult) { toast.error('Calcule a simulação antes de salvar'); return; }
    setSavingTest(true);
    const { error } = await supabase.from('tax_module_tests').insert({
      module: simModule,
      description: `Simulação de ${fmtBRL(Number(simValue) || 0)} — ${TAX_BENEFITS.find(b => b.value === simBenefit)?.label}`,
      sample_value: Number(simValue) || 0,
      tax_benefit: simBenefit,
      cbs_rate: simResult.cbsRate,
      cbs_value: simResult.cbsValue,
      ibs_rate: simResult.ibsRate,
      ibs_value: simResult.ibsValue,
      is_rate: simResult.isRate,
      is_value: simResult.isValue,
      status: 'aprovado',
      created_by: profile?.id || null,
    });
    if (error) toast.error(error.message);
    else {
      toast.success('Teste registrado no histórico');
      const { data } = await supabase.from('tax_module_tests').select('*').order('created_at', { ascending: false }).limit(20);
      setTests((data || []) as TaxTest[]);
    }
    setSavingTest(false);
  };

  const currentModel = calcCurrentModel(Number(simValue) || 0, settings);
  const newTotal = simResult ? simResult.cbsValue + simResult.ibsValue + simResult.isValue : 0;

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Landmark className="w-5 h-5 text-primary" />Tributação / Reforma 2027
            </h1>
            <p className="text-sm text-muted-foreground text-pretty">
              CBS, IBS, Imposto Seletivo e regime de transição aplicados ao PDV, pré-vendas e módulos fiscais.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="outline" className="gap-1"><ShieldCheck className="w-3 h-3" />{model.label}</Badge>
            <Button onClick={save} disabled={saving || loading} className="gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Salvar
            </Button>
          </div>
        </div>

        {loading ? (
          <Card><CardContent className="py-10 text-center text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando configuração...
          </CardContent></Card>
        ) : (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="cbs" className="gap-1"><Landmark className="w-3.5 h-3.5" />CBS</TabsTrigger>
              <TabsTrigger value="ibs" className="gap-1"><Receipt className="w-3.5 h-3.5" />IBS</TabsTrigger>
              <TabsTrigger value="is" className="gap-1"><Percent className="w-3.5 h-3.5" />Imposto Seletivo</TabsTrigger>
              <TabsTrigger value="regime" className="gap-1"><CalendarClock className="w-3.5 h-3.5" />Regime de Transição</TabsTrigger>
              <TabsTrigger value="simulacao" className="gap-1"><FlaskConical className="w-3.5 h-3.5" />Simulação por Módulo</TabsTrigger>
            </TabsList>

            <TabsContent value="cbs" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">CBS — Contribuição sobre Bens e Serviços</CardTitle>
                  <CardDescription>Tributo federal que substitui PIS e COFINS.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label>Alíquota padrão da empresa (%)</Label>
                      <Input type="number" step="0.01" value={settings.cbsRate}
                        onChange={e => set('cbsRate', Number(e.target.value))} />
                      <p className="text-xs text-muted-foreground">Ex.: 0,9% na transição de 2026 ou alíquota cheia configurável.</p>
                    </div>
                    <div className="space-y-1">
                      <Label>CST / CSOSN correspondente</Label>
                      <Input value={settings.cbsCst} onChange={e => set('cbsCst', e.target.value)} placeholder="01" />
                      <p className="text-xs text-muted-foreground">Código de situação tributária usado na emissão fiscal.</p>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3 text-sm flex gap-2">
                    <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-pretty">A alíquota cadastrada no produto tem prioridade. Quando o produto não possui alíquota própria, o cálculo usa este padrão da empresa.</span>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ibs" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">IBS — Imposto sobre Bens e Serviços</CardTitle>
                  <CardDescription>Tributo estadual/municipal que substitui o ICMS e o ISS.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label>Alíquota padrão da empresa (%)</Label>
                      <Input type="number" step="0.01" value={settings.ibsRate}
                        onChange={e => set('ibsRate', Number(e.target.value))} />
                      <p className="text-xs text-muted-foreground">Ex.: 0,1% na transição de 2026 ou alíquota cheia configurável.</p>
                    </div>
                    <div className="space-y-1">
                      <Label>Código de classificação tributária</Label>
                      <Input value={settings.ibsClass} onChange={e => set('ibsClass', e.target.value)} placeholder="000001" />
                      <p className="text-xs text-muted-foreground">cClassTrib padrão para os itens sem classificação própria.</p>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3 text-sm flex gap-2">
                    <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-pretty">O IBS é devido no destino da operação. O sistema usa a alíquota do produto e o código de classificação para preparar a NF-e/NFC-e.</span>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="is" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">IS — Imposto Seletivo</CardTitle>
                  <CardDescription>Incidência sobre produtos específicos, como bebidas açucaradas e cigarros.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <label className="flex items-center gap-2 cursor-pointer text-sm min-h-12">
                    <Checkbox checked={settings.isEnabled} onCheckedChange={v => set('isEnabled', !!v)} />
                    Habilitar Imposto Seletivo nesta empresa
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label>Alíquota específica de IS (%)</Label>
                      <Input type="number" step="0.01" value={settings.isRate}
                        onChange={e => set('isRate', Number(e.target.value))} disabled={!settings.isEnabled} />
                      <p className="text-xs text-muted-foreground">Aplicada aos produtos marcados como “Imposto Seletivo”.</p>
                    </div>
                    <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
                      <p className="font-medium text-foreground mb-1">Exemplos de aplicação</p>
                      <p>Padarias e mercados: refrigerantes, sucos açucarados e energéticos.</p>
                      <p>Farmácias: itens de perfumaria e higiene não classificados como medicamento.</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="regime" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Ano de vigência</CardTitle>
                    <CardDescription>Define o modelo aplicado nas novas vendas.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1">
                      <Label>Regime de transição</Label>
                      <Select value={String(settings.regimeYear)} onValueChange={v => set('regimeYear', Number(v))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {YEARS.map(y => <SelectItem key={y} value={String(y)}>{y} — {regimeModel(y).label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="rounded-lg border bg-primary/5 p-3">
                      <p className="text-sm font-medium">{model.label}</p>
                      <p className="text-xs text-muted-foreground text-pretty mt-1">{model.description}</p>
                    </div>
                    <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
                      Vendas já finalizadas não são recalculadas. A mudança vale para novas vendas e pré-vendas.
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Modelo atual (comparativo)</CardTitle>
                    <CardDescription>Usado no resumo “modelo atual vs. novos tributos”.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label>ICMS (%)</Label>
                        <Input type="number" step="0.01" value={settings.icmsRate}
                          onChange={e => set('icmsRate', Number(e.target.value))} />
                      </div>
                      <div className="space-y-1">
                        <Label>PIS (%)</Label>
                        <Input type="number" step="0.01" value={settings.pisRate}
                          onChange={e => set('pisRate', Number(e.target.value))} />
                      </div>
                      <div className="space-y-1">
                        <Label>COFINS (%)</Label>
                        <Input type="number" step="0.01" value={settings.cofinsRate}
                          onChange={e => set('cofinsRate', Number(e.target.value))} />
                      </div>
                    </div>
                    <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
                      Estimativa usada apenas para comparação gerencial no cupom e no detalhe da venda.
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="simulacao" className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Testar configuração</CardTitle>
                    <CardDescription>Simule a tributação em cada módulo antes de operar.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1">
                      <Label>Módulo</Label>
                      <Select value={simModule} onValueChange={setSimModule}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {TAX_MODULES.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label>Valor do item (R$)</Label>
                      <Input type="number" step="0.01" value={simValue} onChange={e => setSimValue(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <Label>Classificação tributária</Label>
                      <Select value={simBenefit} onValueChange={v => setSimBenefit(v as TaxBenefit)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {TAX_BENEFITS.map(b => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button onClick={simulate} className="w-full gap-2"><FlaskConical className="w-4 h-4" />Calcular simulação</Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Resultado</CardTitle>
                    <CardDescription>{model.label} — {simModule}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {!simResult ? (
                      <p className="text-sm text-muted-foreground py-6 text-center">Informe os dados e calcule para ver o resultado.</p>
                    ) : (
                      <>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between"><span className="text-muted-foreground">CBS ({simResult.cbsRate.toFixed(2)}%)</span><span>{fmtBRL(simResult.cbsValue)}</span></div>
                          <div className="flex justify-between"><span className="text-muted-foreground">IBS ({simResult.ibsRate.toFixed(2)}%)</span><span>{fmtBRL(simResult.ibsValue)}</span></div>
                          <div className="flex justify-between"><span className="text-muted-foreground">IS ({simResult.isRate.toFixed(2)}%)</span><span>{fmtBRL(simResult.isValue)}</span></div>
                          <div className="flex justify-between font-bold border-t pt-2"><span>Novos tributos</span><span>{fmtBRL(newTotal)}</span></div>
                        </div>
                        <div className="rounded-lg border bg-muted/40 p-3 text-xs space-y-1">
                          <div className="flex justify-between"><span>Modelo atual (ICMS+PIS+COFINS)</span><span>{fmtBRL(currentModel.total)}</span></div>
                          <div className="flex justify-between"><span>Diferença estimada</span><span>{fmtBRL(newTotal - currentModel.total)}</span></div>
                        </div>
                        <Button variant="outline" className="w-full gap-2" onClick={saveTest} disabled={savingTest}>
                          {savingTest ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                          Registrar teste no histórico
                        </Button>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card className="mt-4">
                <CardHeader>
                  <CardTitle className="text-base">Histórico de testes</CardTitle>
                  <CardDescription>Últimas simulações registradas por módulo.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">Módulo</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Classificação</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Valor</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">CBS</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">IBS</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">IS</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Data</th>
                      </tr></thead>
                      <tbody>
                        {tests.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhum teste registrado</td></tr>}
                        {tests.map(t => (
                          <tr key={t.id} className="border-t">
                            <td className="px-4 py-2 font-medium whitespace-nowrap">{t.module}</td>
                            <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{TAX_BENEFITS.find(b => b.value === t.tax_benefit)?.label || t.tax_benefit}</td>
                            <td className="px-4 py-2 text-right whitespace-nowrap">{fmtBRL(t.sample_value)}</td>
                            <td className="px-4 py-2 text-right whitespace-nowrap">{fmtBRL(t.cbs_value)}</td>
                            <td className="px-4 py-2 text-right whitespace-nowrap">{fmtBRL(t.ibs_value)}</td>
                            <td className="px-4 py-2 text-right whitespace-nowrap">{fmtBRL(t.is_value)}</td>
                            <td className="px-4 py-2 text-muted-foreground text-xs whitespace-nowrap">{new Date(t.created_at).toLocaleString('pt-BR')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </MainLayout>
  );
}
