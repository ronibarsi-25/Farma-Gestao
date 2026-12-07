import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Loader2, Trash2, ShoppingCart, Truck, TrendingDown, Sparkles, PackageSearch } from 'lucide-react';

interface OrderRow {
  id: string;
  order_number: string;
  supplier_id?: string | null;
  status: string;
  total: number;
  ordered_at: string;
  notes?: string | null;
  created_at: string;
  supplier?: { name: string } | null;
  items?: { id: string; quantity: number; unit_cost: number; total: number; product?: { name: string } | null }[];
}

interface SupplierRow { id: string; name: string }
interface ProductRow { id: string; name: string; stock_quantity: number; min_stock: number; cost_price?: number | null }

interface DemandRow {
  product_id: string;
  name: string;
  sold: number;
  daily: number;
  stock: number;
  min_stock: number;
  suggested: number;
  unit_cost: number;
  selected: boolean;
}

const money = (v: number | null | undefined) => `R$ ${(Number(v) || 0).toFixed(2)}`;

const STATUS_LABEL: Record<string, string> = {
  pendente: 'Pendente',
  aprovado: 'Aprovado',
  recebido: 'Recebido',
  cancelado: 'Cancelado',
};

export default function PedidosCompraPage() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ supplier_id: '', notes: '' });
  const [items, setItems] = useState<{ product_id: string; quantity: number; unit_cost: number; total: number }[]>([]);

  const [demandOpen, setDemandOpen] = useState(false);
  const [demandLoading, setDemandLoading] = useState(false);
  const [demandDays, setDemandDays] = useState('30');
  const [coverageDays, setCoverageDays] = useState('30');
  const [demandRows, setDemandRows] = useState<DemandRow[]>([]);
  const [demandSupplier, setDemandSupplier] = useState('');
  const [demandSaving, setDemandSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [orderRes, supRes, prodRes] = await Promise.all([
        supabase.from('purchase_orders').select('*, supplier:suppliers(name), items:purchase_order_items(id, quantity, unit_cost, total, product:products(name))').order('created_at', { ascending: false }).limit(50),
        supabase.from('suppliers').select('id, name').eq('is_active', true).order('name'),
        supabase.from('products').select('id, name, stock_quantity, min_stock, cost_price').eq('is_active', true).order('name'),
      ]);
      setOrders((orderRes.data || []) as unknown as OrderRow[]);
      setSuppliers((supRes.data || []) as SupplierRow[]);
      setProducts((prodRes.data || []) as ProductRow[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setForm({ supplier_id: '', notes: '' });
    setItems([{ product_id: '', quantity: 1, unit_cost: 0, total: 0 }]);
    setOpen(true);
  };

  const addItem = () => setItems(prev => [...prev, { product_id: '', quantity: 1, unit_cost: 0, total: 0 }]);
  const removeItem = (idx: number) => setItems(prev => prev.filter((_, i) => i !== idx));
  const updateItem = (idx: number, patch: Partial<{ product_id: string; quantity: number; unit_cost: number }>) => {
    setItems(prev => prev.map((it, i) => {
      if (i !== idx) return it;
      const next = { ...it, ...patch };
      if (patch.product_id) {
        const p = products.find(x => x.id === patch.product_id);
        if (p) next.unit_cost = Number(p.cost_price) || 0;
      }
      next.total = (Number(next.quantity) || 0) * (Number(next.unit_cost) || 0);
      return next;
    }));
  };

  const total = items.reduce((a, i) => a + (Number(i.total) || 0), 0);

  const save = async () => {
    const valid = items.filter(i => i.product_id && i.quantity > 0);
    if (valid.length === 0) { toast.error('Adicione ao menos um item'); return; }
    if (!form.supplier_id) { toast.error('Selecione o fornecedor'); return; }
    setSaving(true);
    try {
      const { data: order, error } = await supabase.from('purchase_orders').insert({
        order_number: `PC-${Date.now().toString().slice(-6)}`,
        supplier_id: form.supplier_id,
        branch_id: profile?.branch_id || null,
        status: 'pendente',
        total,
        notes: form.notes || null,
        ordered_by: profile?.id || null,
      }).select().single();
      if (error || !order) { toast.error(error?.message || 'Erro ao criar pedido'); return; }
      const { error: itemErr } = await supabase.from('purchase_order_items').insert(valid.map(i => ({
        order_id: order.id, product_id: i.product_id, quantity: i.quantity, unit_cost: i.unit_cost, total: i.total,
      })));
      if (itemErr) { toast.error(itemErr.message); return; }
      toast.success('Pedido criado');
      setOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('purchase_orders').update({ status }).eq('id', id);
    if (error) toast.error(error.message);
    else { toast.success('Status atualizado'); load(); }
  };

  const openDemand = async () => {
    setDemandOpen(true);
    setDemandLoading(true);
    setDemandSupplier('');
    try {
      const days = Math.max(1, Number(demandDays) || 30);
      const start = new Date();
      start.setDate(start.getDate() - days);
      const { data: sales } = await supabase.from('sales').select('id').gte('created_at', start.toISOString()).eq('status', 'concluida');
      const saleIds = (sales || []).map((s: { id: string }) => s.id);
      let soldMap: Record<string, number> = {};
      if (saleIds.length > 0) {
        const { data: saleItems } = await supabase.from('sale_items').select('product_id, quantity').in('sale_id', saleIds);
        soldMap = (saleItems || []).reduce((acc: Record<string, number>, i: { product_id: string; quantity: number }) => {
          acc[i.product_id] = (acc[i.product_id] || 0) + (Number(i.quantity) || 0);
          return acc;
        }, {});
      }
      const coverage = Math.max(1, Number(coverageDays) || 30);
      const rows: DemandRow[] = products.map(p => {
        const sold = soldMap[p.id] || 0;
        const daily = sold / days;
        const stock = Number(p.stock_quantity) || 0;
        const min = Number(p.min_stock) || 0;
        const suggested = Math.max(0, Math.ceil(daily * coverage + min - stock));
        return {
          product_id: p.id, name: p.name, sold, daily, stock, min_stock: min,
          suggested, unit_cost: Number(p.cost_price) || 0, selected: suggested > 0,
        };
      }).filter(r => r.sold > 0 || r.stock < r.min_stock)
        .sort((a, b) => b.suggested - a.suggested);
      setDemandRows(rows);
    } finally {
      setDemandLoading(false);
    }
  };

  const demandTotal = demandRows.filter(r => r.selected).reduce((a, r) => a + r.suggested * r.unit_cost, 0);

  const generateDemandOrder = async () => {
    const selected = demandRows.filter(r => r.selected && r.suggested > 0);
    if (selected.length === 0) { toast.error('Selecione ao menos um produto'); return; }
    if (!demandSupplier) { toast.error('Selecione o fornecedor'); return; }
    setDemandSaving(true);
    try {
      const { data: order, error } = await supabase.from('purchase_orders').insert({
        order_number: `PC-${Date.now().toString().slice(-6)}`,
        supplier_id: demandSupplier,
        branch_id: profile?.branch_id || null,
        status: 'pendente',
        total: demandTotal,
        notes: `Pedido gerado por demanda (${demandDays} dias de histórico, cobertura de ${coverageDays} dias)`,
        ordered_by: profile?.id || null,
      }).select().single();
      if (error || !order) { toast.error(error?.message || 'Erro ao gerar pedido'); return; }
      const { error: itemErr } = await supabase.from('purchase_order_items').insert(selected.map(r => ({
        order_id: order.id, product_id: r.product_id, quantity: r.suggested, unit_cost: r.unit_cost, total: r.suggested * r.unit_cost,
      })));
      if (itemErr) { toast.error(itemErr.message); return; }
      toast.success(`Pedido gerado com ${selected.length} itens`);
      setDemandOpen(false);
      load();
    } finally {
      setDemandSaving(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-primary" />Pedidos de Compra</h1>
            <p className="text-sm text-muted-foreground text-pretty">Pedidos manuais e sugestão automática de faltas com base na demanda de vendas.</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" className="gap-1.5" onClick={openDemand}><Sparkles className="w-4 h-4" />Sugestão por Demanda</Button>
            <Button className="gap-1.5" onClick={openNew}><Plus className="w-4 h-4" />Novo Pedido</Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Pedido</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Fornecedor</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Itens</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Total</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Data</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                    <th className="px-4 py-2 whitespace-nowrap"></th>
                  </tr>
                </thead>
                <tbody>
                  {loading && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
                  {!loading && orders.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhum pedido cadastrado</td></tr>}
                  {orders.map(o => (
                    <tr key={o.id} className="border-t hover:bg-muted/50">
                      <td className="px-4 py-2 font-medium">{o.order_number}</td>
                      <td className="px-4 py-2">{o.supplier?.name || '—'}</td>
                      <td className="px-4 py-2 text-center">{o.items?.length || 0}</td>
                      <td className="px-4 py-2 text-right font-semibold">{money(o.total)}</td>
                      <td className="px-4 py-2 text-xs">{o.ordered_at ? new Date(o.ordered_at).toLocaleDateString('pt-BR') : '—'}</td>
                      <td className="px-4 py-2 text-center">
                        <Badge variant={o.status === 'recebido' ? 'default' : o.status === 'cancelado' ? 'destructive' : 'secondary'} className="text-xs">
                          {STATUS_LABEL[o.status] || o.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-right">
                        <Select value={o.status} onValueChange={v => updateStatus(o.id, v)}>
                          <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pendente">Pendente</SelectItem>
                            <SelectItem value="aprovado">Aprovado</SelectItem>
                            <SelectItem value="recebido">Recebido</SelectItem>
                            <SelectItem value="cancelado">Cancelado</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Novo pedido manual */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Novo Pedido de Compra</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Fornecedor *</Label>
              <Select value={form.supplier_id || 'none'} onValueChange={v => setForm(f => ({ ...f, supplier_id: v === 'none' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o fornecedor" /></SelectTrigger>
                <SelectContent><SelectItem value="none">Selecione o fornecedor</SelectItem>{suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Observações</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Itens</Label>
                <Button size="sm" variant="outline" className="gap-1" onClick={addItem}><Plus className="w-3.5 h-3.5" />Adicionar</Button>
              </div>
              {items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-12 md:col-span-5">
                    <Select value={it.product_id || 'none'} onValueChange={v => updateItem(idx, { product_id: v === 'none' ? '' : v })}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Produto" /></SelectTrigger>
                      <SelectContent><SelectItem value="none">Selecione</SelectItem>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-4 md:col-span-2"><Input type="number" min={1} className="h-9" value={it.quantity} onChange={e => updateItem(idx, { quantity: Number(e.target.value) })} /></div>
                  <div className="col-span-4 md:col-span-2"><Input type="number" step="0.01" className="h-9" value={it.unit_cost} onChange={e => updateItem(idx, { unit_cost: Number(e.target.value) })} /></div>
                  <div className="col-span-3 md:col-span-2 text-sm font-semibold text-right pb-2">{money(it.total)}</div>
                  <div className="col-span-1"><Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => removeItem(idx)}><Trash2 className="w-4 h-4 text-destructive" /></Button></div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t pt-3">
              <span className="text-sm text-muted-foreground">Total do pedido</span>
              <span className="text-lg font-bold text-primary">{money(total)}</span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={save} disabled={saving}>{saving ? 'Salvando...' : 'Criar Pedido'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sugestão por demanda */}
      <Dialog open={demandOpen} onOpenChange={setDemandOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-4xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><PackageSearch className="w-4 h-4 text-primary" />Pedido de Faltas por Demanda</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 items-end">
              <div className="space-y-1"><Label className="text-xs">Histórico (dias)</Label><Input type="number" min={1} className="h-9" value={demandDays} onChange={e => setDemandDays(e.target.value)} /></div>
              <div className="space-y-1"><Label className="text-xs">Cobertura (dias)</Label><Input type="number" min={1} className="h-9" value={coverageDays} onChange={e => setCoverageDays(e.target.value)} /></div>
              <div className="space-y-1 col-span-2 md:col-span-1">
                <Label className="text-xs">Fornecedor *</Label>
                <Select value={demandSupplier || 'none'} onValueChange={v => setDemandSupplier(v === 'none' ? '' : v)}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent><SelectItem value="none">Selecione o fornecedor</SelectItem>{suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button variant="outline" className="h-9 gap-1.5" onClick={openDemand} disabled={demandLoading}>
                {demandLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingDown className="w-4 h-4" />}Recalcular
              </Button>
            </div>

            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-2 py-2 text-center whitespace-nowrap"><input type="checkbox" className="h-3.5 w-3.5 accent-primary" checked={demandRows.length > 0 && demandRows.every(r => r.selected)} onChange={e => setDemandRows(prev => prev.map(r => ({ ...r, selected: e.target.checked })))} /></th>
                    <th className="px-3 py-2 text-left whitespace-nowrap">Produto</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Vendido</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Média/dia</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Estoque</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Mínimo</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Sugerido</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Custo</th>
                  </tr>
                </thead>
                <tbody>
                  {demandLoading && <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Analisando demanda...</td></tr>}
                  {!demandLoading && demandRows.length === 0 && <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">Nenhuma falta identificada no período</td></tr>}
                  {demandRows.map(r => (
                    <tr key={r.product_id} className="border-t">
                      <td className="px-2 py-2 text-center">
                        <input type="checkbox" className="h-3.5 w-3.5 accent-primary" checked={r.selected}
                          onChange={e => setDemandRows(prev => prev.map(x => x.product_id === r.product_id ? { ...x, selected: e.target.checked } : x))} />
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.name}</td>
                      <td className="px-3 py-2 text-right">{r.sold}</td>
                      <td className="px-3 py-2 text-right">{r.daily.toFixed(2)}</td>
                      <td className={`px-3 py-2 text-right ${r.stock <= 0 ? 'text-destructive font-semibold' : ''}`}>{r.stock}</td>
                      <td className="px-3 py-2 text-right">{r.min_stock}</td>
                      <td className="px-3 py-2 text-right">
                        <Input type="number" min={0} className="h-7 w-20 ml-auto text-right" value={r.suggested}
                          onChange={e => setDemandRows(prev => prev.map(x => x.product_id === r.product_id ? { ...x, suggested: Number(e.target.value) || 0 } : x))} />
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">{money(r.unit_cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-2 border-t pt-3">
              <span className="text-sm text-muted-foreground">{demandRows.filter(r => r.selected).length} itens selecionados</span>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-primary">{money(demandTotal)}</span>
                <Button variant="outline" onClick={() => setDemandOpen(false)}>Cancelar</Button>
                <Button onClick={generateDemandOrder} disabled={demandSaving} className="gap-1.5">
                  {demandSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}Gerar Pedido
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
