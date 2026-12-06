import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { TrendingDown, DollarSign, Search, Plus, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';

interface AccountPayable {
  id: string;
  supplier_id?: string;
  description: string;
  category: 'fornecedor' | 'aluguel' | 'energia' | 'salario' | 'impostos' | 'outros';
  amount: number;
  amount_paid: number;
  due_date: string;
  paid_at?: string;
  payment_method?: string;
  status: 'pending' | 'paid' | 'overdue' | 'partial';
  notes?: string;
}

const categoryLabels: Record<string, string> = {
  fornecedor: 'Fornecedor', aluguel: 'Aluguel', energia: 'Energia',
  salario: 'Salário', impostos: 'Impostos', outros: 'Outros',
};

const statusConfig = {
  pending: { label: 'Em Aberto', className: 'badge-pending' },
  partial: { label: 'Parcial', className: 'badge-low-stock' },
  overdue: { label: 'Vencido', className: 'badge-controlled' },
  paid: { label: 'Pago', className: 'badge-active' },
};

export default function ContasPagarPage() {
  const [items, setItems] = useState<AccountPayable[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<AccountPayable | null>(null);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showFluxo, setShowFluxo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('dinheiro');
  const [form, setForm] = useState({
    description: '', category: 'outros', amount: '',
    due_date: '', notes: ''
  });

  // Fluxo de caixa
  const [fluxoEntradas, setFluxoEntradas] = useState(0);
  const [fluxoSaidas, setFluxoSaidas] = useState(0);

  const load = async () => {
    let q = supabase.from('accounts_payable').select('*').order('due_date');
    if (statusFilter !== 'all') q = q.eq('status', statusFilter);
    const { data } = await q.limit(100);

    const today = new Date().toISOString().split('T')[0];
    const records = (data || []).map(r => ({
      ...r,
      status: r.status === 'pending' && r.due_date < today ? 'overdue' : r.status,
    })) as AccountPayable[];

    const filtered = search
      ? records.filter(r => r.description.toLowerCase().includes(search.toLowerCase()))
      : records;

    setItems(filtered);
  };

  const loadFluxo = async () => {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    const start = startOfMonth.toISOString().split('T')[0];

    const [{ data: sales }, { data: payables }] = await Promise.all([
      supabase.from('sales').select('total').eq('status', 'concluida').gte('created_at', start),
      supabase.from('accounts_payable').select('amount_paid').eq('status', 'paid').gte('paid_at', start),
    ]);

    setFluxoEntradas((sales || []).reduce((s, r) => s + (r.total || 0), 0));
    setFluxoSaidas((payables || []).reduce((s, r) => s + (r.amount_paid || 0), 0));
  };

  useEffect(() => { load(); }, [statusFilter, search]);

  const totals = {
    total: items.reduce((s, i) => s + i.amount, 0),
    paid: items.reduce((s, i) => s + i.amount_paid, 0),
    pending: items.filter(i => i.status !== 'paid').reduce((s, i) => s + (i.amount - i.amount_paid), 0),
  };

  const handlePay = async () => {
    if (!selected) return;
    const value = parseFloat(payAmount);
    if (isNaN(value) || value <= 0) { toast.error('Informe um valor válido'); return; }
    setLoading(true);

    const newPaid = selected.amount_paid + value;
    const remaining = selected.amount - newPaid;
    const newStatus: AccountPayable['status'] = remaining <= 0 ? 'paid' : 'partial';

    const { error } = await supabase.from('accounts_payable').update({
      amount_paid: newPaid,
      status: newStatus,
      paid_at: newStatus === 'paid' ? new Date().toISOString().split('T')[0] : undefined,
      payment_method: payMethod,
    }).eq('id', selected.id);

    if (error) { toast.error(error.message); } else {
      toast.success('Pagamento registrado!');
      setSelected(null);
      setPayAmount('');
      load();
    }
    setLoading(false);
  };

  const handleNew = async () => {
    if (!form.description || !form.amount || !form.due_date) {
      toast.error('Preencha descrição, valor e vencimento');
      return;
    }
    setLoading(true);
    const { error } = await supabase.from('accounts_payable').insert({
      description: form.description,
      category: form.category,
      amount: parseFloat(form.amount),
      due_date: form.due_date,
      notes: form.notes || null,
      status: 'pending',
    });
    if (error) { toast.error(error.message); } else {
      toast.success('Conta lançada!');
      setShowNewDialog(false);
      setForm({ description: '', category: 'outros', amount: '', due_date: '', notes: '' });
      load();
    }
    setLoading(false);
  };

  const openFluxo = () => { loadFluxo(); setShowFluxo(true); };

  const formatCurrency = (v: number) => `R$ ${(Number(v) || 0).toFixed(2)}`;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-destructive" />Contas a Pagar
          </h1>
          <div className="flex gap-2">
            <Button variant="outline" onClick={openFluxo} className="gap-2">
              <ArrowUpCircle className="w-4 h-4" />Fluxo de Caixa
            </Button>
            <Button onClick={() => setShowNewDialog(true)} className="gap-2">
              <Plus className="w-4 h-4" />Nova Conta
            </Button>
          </div>
        </div>

        {/* Totalizadores */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Total Lançado', value: totals.total, color: 'text-foreground' },
            { label: 'Total Pago', value: totals.paid, color: 'text-success' },
            { label: 'A Pagar', value: totals.pending, color: 'text-destructive' },
          ].map(({ label, value, color }) => (
            <Card key={label}>
              <CardContent className="p-4 flex items-center gap-3">
                <DollarSign className={`w-8 h-8 ${color} opacity-80`} />
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className={`text-lg font-bold ${color}`}>{formatCurrency(value)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filtros */}
        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar descrição..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="pending">Em Aberto</SelectItem>
              <SelectItem value="overdue">Vencidos</SelectItem>
              <SelectItem value="partial">Parcial</SelectItem>
              <SelectItem value="paid">Pagos</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Lançamentos</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Descrição</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Categoria</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Valor</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Pago</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Saldo</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Vencimento</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                    <th className="px-4 py-2 whitespace-nowrap"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">Nenhum registro encontrado</td></tr>
                  )}
                  {items.map(r => {
                    const saldo = r.amount - r.amount_paid;
                    const s = statusConfig[r.status];
                    return (
                      <tr key={r.id} className={`border-t hover:bg-muted/50 ${r.status === 'overdue' ? 'bg-destructive/5' : ''}`}>
                        <td className="px-4 py-2 font-medium max-w-[180px] truncate">{r.description}</td>
                        <td className="px-4 py-2 text-muted-foreground text-xs">{categoryLabels[r.category]}</td>
                        <td className="px-4 py-2 text-right">{formatCurrency(r.amount)}</td>
                        <td className="px-4 py-2 text-right text-success">{formatCurrency(r.amount_paid)}</td>
                        <td className={`px-4 py-2 text-right font-medium ${saldo > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                          {formatCurrency(saldo)}
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-muted-foreground">
                          {new Date(r.due_date + 'T00:00:00').toLocaleDateString('pt-BR')}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <span className={s.className}>{s.label}</span>
                        </td>
                        <td className="px-4 py-2">
                          {r.status !== 'paid' && (
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs"
                              onClick={() => { setSelected(r); setPayAmount((Number(saldo) || 0).toFixed(2)); }}>
                              <DollarSign className="w-3 h-3" />Pagar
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
      </div>

      {/* Dialog: Registrar pagamento */}
      {selected && (
        <Dialog open onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><DollarSign className="w-4 h-4" />Registrar Pagamento</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="bg-muted rounded p-3 text-sm space-y-1">
                <p><span className="text-muted-foreground">Descrição:</span> <strong>{selected.description}</strong></p>
                <p><span className="text-muted-foreground">Saldo devedor:</span> <strong className="text-destructive">{formatCurrency(selected.amount - selected.amount_paid)}</strong></p>
              </div>
              <div className="space-y-1">
                <Label>Valor Pago (R$) *</Label>
                <Input type="number" step="0.01" value={payAmount} onChange={e => setPayAmount(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Forma de Pagamento</Label>
                <Select value={payMethod} onValueChange={setPayMethod}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dinheiro">Dinheiro</SelectItem>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="transferencia">Transferência</SelectItem>
                    <SelectItem value="cartao">Cartão</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <Button variant="outline" onClick={() => setSelected(null)}>Cancelar</Button>
              <Button onClick={handlePay} disabled={loading}>{loading ? 'Salvando...' : 'Confirmar'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog: Nova conta */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Plus className="w-4 h-4" />Nova Conta a Pagar</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Descrição *</Label>
              <Input placeholder="Ex: Aluguel mês 07/2026" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Categoria *</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(categoryLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Valor (R$) *</Label>
              <Input type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Vencimento *</Label>
              <Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Observações</Label>
              <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setShowNewDialog(false)}>Cancelar</Button>
            <Button onClick={handleNew} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Fluxo de Caixa */}
      <Dialog open={showFluxo} onOpenChange={setShowFluxo}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><ArrowUpCircle className="w-4 h-4" />Fluxo de Caixa — Mês Atual</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-success/10 rounded-lg">
              <div className="flex items-center gap-2">
                <ArrowUpCircle className="w-5 h-5 text-success" />
                <span className="text-sm font-medium">Entradas (Vendas)</span>
              </div>
              <span className="text-success font-bold">{formatCurrency(fluxoEntradas)}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-destructive/10 rounded-lg">
              <div className="flex items-center gap-2">
                <ArrowDownCircle className="w-5 h-5 text-destructive" />
                <span className="text-sm font-medium">Saídas (Pagamentos)</span>
              </div>
              <span className="text-destructive font-bold">{formatCurrency(fluxoSaidas)}</span>
            </div>
            <div className={`flex items-center justify-between p-3 rounded-lg ${fluxoEntradas - fluxoSaidas >= 0 ? 'bg-primary/10' : 'bg-destructive/10'}`}>
              <span className="text-sm font-semibold">Saldo Líquido</span>
              <span className={`text-lg font-bold ${fluxoEntradas - fluxoSaidas >= 0 ? 'text-primary' : 'text-destructive'}`}>
                {formatCurrency(fluxoEntradas - fluxoSaidas)}
              </span>
            </div>
          </div>
          <div className="flex justify-end mt-2">
            <Button variant="outline" onClick={() => setShowFluxo(false)}>Fechar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
