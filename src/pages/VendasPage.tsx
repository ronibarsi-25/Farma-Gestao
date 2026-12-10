import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Search, Eye, XCircle, Loader2 } from 'lucide-react';
import type { Sale, SaleItem } from '@/types';

export default function VendasPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Sale | null>(null);
  const [items, setItems] = useState<SaleItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const load = async () => {
    setLoadingList(true);
    try {
      const q = supabase.from('sales').select('*, client:clients(name)').order('created_at', { ascending: false });
      if (search) q.ilike('sale_number', `%${search}%`);
      const { data } = await q.limit(100);
      setSales(data || []);
    } catch {
      setSales([]);
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, [search]);

  const openDetail = async (s: Sale) => {
    setSelected(s);
    const { data } = await supabase.from('sale_items').select('*, product:products(name,barcode)').eq('sale_id', s.id);
    setItems(data || []);
  };

  const cancel = async (s: Sale) => {
    const reason = prompt('Motivo do cancelamento:');
    if (!reason) return;
    const { error } = await supabase.from('sales').update({ status: 'cancelada', cancel_reason: reason }).eq('id', s.id);
    if (error) { toast.error(error.message); } else { toast.success('Venda cancelada'); load(); }
  };

  const statusBadge = (s: string) => {
    if (s === 'concluida') return <Badge className="badge-active">Concluída</Badge>;
    if (s === 'cancelada') return <Badge variant="destructive">Cancelada</Badge>;
    return <Badge variant="outline">Pendente</Badge>;
  };

  const payLabel: Record<string, string> = { dinheiro: 'Dinheiro', cartao_credito: 'Cartão Créd.', cartao_debito: 'Cartão Déb.', pix: 'PIX', crediario: 'Crediário', convenio: 'Convênio', cashback: 'Cashback', pontos: 'Pontos' };

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Histórico de Vendas</h1>
        <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Número da venda..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Número</th><th className="px-4 py-2 text-left whitespace-nowrap">Data</th><th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th><th className="px-4 py-2 text-left whitespace-nowrap">Pagamento</th><th className="px-4 py-2 text-right whitespace-nowrap">Total</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{loadingList && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
            {!loadingList && sales.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhuma venda</td></tr>}
            {sales.map(s => (
              <tr key={s.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-mono text-xs">{s.sale_number}</td>
                <td className="px-4 py-2 text-muted-foreground text-xs">{new Date(s.created_at).toLocaleString('pt-BR')}</td>
                <td className="px-4 py-2">{(s as Sale & { client?: { name: string } }).client?.name || '-'}</td>
                <td className="px-4 py-2 text-muted-foreground">{payLabel[s.payment_method] || s.payment_method}</td>
                <td className="px-4 py-2 text-right font-medium">R$ {(Number(s.total) || 0).toFixed(2)}</td>
                <td className="px-4 py-2 text-center">{statusBadge(s.status)}</td>
                <td className="px-4 py-2"><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDetail(s)}><Eye className="w-3.5 h-3.5" /></Button>{s.status === 'concluida' && <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => cancel(s)}><XCircle className="w-3.5 h-3.5" /></Button>}</div></td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>
      {selected && (
        <Dialog open onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
            <DialogHeader><DialogTitle>Venda {selected.sale_number}</DialogTitle></DialogHeader>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <span>Data: {new Date(selected.created_at).toLocaleString('pt-BR')}</span>
                <span>Status: {selected.status}</span>
                <span>Pagamento: {payLabel[selected.payment_method]}</span>
                <span>NF-e: {selected.nfe_number || '-'}</span>
              </div>
              <div className="border rounded overflow-hidden"><table className="w-full text-xs"><thead><tr className="bg-muted text-muted-foreground"><th className="px-3 py-1.5 text-left whitespace-nowrap">Produto</th><th className="px-3 py-1.5 text-right whitespace-nowrap">Qtd.</th><th className="px-3 py-1.5 text-right whitespace-nowrap">Preço</th><th className="px-3 py-1.5 text-right whitespace-nowrap">Total</th></tr></thead>
                <tbody>{items.map(i => <tr key={i.id} className="border-t"><td className="px-3 py-1.5">{(i as SaleItem & { product?: { name: string } }).product?.name || '-'}</td><td className="px-3 py-1.5 text-right">{i.quantity}</td><td className="px-3 py-1.5 text-right">R$ {(Number(i.unit_price) || 0).toFixed(2)}</td><td className="px-3 py-1.5 text-right">R$ {(Number(i.total) || 0).toFixed(2)}</td></tr>)}</tbody>
              </table></div>
              <div className="space-y-1 text-right text-sm">
                <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>R$ {(Number(selected.subtotal) || 0).toFixed(2)}</span></div>
                {selected.discount > 0 && <div className="flex justify-between text-success"><span>Desconto</span><span>- R$ {(Number(selected.discount) || 0).toFixed(2)}</span></div>}
                <div className="flex justify-between font-bold"><span>Total</span><span>R$ {(Number(selected.total) || 0).toFixed(2)}</span></div>
              </div>
              <div className="rounded-lg border bg-muted/40 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground">Tributos — Reforma {selected.tax_regime_year || ''}</span>
                  <Badge variant="outline" className="text-[10px]">CBS + IBS + IS</Badge>
                </div>
                <div className="flex justify-between text-muted-foreground"><span>CBS</span><span>R$ {(Number(selected.cbs_total) || 0).toFixed(2)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>IBS</span><span>R$ {(Number(selected.ibs_total) || 0).toFixed(2)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>IS</span><span>R$ {(Number(selected.is_total) || 0).toFixed(2)}</span></div>
                <div className="flex justify-between font-medium text-foreground border-t pt-1"><span>Total</span><span>R$ {((Number(selected.cbs_total) || 0) + (Number(selected.ibs_total) || 0) + (Number(selected.is_total) || 0)).toFixed(2)}</span></div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </MainLayout>
  );
}
