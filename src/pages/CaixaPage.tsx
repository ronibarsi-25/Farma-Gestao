import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import {
  LockOpen, Lock, BarChart3, DollarSign, CreditCard,
  Smartphone, Banknote, Activity, Star, RefreshCw
} from 'lucide-react';

interface CashRegister {
  id: string;
  operator_id: string;
  opened_at: string;
  closed_at?: string;
  opening_amount: number;
  expected_cash: number;
  expected_card_credit: number;
  expected_card_debit: number;
  expected_pix: number;
  expected_convenio: number;
  expected_cashback: number;
  informed_cash?: number;
  informed_card_credit?: number;
  informed_card_debit?: number;
  informed_pix?: number;
  informed_convenio?: number;
  informed_cashback?: number;
  difference?: number;
  notes?: string;
  status: 'open' | 'closed';
}

const paymentLabels: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  cash: { label: 'Dinheiro', icon: DollarSign },
  card_credit: { label: 'Cartão Crédito', icon: CreditCard },
  card_debit: { label: 'Cartão Débito', icon: CreditCard },
  pix: { label: 'PIX', icon: Smartphone },
  convenio: { label: 'Convênio', icon: Activity },
  cashback: { label: 'Cashback/Pontos', icon: Star },
};

export default function CaixaPage() {
  const { user } = useAuth();
  const [openRegister, setOpenRegister] = useState<CashRegister | null>(null);
  const [history, setHistory] = useState<CashRegister[]>([]);
  const [loading, setLoading] = useState(false);
  const [showOpenDialog, setShowOpenDialog] = useState(false);
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState<CashRegister | null>(null);
  const [openingAmount, setOpeningAmount] = useState('');
  const [closeNotes, setCloseNotes] = useState('');
  const [informed, setInformed] = useState({
    cash: '', card_credit: '', card_debit: '', pix: '', convenio: '', cashback: ''
  });

  const load = async () => {
    if (!user) return;
    // Caixa aberto do operador
    const { data: open } = await supabase
      .from('cash_registers')
      .select('*')
      .eq('operator_id', user.id)
      .eq('status', 'open')
      .maybeSingle();
    setOpenRegister(open || null);

    // Histórico
    const { data: hist } = await supabase
      .from('cash_registers')
      .select('*')
      .order('opened_at', { ascending: false })
      .limit(30);
    setHistory(hist || []);
  };

  useEffect(() => { load(); }, [user]);

  // Calcula totais esperados consultando vendas do dia
  const calcExpected = async (registerId: string) => {
    const { data: sales } = await supabase
      .from('sales')
      .select('payment_method, total')
      .eq('status', 'concluida')
      .gte('created_at', new Date().toISOString().split('T')[0]);

    const totals = {
      expected_cash: 0,
      expected_card_credit: 0,
      expected_card_debit: 0,
      expected_pix: 0,
      expected_convenio: 0,
      expected_cashback: 0,
    };

    for (const s of sales || []) {
      if (s.payment_method === 'dinheiro') totals.expected_cash += s.total;
      else if (s.payment_method === 'cartao_credito') totals.expected_card_credit += s.total;
      else if (s.payment_method === 'cartao_debito') totals.expected_card_debit += s.total;
      else if (s.payment_method === 'pix') totals.expected_pix += s.total;
      else if (s.payment_method === 'convenio') totals.expected_convenio += s.total;
      else if (s.payment_method === 'cashback' || s.payment_method === 'pontos') totals.expected_cashback += s.total;
    }

    await supabase.from('cash_registers').update(totals).eq('id', registerId);
    return totals;
  };

  const handleOpen = async () => {
    const amount = parseFloat(openingAmount);
    if (isNaN(amount) || amount < 0) { toast.error('Informe o valor inicial do caixa'); return; }
    setLoading(true);
    const { error } = await supabase.from('cash_registers').insert({
      operator_id: user!.id,
      opening_amount: amount,
      status: 'open',
    });
    if (error) { toast.error(error.message); } else {
      toast.success('Caixa aberto com sucesso!');
      setShowOpenDialog(false);
      setOpeningAmount('');
      load();
    }
    setLoading(false);
  };

  const handleClose = async () => {
    if (!openRegister) return;
    setLoading(true);

    const expected = await calcExpected(openRegister.id);

    const inf = {
      informed_cash: parseFloat(informed.cash) || 0,
      informed_card_credit: parseFloat(informed.card_credit) || 0,
      informed_card_debit: parseFloat(informed.card_debit) || 0,
      informed_pix: parseFloat(informed.pix) || 0,
      informed_convenio: parseFloat(informed.convenio) || 0,
      informed_cashback: parseFloat(informed.cashback) || 0,
    };

    const totalExpected = Object.values(expected).reduce((a, b) => a + b, 0) + openRegister.opening_amount;
    const totalInformed = Object.values(inf).reduce((a, b) => a + b, 0);
    const difference = totalInformed - totalExpected;

    const { error } = await supabase.from('cash_registers').update({
      ...expected,
      ...inf,
      difference,
      notes: closeNotes,
      closed_at: new Date().toISOString(),
      status: 'closed',
    }).eq('id', openRegister.id);

    if (error) { toast.error(error.message); } else {
      toast.success('Caixa fechado!');
      setShowCloseDialog(false);
      setInformed({ cash: '', card_credit: '', card_debit: '', pix: '', convenio: '', cashback: '' });
      setCloseNotes('');
      load();
    }
    setLoading(false);
  };

  const openCloseDialog = async () => {
    if (!openRegister) return;
    // Pré-calcula esperados
    const expected = await calcExpected(openRegister.id);
    setOpenRegister(prev => prev ? { ...prev, ...expected } : prev);
    setShowCloseDialog(true);
  };

  const formatCurrency = (v?: number) => `R$ ${(v || 0).toFixed(2)}`;
  const diffColor = (d?: number) => {
    if (!d) return 'text-muted-foreground';
    return d > 0 ? 'text-success font-semibold' : d < 0 ? 'text-destructive font-semibold' : 'text-muted-foreground';
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Banknote className="w-5 h-5 text-primary" /> Gestão de Caixa
          </h1>
          {!openRegister ? (
            <Button onClick={() => setShowOpenDialog(true)} className="gap-2">
              <LockOpen className="w-4 h-4" /> Abrir Caixa
            </Button>
          ) : (
            <Button variant="destructive" onClick={openCloseDialog} className="gap-2">
              <Lock className="w-4 h-4" /> Fechar Caixa
            </Button>
          )}
        </div>

        {/* Status atual */}
        {openRegister ? (
          <Card className="border-success/40 bg-success/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-success/15 flex items-center justify-center">
                  <LockOpen className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="font-semibold text-success">Caixa Aberto</p>
                  <p className="text-sm text-muted-foreground">
                    Aberto em {new Date(openRegister.opened_at).toLocaleString('pt-BR')} &bull; Fundo: {formatCurrency(openRegister.opening_amount)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-muted">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                  <Lock className="w-5 h-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">Caixa Fechado</p>
                  <p className="text-sm text-muted-foreground">Abra o caixa para iniciar as operações do dia</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="historico">
          <TabsList>
            <TabsTrigger value="historico"><BarChart3 className="w-4 h-4 mr-1" />Histórico de Caixas</TabsTrigger>
          </TabsList>
          <TabsContent value="historico" className="mt-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Últimos Fechamentos</CardTitle></CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">Abertura</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Fechamento</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Fundo Inicial</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Total Informado</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Diferença</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                        <th className="px-4 py-2 whitespace-nowrap"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.length === 0 && (
                        <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhum registro encontrado</td></tr>
                      )}
                      {history.map(r => {
                        const totalInformed = (r.informed_cash || 0) + (r.informed_card_credit || 0) + (r.informed_card_debit || 0) + (r.informed_pix || 0) + (r.informed_convenio || 0) + (r.informed_cashback || 0);
                        return (
                          <tr key={r.id} className="border-t hover:bg-muted/50">
                            <td className="px-4 py-2 whitespace-nowrap">{new Date(r.opened_at).toLocaleString('pt-BR')}</td>
                            <td className="px-4 py-2 whitespace-nowrap text-muted-foreground">{r.closed_at ? new Date(r.closed_at).toLocaleString('pt-BR') : '-'}</td>
                            <td className="px-4 py-2 text-right">{formatCurrency(r.opening_amount)}</td>
                            <td className="px-4 py-2 text-right">{r.status === 'closed' ? formatCurrency(totalInformed) : '-'}</td>
                            <td className={`px-4 py-2 text-right ${diffColor(r.difference)}`}>
                              {r.status === 'closed' ? (r.difference !== undefined ? `${r.difference >= 0 ? '+' : ''}${formatCurrency(r.difference)}` : '-') : '-'}
                            </td>
                            <td className="px-4 py-2 text-center">
                              {r.status === 'open'
                                ? <Badge className="badge-active text-xs">Aberto</Badge>
                                : <Badge variant="secondary" className="text-xs">Fechado</Badge>}
                            </td>
                            <td className="px-4 py-2">
                              {r.status === 'closed' && (
                                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setShowDetailDialog(r)}>
                                  <BarChart3 className="w-3 h-3 mr-1" />Ver
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialog: Abertura de Caixa */}
      <Dialog open={showOpenDialog} onOpenChange={setShowOpenDialog}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><LockOpen className="w-4 h-4" />Abrir Caixa</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Informe o valor do fundo de caixa (troco inicial em dinheiro).</p>
            <div className="space-y-1">
              <Label>Valor Inicial (R$) *</Label>
              <Input type="number" step="0.01" placeholder="0,00" value={openingAmount} onChange={e => setOpeningAmount(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setShowOpenDialog(false)}>Cancelar</Button>
            <Button onClick={handleOpen} disabled={loading}>{loading ? 'Abrindo...' : 'Abrir Caixa'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Fechamento de Caixa */}
      <Dialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Lock className="w-4 h-4" />Fechar Caixa — Conferência</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Informe os valores contados para cada forma de pagamento.</p>

            <div className="space-y-3">
              {(Object.entries(paymentLabels) as [keyof typeof informed, typeof paymentLabels[string]][]).map(([key, { label, icon: Icon }]) => {
                const expectedKey = `expected_${key}` as keyof CashRegister;
                const expected = (openRegister?.[expectedKey] as number) || 0;
                return (
                  <div key={key} className="grid grid-cols-3 items-center gap-3">
                    <Label className="flex items-center gap-1 text-xs col-span-1">
                      <Icon className="w-3.5 h-3.5 text-muted-foreground" />{label}
                    </Label>
                    <div className="text-sm text-muted-foreground text-right">
                      Esperado: <span className="font-medium text-foreground">{formatCurrency(expected)}</span>
                    </div>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0,00"
                      value={informed[key]}
                      onChange={e => setInformed(prev => ({ ...prev, [key]: e.target.value }))}
                    />
                  </div>
                );
              })}
            </div>

            <div className="space-y-1">
              <Label>Observações</Label>
              <Input placeholder="Diferenças ou ocorrências..." value={closeNotes} onChange={e => setCloseNotes(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setShowCloseDialog(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleClose} disabled={loading}>{loading ? 'Fechando...' : 'Confirmar Fechamento'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Detalhes do caixa */}
      {showDetailDialog && (
        <Dialog open onOpenChange={() => setShowDetailDialog(null)}>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Conferência de Caixa — {new Date(showDetailDialog.opened_at).toLocaleDateString('pt-BR')}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-muted-foreground">Abertura:</div>
                <div>{new Date(showDetailDialog.opened_at).toLocaleString('pt-BR')}</div>
                <div className="text-muted-foreground">Fechamento:</div>
                <div>{showDetailDialog.closed_at ? new Date(showDetailDialog.closed_at).toLocaleString('pt-BR') : '-'}</div>
                <div className="text-muted-foreground">Fundo Inicial:</div>
                <div className="font-medium">{formatCurrency(showDetailDialog.opening_amount)}</div>
              </div>

              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted text-muted-foreground text-xs">
                      <th className="px-3 py-2 text-left">Forma</th>
                      <th className="px-3 py-2 text-right">Esperado</th>
                      <th className="px-3 py-2 text-right">Informado</th>
                      <th className="px-3 py-2 text-right">Diferença</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Object.entries(paymentLabels) as [string, typeof paymentLabels[string]][]).map(([key, { label, icon: Icon }]) => {
                      const exp = (showDetailDialog[`expected_${key}` as keyof CashRegister] as number) || 0;
                      const inf = (showDetailDialog[`informed_${key}` as keyof CashRegister] as number) || 0;
                      const diff = inf - exp;
                      return (
                        <tr key={key} className="border-t">
                          <td className="px-3 py-2 flex items-center gap-1.5">
                            <Icon className="w-3.5 h-3.5 text-muted-foreground" />{label}
                          </td>
                          <td className="px-3 py-2 text-right">{formatCurrency(exp)}</td>
                          <td className="px-3 py-2 text-right">{formatCurrency(inf)}</td>
                          <td className={`px-3 py-2 text-right ${diffColor(diff)}`}>
                            {diff >= 0 ? '+' : ''}{formatCurrency(diff)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-muted font-semibold text-sm border-t-2">
                      <td className="px-3 py-2">Total</td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(
                          (showDetailDialog.expected_cash || 0) + (showDetailDialog.expected_card_credit || 0) +
                          (showDetailDialog.expected_card_debit || 0) + (showDetailDialog.expected_pix || 0) +
                          (showDetailDialog.expected_convenio || 0) + (showDetailDialog.expected_cashback || 0)
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {formatCurrency(
                          (showDetailDialog.informed_cash || 0) + (showDetailDialog.informed_card_credit || 0) +
                          (showDetailDialog.informed_card_debit || 0) + (showDetailDialog.informed_pix || 0) +
                          (showDetailDialog.informed_convenio || 0) + (showDetailDialog.informed_cashback || 0)
                        )}
                      </td>
                      <td className={`px-3 py-2 text-right ${diffColor(showDetailDialog.difference)}`}>
                        {(showDetailDialog.difference || 0) >= 0 ? '+' : ''}{formatCurrency(showDetailDialog.difference)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {showDetailDialog.notes && (
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Observações</Label>
                  <p className="text-sm bg-muted rounded p-2">{showDetailDialog.notes}</p>
                </div>
              )}

              <div className="flex justify-end">
                <Button variant="outline" className="gap-2" onClick={() => window.print()}>
                  <RefreshCw className="w-4 h-4" />Imprimir Relatório
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </MainLayout>
  );
}
