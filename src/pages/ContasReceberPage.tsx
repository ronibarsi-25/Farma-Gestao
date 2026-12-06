import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { TrendingUp, DollarSign, Search, Plus, FileText } from 'lucide-react';

interface AccountReceivable {
  id: string;
  sale_id?: string;
  client_id?: string;
  description?: string;
  installment_number: number;
  total_installments: number;
  amount: number;
  amount_paid: number;
  due_date: string;
  paid_at?: string;
  payment_method?: string;
  status: 'pending' | 'paid' | 'overdue' | 'partial';
  notes?: string;
  client?: { name: string; phone?: string };
}

const statusConfig = {
  pending: { label: 'Em Aberto', className: 'badge-pending' },
  partial: { label: 'Parcial', className: 'badge-low-stock' },
  overdue: { label: 'Vencido', className: 'badge-controlled' },
  paid: { label: 'Pago', className: 'badge-active' },
};

export default function ContasReceberPage() {
  const [items, setItems] = useState<AccountReceivable[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<AccountReceivable | null>(null);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('dinheiro');
  const [form, setForm] = useState({
    description: '', amount: '', due_date: '', installment_number: '1',
    total_installments: '1', notes: ''
  });

  const load = async () => {
    let q = supabase
      .from('accounts_receivable')
      .select('*, client:clients(name,phone)')
      .order('due_date');

    if (statusFilter !== 'all') q = q.eq('status', statusFilter);

    const { data } = await q.limit(100);

    // Atualiza status de vencidos automaticamente
    const today = new Date().toISOString().split('T')[0];
    const records = (data || []).map(r => ({
      ...r,
      status: r.status === 'pending' && r.due_date < today ? 'overdue' : r.status,
    })) as AccountReceivable[];

    const filtered = search
      ? records.filter(r => r.client?.name?.toLowerCase().includes(search.toLowerCase()) || r.description?.toLowerCase().includes(search.toLowerCase()))
      : records;

    setItems(filtered);
  };

  useEffect(() => { load(); }, [statusFilter, search]);

  const totals = {
    total: items.reduce((s, i) => s + i.amount, 0),
    received: items.reduce((s, i) => s + i.amount_paid, 0),
    pending: items.filter(i => i.status !== 'paid').reduce((s, i) => s + (i.amount - i.amount_paid), 0),
  };

  const handlePay = async () => {
    if (!selected) return;
    const value = parseFloat(payAmount);
    if (isNaN(value) || value <= 0) { toast.error('Informe um valor válido'); return; }
    setLoading(true);

    const newPaid = selected.amount_paid + value;
    const remaining = selected.amount - newPaid;
    const newStatus: AccountReceivable['status'] = remaining <= 0 ? 'paid' : 'partial';

    const { error } = await supabase.from('accounts_receivable').update({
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
    const { error } = await supabase.from('accounts_receivable').insert({
      description: form.description,
      amount: parseFloat(form.amount),
      due_date: form.due_date,
      installment_number: parseInt(form.installment_number),
      total_installments: parseInt(form.total_installments),
      notes: form.notes || null,
      status: 'pending',
    });
    if (error) { toast.error(error.message); } else {
      toast.success('Conta lançada!');
      setShowNewDialog(false);
      setForm({ description: '', amount: '', due_date: '', installment_number: '1', total_installments: '1', notes: '' });
      load();
    }
    setLoading(false);
  };

  const formatCurrency = (v: number) => `R$ ${(Number(v) || 0).toFixed(2)}`;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />Contas a Receber
          </h1>
          <Button onClick={() => setShowNewDialog(true)} className="gap-2">
            <Plus className="w-4 h-4" />Nova Conta
          </Button>
        </div>

        {/* Totalizadores */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Total Lançado', value: totals.total, color: 'text-foreground' },
            { label: 'Total Recebido', value: totals.received, color: 'text-success' },
            { label: 'A Receber', value: totals.pending, color: 'text-warning' },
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
            <Input placeholder="Buscar cliente ou descrição..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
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
          <CardHeader><CardTitle className="text-base">Parcelas e Lançamentos</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Cliente / Descrição</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Parcela</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Valor</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Recebido</th>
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
                        <td className="px-4 py-2">
                          <p className="font-medium">{r.client?.name || r.description || '-'}</p>
                          {r.client && <p className="text-xs text-muted-foreground">{r.description}</p>}
                        </td>
                        <td className="px-4 py-2 text-center text-muted-foreground">
                          {r.installment_number}/{r.total_installments}
                        </td>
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
                              <DollarSign className="w-3 h-3" />Receber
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

      {/* Dialog: Registrar recebimento */}
      {selected && (
        <Dialog open onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><DollarSign className="w-4 h-4" />Registrar Recebimento</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="bg-muted rounded p-3 text-sm space-y-1">
                <p><span className="text-muted-foreground">Cliente:</span> <strong>{selected.client?.name || '-'}</strong></p>
                <p><span className="text-muted-foreground">Descrição:</span> {selected.description || '-'}</p>
                <p><span className="text-muted-foreground">Saldo devedor:</span> <strong className="text-destructive">{formatCurrency(selected.amount - selected.amount_paid)}</strong></p>
              </div>
              <div className="space-y-1">
                <Label>Valor Recebido (R$) *</Label>
                <Input type="number" step="0.01" value={payAmount} onChange={e => setPayAmount(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Forma de Pagamento</Label>
                <Select value={payMethod} onValueChange={setPayMethod}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dinheiro">Dinheiro</SelectItem>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="cartao_debito">Cartão Débito</SelectItem>
                    <SelectItem value="cartao_credito">Cartão Crédito</SelectItem>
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
          <DialogHeader><DialogTitle className="flex items-center gap-2"><FileText className="w-4 h-4" />Novo Lançamento</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Descrição *</Label>
              <Input placeholder="Ex: Crediário venda #123" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Valor (R$) *</Label>
              <Input type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Vencimento *</Label>
              <Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Parcela nº</Label>
              <Input type="number" value={form.installment_number} onChange={e => setForm(f => ({ ...f, installment_number: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Total de Parcelas</Label>
              <Input type="number" value={form.total_installments} onChange={e => setForm(f => ({ ...f, total_installments: e.target.value }))} />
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
    </MainLayout>
  );
}
