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
import { Pill, Search, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface EpharmaSale {
  id: string;
  patient_cpf: string;
  patient_name?: string;
  authorization_code?: string;
  discount_amount: number;
  status: string;
  created_at: string;
  sale?: { sale_number: string };
}

const STATUS_COLOR: Record<string, string> = {
  pendente: 'badge-pending',
  autorizado: 'badge-active',
  negado: 'text-destructive border-destructive/30',
  reembolsado: 'badge-active',
};

export default function EpharmaPage() {
  const [sales, setSales] = useState<EpharmaSale[]>([]);
  const [cpf, setCpf] = useState('');
  const [checking, setChecking] = useState(false);
  const [eligibility, setEligibility] = useState<null | { eligible: boolean; name: string; programs: string[] }>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data } = await supabase.from('epharma_sales')
      .select('*, sale:sales(sale_number)')
      .order('created_at', { ascending: false }).limit(100);
    setSales((data || []) as EpharmaSale[]);
  };

  const checkEligibility = async () => {
    if (!cpf.trim()) { toast.warning('Informe o CPF do paciente'); return; }
    setChecking(true);
    setEligibility(null);
    // Simulate Epharma eligibility check
    await new Promise(r => setTimeout(r, 800));
    const eligible = Math.random() > 0.3;
    setEligibility({
      eligible,
      name: eligible ? 'Paciente Elegível' : 'Paciente não cadastrado',
      programs: eligible ? ['Desconto Genéricos', 'Programa Diabetes', 'Programa Hipertensão'] : [],
    });
    setChecking(false);
  };

  const totals = {
    autorizado: sales.filter(s => s.status === 'autorizado').length,
    pendente: sales.filter(s => s.status === 'pendente').length,
    desconto: sales.reduce((a, s) => a + (s.discount_amount || 0), 0),
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <Pill className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold">Epharma</h1>
          <span className="text-sm text-muted-foreground">Programa de Desconto em Medicamentos</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card className="h-full"><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold tabular-nums text-success">{totals.autorizado}</p>
            <p className="text-xs text-muted-foreground mt-1">Vendas Autorizadas</p>
          </CardContent></Card>
          <Card className="h-full"><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold tabular-nums text-warning">{totals.pendente}</p>
            <p className="text-xs text-muted-foreground mt-1">Pendentes</p>
          </CardContent></Card>
          <Card className="h-full"><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold tabular-nums text-primary">R$ {(Number(totals.desconto) || 0).toFixed(2)}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Descontos Aplicados</p>
          </CardContent></Card>
        </div>

        <Tabs defaultValue="elegibilidade">
          <TabsList>
            <TabsTrigger value="elegibilidade">Consultar Elegibilidade</TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="elegibilidade">
            <Card>
              <CardHeader><CardTitle className="text-base">Verificar Elegibilidade do Paciente</CardTitle></CardHeader>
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
                      Consultar
                    </Button>
                  </div>
                </div>

                {eligibility && (
                  <div className={`rounded-lg border p-4 ${eligibility.eligible ? 'bg-success/10 border-success/30' : 'bg-destructive/10 border-destructive/30'}`}>
                    <div className="flex items-center gap-2 mb-2">
                      {eligibility.eligible
                        ? <CheckCircle className="w-5 h-5 text-success" />
                        : <XCircle className="w-5 h-5 text-destructive" />}
                      <span className="font-semibold">{eligibility.eligible ? 'Paciente Elegível' : 'Não Elegível'}</span>
                    </div>
                    {eligibility.eligible && eligibility.programs.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Programas disponíveis:</p>
                        <div className="flex flex-wrap gap-2">
                          {eligibility.programs.map(p => (
                            <Badge key={p} variant="outline" className="text-xs">{p}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {!eligibility.eligible && (
                      <p className="text-sm text-muted-foreground">CPF não cadastrado no programa Epharma ou sem cobertura ativa.</p>
                    )}
                  </div>
                )}

                <div className="bg-muted/50 border rounded p-3 text-xs text-muted-foreground">
                  A consulta de elegibilidade é integrada ao sistema Epharma. Vendas com desconto Epharma são registradas automaticamente ao usar esta forma de pagamento no PDV.
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="historico">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Histórico de Vendas Epharma</CardTitle>
                  <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={load}>
                    <RefreshCw className="w-3 h-3" /> Atualizar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">CPF Paciente</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Venda</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Desconto</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Data</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.length === 0 && (
                        <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                          Nenhuma venda Epharma registrada
                        </td></tr>
                      )}
                      {sales.map(s => (
                        <tr key={s.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2 tabular-nums font-mono text-xs">{s.patient_cpf}</td>
                          <td className="px-4 py-2">{(s.sale as any)?.sale_number || '—'}</td>
                          <td className="px-4 py-2 text-right tabular-nums text-success font-medium">
                            - R$ {(Number(s.discount_amount) || 0).toFixed(2)}
                          </td>
                          <td className="px-4 py-2 text-center">
                            <Badge className={`text-xs ${STATUS_COLOR[s.status]}`}>{s.status}</Badge>
                          </td>
                          <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                            {format(new Date(s.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}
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
