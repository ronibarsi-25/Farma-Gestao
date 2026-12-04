import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Plus, FlaskConical } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { ManipulationFormula, ManipulationOrder, Client } from '@/types';

export default function ManipulacaoPage() {
  const { profile } = useAuth();
  const [formulas, setFormulas] = useState<ManipulationFormula[]>([]);
  const [orders, setOrders] = useState<ManipulationOrder[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [openFormula, setOpenFormula] = useState(false);
  const [openOrder, setOpenOrder] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formulaForm, setFormulaForm] = useState({ name: '', components: '', preparation_method: '', is_controlled: false });
  const [orderForm, setOrderForm] = useState({ client_id: '', formula_id: '', quantity: 1, delivery_date: '', notes: '' });

  const load = async () => {
    const { data: f } = await supabase.from('manipulation_formulas').select('*').eq('is_active', true).order('name');
    setFormulas((f || []) as any);
    const { data: o } = await supabase.from('manipulation_orders').select('*, client:clients(name), formula:manipulation_formulas(name)').order('created_at', { ascending: false }).limit(50);
    setOrders(o || []);
    const { data: cl } = await supabase.from('clients').select('id,name').eq('is_active', true).order('name').limit(200);
    setClients((cl || []) as any);
  };
  useEffect(() => { load(); }, []);

  const saveFormula = async () => {
    if (!formulaForm.name.trim()) { toast.error('Nome é obrigatório'); return; }
    setLoading(true);
    const { error } = await supabase.from('manipulation_formulas').insert({ ...formulaForm, branch_id: profile?.branch_id || null });
    if (error) { toast.error(error.message); } else { toast.success('Fórmula cadastrada'); setOpenFormula(false); setFormulaForm({ name: '', components: '', preparation_method: '', is_controlled: false }); load(); }
    setLoading(false);
  };

  const saveOrder = async () => {
    if (!orderForm.formula_id) { toast.error('Selecione a fórmula'); return; }
    setLoading(true);
    const { error } = await supabase.from('manipulation_orders').insert({ ...orderForm, client_id: orderForm.client_id || null, delivery_date: orderForm.delivery_date || null, status: 'pendente', created_by: profile?.id, branch_id: profile?.branch_id || null });
    if (error) { toast.error(error.message); } else { toast.success('Pedido criado'); setOpenOrder(false); load(); }
    setLoading(false);
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('manipulation_orders').update({ status }).eq('id', id);
    toast.success('Status atualizado'); load();
  };

  const statusBadge = (s: string) => ({ pendente: <Badge variant="outline">Pendente</Badge>, producao: <Badge className="badge-pending">Em Produção</Badge>, pronto: <Badge className="badge-active">Pronto</Badge>, entregue: <Badge className="badge-active">Entregue</Badge> }[s] || <Badge variant="outline">{s}</Badge>);

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><FlaskConical className="w-5 h-5 text-primary" />Receituário de Manipulação</h1>
        <Tabs defaultValue="pedidos">
          <TabsList><TabsTrigger value="pedidos">Pedidos</TabsTrigger><TabsTrigger value="formulas">Fórmulas</TabsTrigger></TabsList>
          <TabsContent value="pedidos" className="space-y-3">
            <div className="flex justify-end"><Button onClick={() => setOpenOrder(true)} className="gap-2"><Plus className="w-4 h-4" />Novo Pedido</Button></div>
            <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th><th className="px-4 py-2 text-left whitespace-nowrap">Fórmula</th><th className="px-4 py-2 text-right whitespace-nowrap">Qtd.</th><th className="px-4 py-2 text-left whitespace-nowrap">Entrega</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
              <tbody>{orders.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nenhum pedido</td></tr>}
                {orders.map(o => (
                  <tr key={o.id} className="border-t hover:bg-muted/50">
                    <td className="px-4 py-2 font-medium">{(o as ManipulationOrder & { client?: { name: string } }).client?.name || '-'}</td>
                    <td className="px-4 py-2">{(o as ManipulationOrder & { formula?: { name: string } }).formula?.name || '-'}</td>
                    <td className="px-4 py-2 text-right">{o.quantity}</td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{o.delivery_date ? new Date(o.delivery_date).toLocaleDateString('pt-BR') : '-'}</td>
                    <td className="px-4 py-2 text-center">{statusBadge(o.status)}</td>
                    <td className="px-4 py-2">
                      {o.status === 'pendente' && <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => updateStatus(o.id, 'producao')}>Iniciar</Button>}
                      {o.status === 'producao' && <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => updateStatus(o.id, 'pronto')}>Concluir</Button>}
                      {o.status === 'pronto' && <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => updateStatus(o.id, 'entregue')}>Entregar</Button>}
                    </td>
                  </tr>
                ))}
              </tbody></table></div></CardContent></Card>
          </TabsContent>
          <TabsContent value="formulas" className="space-y-3">
            <div className="flex justify-end"><Button onClick={() => setOpenFormula(true)} className="gap-2"><Plus className="w-4 h-4" />Nova Fórmula</Button></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formulas.length === 0 && <p className="text-muted-foreground text-sm">Nenhuma fórmula cadastrada</p>}
              {formulas.map(f => (
                <Card key={f.id} className="h-full">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-2 mb-2">
                      <p className="font-semibold text-sm flex-1">{f.name}</p>
                      {f.is_controlled && <Badge variant="destructive" className="text-xs">Controlada</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{f.components}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
      <Dialog open={openFormula} onOpenChange={setOpenFormula}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>Nova Fórmula</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Nome *</Label><Input value={formulaForm.name} onChange={e => setFormulaForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Componentes</Label><Textarea rows={3} value={formulaForm.components} onChange={e => setFormulaForm(f => ({ ...f, components: e.target.value }))} placeholder="Liste os componentes e quantidades..." /></div>
            <div className="space-y-1"><Label>Modo de Preparo</Label><Textarea rows={3} value={formulaForm.preparation_method} onChange={e => setFormulaForm(f => ({ ...f, preparation_method: e.target.value }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpenFormula(false)}>Cancelar</Button><Button onClick={saveFormula} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button></div>
        </DialogContent>
      </Dialog>
      <Dialog open={openOrder} onOpenChange={setOpenOrder}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>Novo Pedido de Manipulação</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Fórmula *</Label><Select value={orderForm.formula_id || 'none'} onValueChange={v => setOrderForm(f => ({ ...f, formula_id: v === 'none' ? '' : v }))}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="none">Selecionar...</SelectItem>{formulas.map(f => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1"><Label>Cliente</Label><Select value={orderForm.client_id || 'none'} onValueChange={v => setOrderForm(f => ({ ...f, client_id: v === 'none' ? '' : v }))}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="none">Sem cliente</SelectItem>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Quantidade</Label><Input type="number" min={1} value={orderForm.quantity} onChange={e => setOrderForm(f => ({ ...f, quantity: Number(e.target.value) }))} /></div>
              <div className="space-y-1"><Label>Prazo de Entrega</Label><Input type="date" value={orderForm.delivery_date} onChange={e => setOrderForm(f => ({ ...f, delivery_date: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label>Observações</Label><Input value={orderForm.notes} onChange={e => setOrderForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpenOrder(false)}>Cancelar</Button><Button onClick={saveOrder} disabled={loading}>{loading ? 'Salvando...' : 'Criar Pedido'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
