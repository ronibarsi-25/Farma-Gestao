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
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { ReverseLogistic, Product } from '@/types';

export default function LogisticaReversaPage() {
  const { profile } = useAuth();
  const [items, setItems] = useState<ReverseLogistic[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ product_id: '', quantity: 1, reason: '', notes: '' });

  const load = async () => {
    const { data } = await supabase.from('reverse_logistics').select('*, product:products(name)').order('created_at', { ascending: false }).limit(100);
    setItems(data || []);
    const { data: p } = await supabase.from('products').select('id,name').eq('is_active', true).order('name').limit(200);
    setProducts((p || []) as any);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.product_id || !form.reason) { toast.error('Produto e motivo são obrigatórios'); return; }
    setLoading(true);
    const { error } = await supabase.from('reverse_logistics').insert({ ...form, product_id: form.product_id, status: 'pendente', received_by: profile?.id, branch_id: profile?.branch_id || null, notes: form.notes || null });
    if (error) { toast.error(error.message); } else { toast.success('Devolução registrada'); setOpen(false); setForm({ product_id: '', quantity: 1, reason: '', notes: '' }); load(); }
    setLoading(false);
  };

  const discard = async (id: string) => {
    await supabase.from('reverse_logistics').update({ status: 'descartado', discarded_at: new Date().toISOString() }).eq('id', id);
    toast.success('Descarte registrado'); load();
  };

  const reasonLabels: Record<string, string> = { vencimento: 'Vencimento', defeito: 'Defeito', devolucao_cliente: 'Dev. Cliente', recall: 'Recall' };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><RotateCcw className="w-5 h-5 text-primary" />Logística Reversa</h1>
          <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Registrar Devolução</Button>
        </div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Produto</th><th className="px-4 py-2 text-right whitespace-nowrap">Qtd.</th><th className="px-4 py-2 text-left whitespace-nowrap">Motivo</th><th className="px-4 py-2 text-left whitespace-nowrap">Data</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{items.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nenhum registro</td></tr>}
            {items.map(i => (
              <tr key={i.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-medium">{(i as ReverseLogistic & { product?: { name: string } }).product?.name || '-'}</td>
                <td className="px-4 py-2 text-right">{i.quantity}</td>
                <td className="px-4 py-2 text-muted-foreground">{reasonLabels[i.reason ?? ''] || i.reason || '-'}</td>
                <td className="px-4 py-2 text-xs text-muted-foreground">{new Date(i.created_at).toLocaleDateString('pt-BR')}</td>
                <td className="px-4 py-2 text-center">{i.status === 'descartado' ? <Badge variant="outline">Descartado</Badge> : <Badge className="badge-pending">Pendente</Badge>}</td>
                <td className="px-4 py-2">{i.status === 'pendente' && <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => discard(i.id)}><Trash2 className="w-3.5 h-3.5" /></Button>}</td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>Registrar Devolução</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Produto *</Label><Select value={form.product_id || 'none'} onValueChange={v => setForm(f => ({ ...f, product_id: v === 'none' ? '' : v }))}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="none">Selecionar...</SelectItem>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Quantidade</Label><Input type="number" min={1} value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: Number(e.target.value) }))} /></div>
              <div className="space-y-1"><Label>Motivo *</Label><Select value={form.reason || 'none'} onValueChange={v => setForm(f => ({ ...f, reason: v === 'none' ? '' : v }))}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="none">Selecionar...</SelectItem><SelectItem value="vencimento">Vencimento</SelectItem><SelectItem value="defeito">Defeito</SelectItem><SelectItem value="devolucao_cliente">Dev. Cliente</SelectItem><SelectItem value="recall">Recall</SelectItem></SelectContent></Select></div>
            </div>
            <div className="space-y-1"><Label>Observações</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Registrar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
