import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, ClipboardList, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { PurchaseOrder, Supplier, Product } from '@/types';

export default function PedidosCompraPage() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [orderItems, setOrderItems] = useState<{ product_id: string; quantity: number; unit_cost: number }[]>([{ product_id: '', quantity: 1, unit_cost: 0 }]);

  const load = async () => {
    const { data } = await supabase.from('purchase_orders').select('*, supplier:suppliers(name)').order('ordered_at', { ascending: false }).limit(50);
    setOrders(data || []);
    const { data: sup } = await supabase.from('suppliers').select('id,name').eq('is_active', true).order('name');
    setSuppliers((sup || []) as any);
    const { data: prod } = await supabase.from('products').select('id,name,cost_price').eq('is_active', true).order('name').limit(200);
    setProducts((prod || []) as any);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!supplierId) { toast.error('Selecione o fornecedor'); return; }
    const validItems = orderItems.filter(i => i.product_id && i.quantity > 0);
    if (validItems.length === 0) { toast.error('Adicione ao menos um produto'); return; }
    setLoading(true);
    const total = validItems.reduce((a, i) => a + i.quantity * i.unit_cost, 0);
    const orderNum = `PED-${Date.now()}`;
    const { data: ord, error } = await supabase.from('purchase_orders').insert({ order_number: orderNum, supplier_id: supplierId, status: 'pendente', total, ordered_by: profile?.id, branch_id: profile?.branch_id || null, ordered_at: new Date().toISOString() }).select('id').maybeSingle();
    if (error) { toast.error(error.message); setLoading(false); return; }
    await supabase.from('purchase_order_items').insert(validItems.map(i => ({ order_id: ord!.id, product_id: i.product_id, quantity: i.quantity, unit_cost: i.unit_cost, total: i.quantity * i.unit_cost })));
    toast.success('Pedido criado'); setOpen(false); setOrderItems([{ product_id: '', quantity: 1, unit_cost: 0 }]); setSupplierId(''); load();
    setLoading(false);
  };

  const receive = async (order: PurchaseOrder) => {
    const { error } = await supabase.from('purchase_orders').update({ status: 'recebido', received_at: new Date().toISOString(), received_by: profile?.id }).eq('id', order.id);
    if (!error) { toast.success('Pedido marcado como recebido'); load(); } else toast.error(error.message);
  };

  const statusBadge = (s: string) => ({ pendente: <Badge variant="outline">Pendente</Badge>, aprovado: <Badge className="badge-active">Aprovado</Badge>, recebido: <Badge className="badge-active">Recebido</Badge>, cancelado: <Badge variant="destructive">Cancelado</Badge> }[s] || <Badge variant="outline">{s}</Badge>);

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap"><h1 className="text-xl font-bold flex items-center gap-2"><ClipboardList className="w-5 h-5 text-primary" />Pedidos de Compra</h1><Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Novo Pedido</Button></div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Nº Pedido</th><th className="px-4 py-2 text-left whitespace-nowrap">Fornecedor</th><th className="px-4 py-2 text-right whitespace-nowrap">Total</th><th className="px-4 py-2 text-left whitespace-nowrap">Data</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{orders.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nenhum pedido</td></tr>}
            {orders.map(o => (
              <tr key={o.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-mono text-xs">{o.order_number}</td>
                <td className="px-4 py-2">{(o as PurchaseOrder & { supplier?: { name: string } }).supplier?.name || '-'}</td>
                <td className="px-4 py-2 text-right">R$ {(Number(o.total) || 0).toFixed(2)}</td>
                <td className="px-4 py-2 text-xs text-muted-foreground">{new Date(o.ordered_at).toLocaleDateString('pt-BR')}</td>
                <td className="px-4 py-2 text-center">{statusBadge(o.status)}</td>
                <td className="px-4 py-2">{o.status === 'pendente' && <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => receive(o)}><CheckCircle className="w-3 h-3" />Receber</Button>}</td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Novo Pedido de Compra</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Fornecedor *</Label><Select value={supplierId || 'none'} onValueChange={v => setSupplierId(v === 'none' ? '' : v)}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="none">Selecionar...</SelectItem>{suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
            <Label>Produtos</Label>
            {orderItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-3 gap-2 items-end">
                <div className="col-span-3 md:col-span-1"><Select value={item.product_id || 'none'} onValueChange={v => setOrderItems(prev => prev.map((i, j) => j === idx ? { ...i, product_id: v === 'none' ? '' : v, unit_cost: products.find(p => p.id === v)?.cost_price || 0 } : i))}><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Produto..." /></SelectTrigger><SelectContent><SelectItem value="none">Produto...</SelectItem>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
                <Input type="number" placeholder="Qtd." className="h-8 text-xs" value={item.quantity} onChange={e => setOrderItems(prev => prev.map((i, j) => j === idx ? { ...i, quantity: Number(e.target.value) } : i))} />
                <Input type="number" placeholder="Custo" step="0.01" className="h-8 text-xs" value={item.unit_cost} onChange={e => setOrderItems(prev => prev.map((i, j) => j === idx ? { ...i, unit_cost: Number(e.target.value) } : i))} />
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setOrderItems(prev => [...prev, { product_id: '', quantity: 1, unit_cost: 0 }])}>+ Adicionar Produto</Button>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Criar Pedido'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
