import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Truck, CheckCircle } from 'lucide-react';
import type { Delivery, Profile } from '@/types';

export default function EntregasPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [deliverers, setDeliverers] = useState<Profile[]>([]);

  const load = async () => {
    const { data } = await supabase.from('deliveries').select('*, sale:sales(sale_number), client:clients(name,address), deliverer:profiles!deliveries_deliverer_id_fkey(full_name)').order('created_at', { ascending: false }).limit(100);
    setDeliveries(data || []);
    const { data: del } = await supabase.from('profiles').select('id,full_name').eq('role', 'deliverer').eq('is_active', true);
    setDeliverers((del || []) as any);
  };
  useEffect(() => { load(); }, []);

  const assign = async (id: string, delivererId: string) => {
    await supabase.from('deliveries').update({ deliverer_id: delivererId, status: 'em_rota' }).eq('id', id);
    toast.success('Entregador atribuído'); load();
  };

  const complete = async (id: string) => {
    await supabase.from('deliveries').update({ status: 'entregue', delivered_at: new Date().toISOString() }).eq('id', id);
    toast.success('Entrega concluída'); load();
  };

  const statusBadge = (s: string) => ({ pendente: <Badge variant="outline">Pendente</Badge>, em_rota: <Badge className="badge-pending">Em Rota</Badge>, entregue: <Badge className="badge-active">Entregue</Badge>, cancelada: <Badge variant="destructive">Cancelada</Badge> }[s] || <Badge variant="outline">{s}</Badge>);

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><Truck className="w-5 h-5 text-primary" />Gestão de Entregas</h1>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Venda</th><th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th><th className="px-4 py-2 text-left whitespace-nowrap">Endereço</th><th className="px-4 py-2 text-left whitespace-nowrap">Entregador</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{deliveries.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nenhuma entrega</td></tr>}
            {deliveries.map(d => (
              <tr key={d.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-mono text-xs">{(d as Delivery & { sale?: { sale_number: string } }).sale?.sale_number || '-'}</td>
                <td className="px-4 py-2 font-medium">{(d as Delivery & { client?: { name: string } }).client?.name || '-'}</td>
                <td className="px-4 py-2 text-xs text-muted-foreground max-w-[150px] truncate">{d.notes || (d as Delivery & { client?: { address: string } }).client?.address || '-'}</td>
                <td className="px-4 py-2">
                  {d.status === 'pendente' ? (
                    <Select onValueChange={v => assign(d.id, v)}>
                      <SelectTrigger className="h-7 text-xs w-36"><SelectValue placeholder="Atribuir..." /></SelectTrigger>
                      <SelectContent>{deliverers.map(del => <SelectItem key={del.id} value={del.id}>{del.full_name || del.id.slice(0, 8)}</SelectItem>)}</SelectContent>
                    </Select>
                  ) : <span className="text-sm">{(d as Delivery & { deliverer?: { full_name: string } }).deliverer?.full_name || '-'}</span>}
                </td>
                <td className="px-4 py-2 text-center">{statusBadge(d.status)}</td>
                <td className="px-4 py-2">{d.status === 'em_rota' && <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs text-success" onClick={() => complete(d.id)}><CheckCircle className="w-3 h-3" />Concluir</Button>}</td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>
    </MainLayout>
  );
}
