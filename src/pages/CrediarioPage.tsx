import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { CreditCard, DollarSign } from 'lucide-react';
import type { CreditSale } from '@/types';

export default function CrediarioPage() {
  const [items, setItems] = useState<CreditSale[]>([]);
  const [selected, setSelected] = useState<CreditSale | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const { data } = await supabase.from('credit_sales').select('*, client:clients(name,phone)').order('due_date').limit(100);
    setItems(data || []);
  };
  useEffect(() => { load(); }, []);

  const pay = async () => {
    if (!selected || payAmount <= 0) return;
    setLoading(true);
    const newPaid = selected.paid_amount + payAmount;
    const newRemaining = Math.max(0, selected.remaining_amount - payAmount);
    const newStatus = newRemaining <= 0 ? 'pago' : 'aberto';
    const { error } = await supabase.from('credit_sales').update({ paid_amount: newPaid, remaining_amount: newRemaining, status: newStatus }).eq('id', selected.id);
    if (error) { toast.error(error.message); } else { toast.success('Pagamento registrado'); setSelected(null); load(); }
    setLoading(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><CreditCard className="w-5 h-5 text-primary" />Crediário</h1>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th><th className="px-4 py-2 text-right whitespace-nowrap">Total</th><th className="px-4 py-2 text-right whitespace-nowrap">Pago</th><th className="px-4 py-2 text-right whitespace-nowrap">Restante</th><th className="px-4 py-2 text-left whitespace-nowrap">Vencimento</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{items.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhum crediário</td></tr>}
            {items.map(c => (
              <tr key={c.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-medium">{(c as CreditSale & { client?: { name: string } }).client?.name || '-'}</td>
                <td className="px-4 py-2 text-right">R$ {(Number(c.total_amount) || 0).toFixed(2)}</td>
                <td className="px-4 py-2 text-right text-success">R$ {(Number(c.paid_amount) || 0).toFixed(2)}</td>
                <td className="px-4 py-2 text-right text-destructive font-medium">R$ {(Number(c.remaining_amount) || 0).toFixed(2)}</td>
                <td className="px-4 py-2 text-muted-foreground">{new Date(c.due_date).toLocaleDateString('pt-BR')}</td>
                <td className="px-4 py-2 text-center">{c.status === 'pago' ? <Badge className="badge-active">Pago</Badge> : <Badge variant="destructive">Aberto</Badge>}</td>
                <td className="px-4 py-2">{c.status !== 'pago' && <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => { setSelected(c); setPayAmount(c.installment_amount); }}><DollarSign className="w-3 h-3" />Pagar</Button>}</td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>
      {selected && (
        <Dialog open onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
            <DialogHeader><DialogTitle>Registrar Pagamento</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Restante: <strong className="text-destructive">R$ {(Number(selected.remaining_amount) || 0).toFixed(2)}</strong></p>
              <div className="space-y-1"><Label>Valor do Pagamento (R$)</Label><Input type="number" step="0.01" value={payAmount} onChange={e => setPayAmount(Number(e.target.value))} /></div>
            </div>
            <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setSelected(null)}>Cancelar</Button><Button onClick={pay} disabled={loading}>{loading ? 'Processando...' : 'Confirmar'}</Button></div>
          </DialogContent>
        </Dialog>
      )}
    </MainLayout>
  );
}
