import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  Wallet, Lock, Unlock, Loader2, DollarSign, History,
  ShieldCheck, AlertTriangle, CheckCircle2,
} from 'lucide-react';

interface RegisterRow {
  id: string;
  operator_id?: string | null;
  opening_amount: number;
  expected_cash?: number | null;
  expected_card_credit?: number | null;
  expected_card_debit?: number | null;
  expected_pix?: number | null;
  expected_convenio?: number | null;
  expected_cashback?: number | null;
  informed_cash?: number | null;
  informed_card_credit?: number | null;
  informed_card_debit?: number | null;
  informed_pix?: number | null;
  informed_convenio?: number | null;
  informed_cashback?: number | null;
  difference?: number | null;
  notes?: string | null;
  status: string;
  opened_at: string;
  closed_at?: string | null;
  conference_status?: string | null;
  conference_notes?: string | null;
  conference_at?: string | null;
}

interface SaleRow { id: string; total: number; payment_method: string }

const METHODS = [
  { key: 'dinheiro', label: 'Dinheiro', exp: 'expected_cash', inf: 'informed_cash' },
  { key: 'cartao_credito', label: 'Cartão de Crédito', exp: 'expected_card_credit', inf: 'informed_card_credit' },
  { key: 'cartao_debito', label: 'Cartão de Débito', exp: 'expected_card_debit', inf: 'informed_card_debit' },
  { key: 'pix', label: 'PIX', exp: 'expected_pix', inf: 'informed_pix' },
  { key: 'convenio', label: 'Convênio', exp: 'expected_convenio', inf: 'informed_convenio' },
  { key: 'cashback', label: 'Cashback', exp: 'expected_cashback', inf: 'informed_cashback' },
] as const;

const money = (v: number | null | undefined) => `R$ ${(Number(v) || 0).toFixed(2)}`;
const num = (v: unknown) => Number(v) || 0;
const field = (r: RegisterRow, key: string) => num((r as unknown as Record<string, unknown>)[key]);

