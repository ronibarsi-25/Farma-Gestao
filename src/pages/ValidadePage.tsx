import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { AlertTriangle, Clock } from 'lucide-react';
import type { Product } from '@/types';

export default function ValidadePage() {
  const [products, setProducts] = useState<Product[]>([]);

  const load = async () => {
    const ninetyDays = new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase.from('products').select('*').eq('is_active', true).lte('expiry_date', ninetyDays).gte('expiry_date', today).order('expiry_date').limit(200);
    setProducts(data || []);
  };
  useEffect(() => { load(); }, []);

  const daysUntil = (date: string) => Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);

  const getBadge = (days: number) => {
    if (days <= 0) return <Badge variant="destructive">Vencido</Badge>;
    if (days <= 30) return <Badge variant="destructive">{days}d</Badge>;
    if (days <= 60) return <Badge className="badge-low-stock">{days}d</Badge>;
    return <Badge variant="outline">{days}d</Badge>;
  };

  const markExpired = async (id: string) => {
    await supabase.from('products').update({ is_active: false }).eq('id', id);
    toast.success('Produto marcado como vencido'); load();
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><Clock className="w-5 h-5 text-primary" />Controle de Validade</h1>
        <div className="flex gap-3 text-xs flex-wrap">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-destructive"></span>Vencido ou ≤ 30 dias</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-warning"></span>31–60 dias</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-border"></span>61–90 dias</span>
        </div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Produto</th><th className="px-4 py-2 text-left whitespace-nowrap">Lote</th><th className="px-4 py-2 text-right whitespace-nowrap">Estoque</th><th className="px-4 py-2 text-left whitespace-nowrap">Validade</th><th className="px-4 py-2 text-center whitespace-nowrap">Prazo</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{products.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nenhum produto vencendo nos próximos 90 dias</td></tr>}
            {products.map(p => {
              const days = daysUntil(p.expiry_date!);
              return (
                <tr key={p.id} className="border-t hover:bg-muted/50">
                  <td className="px-4 py-2 font-medium"><div className="flex items-center gap-1">{days <= 30 && <AlertTriangle className="w-3 h-3 text-destructive shrink-0" />}{p.name}</div></td>
                  <td className="px-4 py-2 text-muted-foreground">{p.batch_number || '-'}</td>
                  <td className="px-4 py-2 text-right">{p.stock_quantity}</td>
                  <td className="px-4 py-2 text-muted-foreground">{new Date(p.expiry_date!).toLocaleDateString('pt-BR')}</td>
                  <td className="px-4 py-2 text-center">{getBadge(days)}</td>
                  <td className="px-4 py-2">{days <= 0 && <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => markExpired(p.id)}>Marcar Vencido</Button>}</td>
                </tr>
              );
            })}
          </tbody></table></div></CardContent></Card>
      </div>
    </MainLayout>
  );
}
