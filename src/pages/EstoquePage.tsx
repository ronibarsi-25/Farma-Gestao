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
import { Search, Package, AlertTriangle, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { Product } from '@/types';

export default function EstoquePage() {
  const { profile } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [movType, setMovType] = useState('entrada');
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(false);

  const load = async () => {
    setLoadingList(true);
    try {
      const q = supabase.from('products').select('*, supplier:suppliers(name)').eq('is_active', true).order('name');
      if (search) q.or(`name.ilike.%${search}%,barcode.ilike.%${search}%`);
      const { data } = await q.limit(100);
      setProducts(data || []);
    } catch {
      setProducts([]);
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, [search]);

  const openMov = (p: Product) => { setSelected(p); setMovType('entrada'); setQty(1); setReason(''); setOpen(true); };

  const saveMov = async () => {
    if (!selected) return;
    setLoading(true);
    const delta = movType === 'entrada' ? qty : -qty;
    const newStock = selected.stock_quantity + delta;
    if (newStock < 0) { toast.error('Estoque insuficiente'); setLoading(false); return; }
    const { error: stockErr } = await supabase.from('products').update({ stock_quantity: newStock }).eq('id', selected.id);
    if (!stockErr) {
      await supabase.from('stock_movements').insert({ product_id: selected.id, branch_id: profile?.branch_id || null, movement_type: movType, quantity: delta, reason, created_by: profile?.id || null });
      toast.success('Movimentação registrada'); setOpen(false); load();
    } else { toast.error(stockErr.message); }
    setLoading(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap"><h1 className="text-xl font-bold flex items-center gap-2"><Package className="w-5 h-5 text-primary" />Controle de Estoque</h1></div>
        <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Buscar produto..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Produto</th><th className="px-4 py-2 text-left whitespace-nowrap">Categoria</th><th className="px-4 py-2 text-right whitespace-nowrap">Estoque</th><th className="px-4 py-2 text-right whitespace-nowrap">Mínimo</th><th className="px-4 py-2 text-left whitespace-nowrap">Validade</th><th className="px-4 py-2 text-left whitespace-nowrap">Fornecedor</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{loadingList && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
            {!loadingList && products.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhum produto</td></tr>}
            {products.map(p => (
              <tr key={p.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-medium">{p.name}</td>
                <td className="px-4 py-2 text-muted-foreground capitalize">{p.category}</td>
                <td className="px-4 py-2 text-right">
                  <span className={p.stock_quantity <= p.min_stock ? 'text-warning font-bold' : 'text-foreground'}>{p.stock_quantity}</span>
                  {p.stock_quantity <= p.min_stock && <AlertTriangle className="w-3 h-3 text-warning inline ml-1" />}
                </td>
                <td className="px-4 py-2 text-right text-muted-foreground">{p.min_stock}</td>
                <td className="px-4 py-2 text-xs text-muted-foreground">{p.expiry_date ? new Date(p.expiry_date).toLocaleDateString('pt-BR') : '-'}</td>
                <td className="px-4 py-2 text-xs text-muted-foreground">{(p as Product & { supplier?: { name: string } }).supplier?.name || '-'}</td>
                <td className="px-4 py-2"><Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => openMov(p)}>Movimentar</Button></td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
          <DialogHeader><DialogTitle>Movimentação – {selected?.name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Tipo</Label><Select value={movType} onValueChange={setMovType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="entrada">Entrada</SelectItem><SelectItem value="saida">Saída</SelectItem><SelectItem value="ajuste">Ajuste</SelectItem><SelectItem value="descarte">Descarte</SelectItem></SelectContent></Select></div>
            <div className="space-y-1"><Label>Quantidade</Label><Input type="number" min={1} value={qty} onChange={e => setQty(Number(e.target.value))} /></div>
            <div className="space-y-1"><Label>Motivo</Label><Input value={reason} onChange={e => setReason(e.target.value)} placeholder="Motivo da movimentação" /></div>
            <p className="text-xs text-muted-foreground">Estoque atual: <strong>{selected?.stock_quantity}</strong></p>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={saveMov} disabled={loading}>{loading ? 'Salvando...' : 'Registrar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