export default function CaixaPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [current, setCurrent] = useState<RegisterRow | null>(null);
  const [history, setHistory] = useState<RegisterRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [openingAmount, setOpeningAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const [closeOpen, setCloseOpen] = useState(false);
  const [closeExpected, setCloseExpected] = useState<Record<string, number>>({});
  const [closeInformed, setCloseInformed] = useState<Record<string, string>>({});
  const [closeNotes, setCloseNotes] = useState('');
  const [closeLoading, setCloseLoading] = useState(false);

  const [confOpen, setConfOpen] = useState(false);
  const [confRegister, setConfRegister] = useState<RegisterRow | null>(null);
  const [confInformed, setConfInformed] = useState<Record<string, string>>({});
  const [confNotes, setConfNotes] = useState('');
  const [confSaving, setConfSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [openRes, histRes, profRes] = await Promise.all([
        supabase.from('cash_registers').select('*').eq('status', 'open').order('opened_at', { ascending: false }).limit(1),
        supabase.from('cash_registers').select('*').eq('status', 'closed').order('closed_at', { ascending: false }).limit(60),
        supabase.from('profiles').select('id, full_name'),
      ]);
      setCurrent(((openRes.data || [])[0] as unknown as RegisterRow) || null);
      setHistory((histRes.data || []) as unknown as RegisterRow[]);
      const map: Record<string, string> = {};
      (profRes.data || []).forEach((p: { id: string; full_name: string }) => { map[p.id] = p.full_name; });
      setNames(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openRegister = async () => {
    setSaving(true);
    try {
      const { error } = await supabase.from('cash_registers').insert({
        opening_amount: Number(openingAmount) || 0,
        status: 'open',
        opened_at: new Date().toISOString(),
        operator_id: profile?.id || null,
        branch_id: profile?.branch_id || null,
      });
      if (error) { toast.error(error.message); return; }
      toast.success('Caixa aberto');
      setOpeningAmount('');
      load();
    } finally {
      setSaving(false);
    }
  };

  const openClose = async () => {
    if (!current) return;
    setCloseOpen(true);
    setCloseLoading(true);
    setCloseNotes('');
    try {
      const { data } = await supabase
        .from('sales')
        .select('id, total, payment_method')
        .gte('created_at', current.opened_at)
        .eq('status', 'concluida');
      const expected: Record<string, number> = {};
      ((data || []) as unknown as SaleRow[]).forEach(s => {
        const key = s.payment_method || 'outros';
        expected[key] = (expected[key] || 0) + num(s.total);
      });
      setCloseExpected(expected);
      const informed: Record<string, string> = {};
      METHODS.forEach(m => { informed[m.key] = (expected[m.key] || 0).toFixed(2); });
      setCloseInformed(informed);
    } finally {
      setCloseLoading(false);
    }
  };

  const confirmClose = async () => {
    if (!current) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        status: 'closed',
        closed_at: new Date().toISOString(),
        notes: closeNotes || null,
        conference_status: 'pendente',
      };
      let totalExp = 0;
      let totalInf = 0;
      METHODS.forEach(m => {
        const exp = closeExpected[m.key] || 0;
        const inf = Number(closeInformed[m.key]) || 0;
        payload[m.exp] = exp;
        payload[m.inf] = inf;
        totalExp += exp;
        totalInf += inf;
      });
      payload.difference = totalInf - totalExp;
      const { error } = await supabase.from('cash_registers').update(payload).eq('id', current.id);
      if (error) { toast.error(error.message); return; }
      toast.success('Caixa fechado');
      setCloseOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const openConference = (r: RegisterRow) => {
    setConfRegister(r);
    setConfOpen(true);
    const informed: Record<string, string> = {};
    METHODS.forEach(m => { informed[m.key] = field(r, m.inf).toFixed(2); });
    setConfInformed(informed);
    let notes = '';
    if (r.conference_notes) {
      try {
        const parsed = JSON.parse(r.conference_notes);
        notes = parsed?.notes || '';
      } catch {
        notes = r.conference_notes;
      }
    }
    setConfNotes(notes);
  };

  const confTotalExpected = confRegister ? METHODS.reduce((a, m) => a + field(confRegister, m.exp), 0) : 0;
  const confTotalInformed = METHODS.reduce((a, m) => a + (Number(confInformed[m.key]) || 0), 0);
  const confDiff = confTotalInformed - confTotalExpected;

  const saveConference = async (status: 'aprovado' | 'divergencia') => {
    if (!confRegister) return;
    setConfSaving(true);
    try {
      const payload: Record<string, unknown> = {
        conference_status: status,
        conference_by: profile?.id || null,
        conference_at: new Date().toISOString(),
      };
      let totalInf = 0;
      METHODS.forEach(m => {
        const inf = Number(confInformed[m.key]) || 0;
        payload[m.inf] = inf;
        totalInf += inf;
      });
      payload.difference = totalInf - confTotalExpected;
      payload.conference_notes = JSON.stringify({
        notes: confNotes,
        total_expected: confTotalExpected,
        total_informed: totalInf,
        difference: totalInf - confTotalExpected,
      });
      const { error } = await supabase.from('cash_registers').update(payload).eq('id', confRegister.id);
      if (error) { toast.error(error.message); return; }
      toast.success(status === 'aprovado' ? 'Conferência homologada' : 'Divergência registrada');
      setConfOpen(false);
      load();
    } finally {
      setConfSaving(false);
    }
  };

  const statusBadge = (s?: string | null) => {
    if (s === 'aprovado') return <Badge className="badge-active text-xs gap-1"><CheckCircle2 className="w-3 h-3" />Aprovado</Badge>;
    if (s === 'divergencia') return <Badge variant="destructive" className="text-xs gap-1"><AlertTriangle className="w-3 h-3" />Divergência</Badge>;
    return <Badge variant="secondary" className="text-xs">Pendente</Badge>;
  };

  const diffClass = (d: number) => d < 0 ? 'text-destructive' : d > 0 ? 'text-warning' : 'text-success';

  return (
    <MainLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2"><Wallet className="w-5 h-5 text-primary" />Controle de Caixa</h1>
          <p className="text-sm text-muted-foreground text-pretty">Abertura, fechamento e conferência administrativa por forma de pagamento.</p>
        </div>

        <Tabs defaultValue="atual">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="atual" className="gap-1.5"><Wallet className="w-3.5 h-3.5" />Caixa Atual</TabsTrigger>
            <TabsTrigger value="historico" className="gap-1.5"><History className="w-3.5 h-3.5" />Histórico</TabsTrigger>
            {isAdmin && <TabsTrigger value="conferencia" className="gap-1.5"><ShieldCheck className="w-3.5 h-3.5" />Conferência (Admin)</TabsTrigger>}
          </TabsList>

          <TabsContent value="atual" className="space-y-4 mt-4">
            {loading ? (
              <Card><CardContent className="py-10 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</CardContent></Card>
            ) : current ? (
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Unlock className="w-4 h-4 text-primary" />Caixa Aberto</CardTitle></CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Operador</span><span className="font-medium">{names[current.operator_id || ''] || '—'}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Abertura</span><span>{new Date(current.opened_at).toLocaleString('pt-BR')}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Valor inicial</span><span className="font-bold text-primary">{money(current.opening_amount)}</span></div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Lock className="w-4 h-4" />Fechamento</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground text-pretty">Informe os valores recebidos por forma de pagamento para fechar o caixa.</p>
                    <Button className="w-full gap-2" onClick={openClose}><Lock className="w-4 h-4" />Fechar Caixa</Button>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><DollarSign className="w-4 h-4 text-primary" />Abrir Caixa</CardTitle></CardHeader>
                <CardContent className="space-y-3 max-w-sm">
                  <div className="space-y-1"><Label>Valor inicial (R$)</Label><Input type="number" step="0.01" value={openingAmount} onChange={e => setOpeningAmount(e.target.value)} placeholder="0,00" /></div>
                  <Button className="w-full gap-2" onClick={openRegister} disabled={saving}>{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}Abrir Caixa</Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="historico" className="mt-4">
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">Operador</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Abertura</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Fechamento</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Inicial</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Esperado</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Informado</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Diferença</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Conferência</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
                      {!loading && history.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">Nenhum caixa fechado</td></tr>}
                      {history.map(r => {
                        const exp = METHODS.reduce((a, m) => a + field(r, m.exp), 0);
                        const inf = METHODS.reduce((a, m) => a + field(r, m.inf), 0);
                        const diff = num(r.difference);
                        return (
                          <tr key={r.id} className="border-t hover:bg-muted/50">
                            <td className="px-4 py-2">{names[r.operator_id || ''] || '—'}</td>
                            <td className="px-4 py-2 text-xs">{new Date(r.opened_at).toLocaleString('pt-BR')}</td>
                            <td className="px-4 py-2 text-xs">{r.closed_at ? new Date(r.closed_at).toLocaleString('pt-BR') : '—'}</td>
                            <td className="px-4 py-2 text-right">{money(r.opening_amount)}</td>
                            <td className="px-4 py-2 text-right">{money(exp)}</td>
                            <td className="px-4 py-2 text-right">{money(inf)}</td>
                            <td className={`px-4 py-2 text-right font-semibold ${diffClass(diff)}`}>{money(diff)}</td>
                            <td className="px-4 py-2 text-center">{statusBadge(r.conference_status)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {isAdmin && (
            <TabsContent value="conferencia" className="mt-4 space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" />Conferência de Caixa</CardTitle>
                  <p className="text-xs text-muted-foreground text-pretty">Compare os valores esperados com os informados por forma de pagamento e homologue o fechamento.</p>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted text-muted-foreground text-xs">
                          <th className="px-4 py-2 text-left whitespace-nowrap">Operador</th>
                          <th className="px-4 py-2 text-left whitespace-nowrap">Fechamento</th>
                          <th className="px-4 py-2 text-right whitespace-nowrap">Esperado</th>
                          <th className="px-4 py-2 text-right whitespace-nowrap">Informado</th>
                          <th className="px-4 py-2 text-right whitespace-nowrap">Diferença</th>
                          <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                          <th className="px-4 py-2 whitespace-nowrap"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
                        {!loading && history.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhum caixa fechado para conferir</td></tr>}
                        {history.map(r => {
                          const exp = METHODS.reduce((a, m) => a + field(r, m.exp), 0);
                          const inf = METHODS.reduce((a, m) => a + field(r, m.inf), 0);
                          const diff = num(r.difference);
                          return (
                            <tr key={r.id} className="border-t hover:bg-muted/50">
                              <td className="px-4 py-2">{names[r.operator_id || ''] || '—'}</td>
                              <td className="px-4 py-2 text-xs">{r.closed_at ? new Date(r.closed_at).toLocaleString('pt-BR') : '—'}</td>
                              <td className="px-4 py-2 text-right">{money(exp)}</td>
                              <td className="px-4 py-2 text-right">{money(inf)}</td>
                              <td className={`px-4 py-2 text-right font-semibold ${diffClass(diff)}`}>{money(diff)}</td>
                              <td className="px-4 py-2 text-center">{statusBadge(r.conference_status)}</td>
                              <td className="px-4 py-2 text-right">
                                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openConference(r)}>
                                  <ShieldCheck className="w-3.5 h-3.5" />Conferir
                                </Button>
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
          )}
        </Tabs>
      </div>

      {/* Fechamento de caixa */}
      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Lock className="w-4 h-4 text-primary" />Fechar Caixa</DialogTitle></DialogHeader>
          {closeLoading ? (
            <div className="py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Calculando valores esperados...</div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted text-muted-foreground text-xs">
                      <th className="px-3 py-2 text-left whitespace-nowrap">Forma de Pagamento</th>
                      <th className="px-3 py-2 text-right whitespace-nowrap">Esperado</th>
                      <th className="px-3 py-2 text-right whitespace-nowrap">Informado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {METHODS.map(m => (
                      <tr key={m.key} className="border-t">
                        <td className="px-3 py-2 whitespace-nowrap">{m.label}</td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">{money(closeExpected[m.key])}</td>
                        <td className="px-3 py-2 text-right">
                          <Input type="number" step="0.01" className="h-8 w-28 ml-auto text-right"
                            value={closeInformed[m.key] ?? ''}
                            onChange={e => setCloseInformed(prev => ({ ...prev, [m.key]: e.target.value }))} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-1"><Label>Observações</Label><Input value={closeNotes} onChange={e => setCloseNotes(e.target.value)} placeholder="Opcional" /></div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setCloseOpen(false)}>Cancelar</Button>
                <Button onClick={confirmClose} disabled={saving} className="gap-1.5">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}Confirmar Fechamento
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Conferência administrativa */}
      <Dialog open={confOpen} onOpenChange={setConfOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" />Conferência de Caixa</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-md border p-2"><p className="text-xs text-muted-foreground">Operador</p><p className="font-medium">{names[confRegister?.operator_id || ''] || '—'}</p></div>
              <div className="rounded-md border p-2"><p className="text-xs text-muted-foreground">Fechamento</p><p className="font-medium">{confRegister?.closed_at ? new Date(confRegister.closed_at).toLocaleString('pt-BR') : '—'}</p></div>
            </div>

            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-3 py-2 text-left whitespace-nowrap">Forma de Pagamento</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Esperado</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Informado</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Diferença</th>
                  </tr>
                </thead>
                <tbody>
                  {METHODS.map(m => {
                    const exp = confRegister ? field(confRegister, m.exp) : 0;
                    const inf = Number(confInformed[m.key]) || 0;
                    const d = inf - exp;
                    return (
                      <tr key={m.key} className="border-t">
                        <td className="px-3 py-2 whitespace-nowrap">{m.label}</td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">{money(exp)}</td>
                        <td className="px-3 py-2 text-right">
                          <Input type="number" step="0.01" className="h-8 w-28 ml-auto text-right"
                            value={confInformed[m.key] ?? ''}
                            onChange={e => setConfInformed(prev => ({ ...prev, [m.key]: e.target.value }))} />
                        </td>
                        <td className={`px-3 py-2 text-right font-semibold whitespace-nowrap ${diffClass(d)}`}>{money(d)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t bg-muted/50 font-semibold">
                    <td className="px-3 py-2">Total</td>
                    <td className="px-3 py-2 text-right">{money(confTotalExpected)}</td>
                    <td className="px-3 py-2 text-right">{money(confTotalInformed)}</td>
                    <td className={`px-3 py-2 text-right ${diffClass(confDiff)}`}>{money(confDiff)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="space-y-1">
              <Label>Observações da conferência</Label>
              <Input value={confNotes} onChange={e => setConfNotes(e.target.value)} placeholder="Justificativa de divergências, se houver" />
            </div>

            <div className="flex flex-col md:flex-row justify-end gap-2">
              <Button variant="outline" onClick={() => setConfOpen(false)}>Cancelar</Button>
              <Button variant="destructive" className="gap-1.5" onClick={() => saveConference('divergencia')} disabled={confSaving}>
                <AlertTriangle className="w-4 h-4" />Registrar Divergência
              </Button>
              <Button className="gap-1.5" onClick={() => saveConference('aprovado')} disabled={confSaving}>
                {confSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}Homologar Conferência
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
