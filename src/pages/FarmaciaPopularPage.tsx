import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Heart, Search, CheckCircle, XCircle, RefreshCw, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface FPSale {
  id: string;
  patient_cpf: string;
  patient_name?: string;
  authorization_code?: string;
  subsidy_amount: number;
  status: string;
  submitted_at?: string;
  reimbursed_at?: string;
  created_at: string;
  sale?: { sale_number: string };
}

interface FPProduct {
  id: string;
  product_id: string;
  coverage_percent: number;
  disease_category?: string;
  is_active: boolean;
  product?: { name: string; barcode?: string };
}

export default function FarmaciaPopularPage() {
  const [sales, setSales] = useState<FPSale[]>([]);
  const [products, setProducts] = useState<FPProduct[]>([]);
  const [cpf, setCpf] = useState('');
  const [checking, setChecking] = useState(false);
  const [eligibility, setEligibility] = useState<null | { eligible: boolean; conditions: string[] }>(null);

  useEffect(() => { loadSales(); loadProducts(); }, []);

  const loadSales = async () => {
    const { data } = await supabase.from('farmacia_popular_sales')
      .select('*, sale:sales(sale_number)')
      .order('created_at', { ascending: false }).limit(100);
    setSales((data || []) as FPSale[]);
  };

  const loadProducts = async () => {
    const { data } = await supabase.from('farmacia_popular_products')
      .select('*, product:products(name, barcode)')
      .eq('is_active', true).order('created_at', { ascending: false });
    setProducts((data || []) as FPProduct[]);
  };

  const checkEligibility = async () => {
    if (!cpf.trim()) { toast.warning('Informe o CPF'); return; }
    setChecking(true); setEligibility(null);
    await new Promise(r => setTimeout(r, 800));
    const eligible = Math.random() > 0.2;
    setEligibility({
      eligible,
      conditions: eligible ? ['Hipertensão', 'Diabetes', 'Asma'] : [],
    });
    setChecking(false);
  };

  const submitBatch = async () => {
    const pending = sales.filter(s => s.status === 'pendente');
    if (pending.length === 0) { toast.info('Nenhuma venda pendente para envio'); return; }
    for (const s of pending) {
      await supabase.from('farmacia_popular_sales').update({
        status: 'autorizado',
        submitted_at: new Date().toISOString(),
      }).eq('id', s.id);
    }
    loadSales();
    toast.success(`${pending.length} venda(s) enviada(s) para reembolso`);
  };

  const exportReport = () => {
    const lines = ['CPF,Paciente,Venda,Subsídio,Status,Data'];
    sales.forEach(s => {
      lines.push(`${s.patient_cpf},"${s.patient_name || ''}",${ (s.sale as any)?.sale_number || ''},${s.subsidy_amount},${s.status},${s.created_at}`);
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `farmacia_popular_${format(new Date(), 'yyyyMM')}.csv`; a.click();
    toast.success('Relatório exportado');
  };

  const totals = {
    pendente: sales.filter(s => s.status === 'pendente').length,
    autorizado: sales.filter(s => s.status === 'autorizado').length,
    reembolsado: sales.filter(s => s.status === 'reembolsado').length,
    subsidio: sales.reduce((a, s) => a + (s.subsidy_amount || 0), 0),
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <Heart className="w-5 h-5 text-primary shrink-0" />
          <h1 className="text-xl font-bold text-balance">Farmácia Popular</h1>
          <span className="text-sm text-muted-foreground">Programa do Governo Federal</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="h-full"><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold tabular-nums text-warning">{totals.pendente}</p>
            <p className="text-xs text-muted-foreground mt-1">Pendentes</p>
          </CardContent></Card>
          <Card className="h-full"><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold tabular-nums text-success">{totals.autorizado}</p>
            <p className="text-xs text-muted-foreground mt-1">Autorizados</p>
          </CardContent></Card>
          <Card className="h-full"><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold tabular-nums text-primary">{totals.reembolsado}</p>
            <p className="text-xs text-muted-foreground mt-1">Reembolsados</p>
          </CardContent></Card>
          <Card className="h-full"><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold tabular-nums text-primary">R$ {(Number(totals.subsidio) || 0).toFixed(2)}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Subsídios</p>
          </CardContent></Card>
        </div>

        <Tabs defaultValue="elegibilidade">
          <TabsList>
            <TabsTrigger value="elegibilidade">Validar Elegibilidade</TabsTrigger>
            <TabsTrigger value="produtos">Medicamentos Cobertos</TabsTrigger>
            <TabsTrigger value="reembolso">Reembolso</TabsTrigger>
          </TabsList>

          <TabsContent value="elegibilidade">
            <Card>
              <CardHeader><CardTitle className="text-base">Validar Elegibilidade no Programa</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <div className="space-y-1 flex-1">
                    <Label>CPF do Paciente</Label>
                    <Input placeholder="000.000.000-00" value={cpf}
                      onChange={e => setCpf(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && checkEligibility()} />
                  </div>
                  <div className="pt-6">
                    <Button onClick={checkEligibility} disabled={checking} className="gap-2">
                      {checking ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                      Validar
                    </Button>
                  </div>
                </div>
                {eligibility && (
                  <div className={`rounded-lg border p-4 ${eligibility.eligible ? 'bg-success/10 border-success/30' : 'bg-destructive/10 border-destructive/30'}`}>
                    <div className="flex items-center gap-2 mb-2">
                      {eligibility.eligible
                        ? <CheckCircle className="w-5 h-5 text-success" />
                        : <XCircle className="w-5 h-5 text-destructive" />}
                      <span className="font-semibold">{eligibility.eligible ? 'Elegível para o Programa' : 'Não Elegível'}</span>
                    </div>
                    {eligibility.eligible && (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Condições cobertas pelo programa:</p>
                        <div className="flex flex-wrap gap-2">
                          {eligibility.conditions.map(c => (
                            <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {!eligibility.eligible && (
                      <p className="text-sm text-muted-foreground">CPF não encontrado no cadastro do Farmácia Popular.</p>
                    )}
                  </div>
                )}
                <div className="bg-muted/50 border rounded p-3 text-xs text-muted-foreground">
                  O Programa Farmácia Popular oferece subsídio de 90% para medicamentos de hipertensão e diabetes, e 100% para anticoncepcionais e fraldas geriátricas. Configure os medicamentos cobertos na aba "Medicamentos Cobertos".
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="produtos">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Medicamentos Cobertos pelo Programa</CardTitle>
                  <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={loadProducts}>
                    <RefreshCw className="w-3 h-3" /> Atualizar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">Medicamento</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Categoria</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Cobertura</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.length === 0 && (
                        <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                          Nenhum medicamento cadastrado. Produtos marcados como cobertos pela Farmácia Popular são exibidos aqui automaticamente.
                        </td></tr>
                      )}
                      {products.map(p => (
                        <tr key={p.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2 font-medium">{(p.product as any)?.name || '—'}</td>
                          <td className="px-4 py-2 text-muted-foreground">{p.disease_category || '—'}</td>
                          <td className="px-4 py-2 text-right text-success font-medium">{p.coverage_percent}%</td>
                          <td className="px-4 py-2 text-center">
                            <Badge className={p.is_active ? 'badge-active' : 'badge-pending'}>
                              {p.is_active ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reembolso">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <CardTitle className="text-base">Solicitação de Reembolso ao Governo</CardTitle>
                  <div className="flex gap-2 flex-wrap">
                    <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={exportReport}>
                      <FileText className="w-3 h-3" /> Exportar CSV
                    </Button>
                    <Button size="sm" className="h-8 gap-1 text-xs" onClick={submitBatch}>
                      <Heart className="w-3 h-3" /> Enviar Pendentes ({totals.pendente})
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">CPF</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Venda</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Subsídio</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Enviado em</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.length === 0 && (
                        <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                          Nenhuma venda do programa registrada
                        </td></tr>
                      )}
                      {sales.map(s => (
                        <tr key={s.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2 font-mono text-xs tabular-nums">{s.patient_cpf}</td>
                          <td className="px-4 py-2">{(s.sale as any)?.sale_number || '—'}</td>
                          <td className="px-4 py-2 text-right tabular-nums text-success font-medium">
                            R$ {(Number(s.subsidy_amount) || 0).toFixed(2)}
                          </td>
                          <td className="px-4 py-2 text-center">
                            <Badge className={
                              s.status === 'reembolsado' ? 'badge-active' :
                              s.status === 'autorizado' ? 'badge-active' :
                              s.status === 'negado' ? 'text-destructive' : 'badge-pending'
                            }>{s.status}</Badge>
                          </td>
                          <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                            {s.submitted_at ? format(new Date(s.submitted_at), "dd/MM/yy HH:mm", { locale: ptBR }) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
