import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, AlertTriangle, PackagePlus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DemandItem { id: string; name: string; sold30: number; sold60: number; stock: number; minStock: number; suggested: number; risk: 'alto' | 'medio' | 'baixo'; supplier_id: string | null; cost_price: number }

export default function DemandaPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<DemandItem[]>([]);
  const [generating, setGenerating] = useState(false);

  const load = async () => {
    const thirty = new Date(Date.now() - 30 * 86400000).toISOString();
    const sixty = new Date(Date.now() - 60 * 86400000).toISOString();
    const { data: products } = await supabase.from('products').select('id, name, stock_quantity, min_stock, supplier_id, cost_price').eq('is_active', true).limit(50);
    if (!products) return;
    const productIds = products.map(p => p.id);
    const { data: items30 } = await supabase.from('sale_items').select('product_id, quantity').gte('created_at', thirty).in('product_id', productIds);
    const { data: items60 } = await supabase.from('sale_items').select('product_id, quantity').gte('created_at', sixty).lt('created_at', thirty).in('product_id', productIds);
    const sold30Map: Record<string, number> = {};
    const sold60Map: Record<string, number> = {};
    (items30 || []).forEach(i => { sold30Map[i.product_id] = (sold30Map[i.product_id] || 0) + i.quantity; });
    (items60 || []).forEach(i => { sold60Map[i.product_id] = (sold60Map[i.product_id] || 0) + i.quantity; });
    const result: DemandItem[] = products.map(p => {
      const s30 = sold30Map[p.id] || 0;
      const s60 = sold60Map[p.id] || 0;
      const avgMonthly = (s30 + s60) / 2;
      const suggested = Math.ceil(avgMonthly * 1.2);
      const daysStock = avgMonthly > 0 ? (p.stock_quantity / avgMonthly) * 30 : 999;
      const risk = daysStock < 15 ? 'alto' : daysStock < 30 ? 'medio' : 'baixo';
      return { id: p.id, name: p.name, sold30: s30, sold60: s60, stock: p.stock_quantity, minStock: p.min_stock, suggested, risk, supplier_id: p.supplier_id || null, cost_price: Number(p.cost_price) || 0 };
    });
    setItems(result.filter(i => i.sold30 > 0 || i.sold60 > 0).sort((a, b) => b.sold30 - a.sold30));
  };
  useEffect(() => { load(); }, []);

  const gerarPedido = async () => {
    const suggestions = items.filter(i => i.suggested > 0);
    if (suggestions.length === 0) { toast.error('Nenhuma sugestão de compra disponível'); return; }
    setGenerating(true);
    try {
      const groups: Record<string, DemandItem[]> = {};
      suggestions.forEach(i => {
        const key = i.supplier_id || 'sem-fornecedor';
        (groups[key] ||= []).push(i);
      });
      for (const [key, group] of Object.entries(groups)) {
        const total = group.reduce((a, i) => a + i.suggested * i.cost_price, 0);
        const { data: order, error } = await supabase.from('purchase_orders').insert({
          order_number: `PC-${Date.now()}-${key.slice(0, 4)}`,
          supplier_id: key === 'sem-fornecedor' ? null : key,
          status: 'pendente',
          total,
          notes: 'Gerado pelo Assistente de Pedidos',
          ordered_by: user?.id,
          ordered_at: new Date().toISOString(),
        }).select('id').single();
        if (error) throw error;
        const orderItems = group.map(i => ({
          order_id: order.id,
          product_id: i.id,
          quantity: i.suggested,
          unit_cost: i.cost_price,
          total: i.suggested * i.cost_price,
        }));
        const { error: itemsError } = await supabase.from('purchase_order_items').insert(orderItems);
        if (itemsError) throw itemsError;
      }
      toast.success(`${Object.keys(groups).length} pedido(s) de compra gerado(s)`);
    } catch (e) {
      console.error('Erro ao gerar pedido:', e);
      toast.error('Erro ao gerar pedido de compra');
    } finally {
      setGenerating(false);
    }
  };

  const riskBadge = (r: string) => r === 'alto' ? <Badge variant="destructive">Risco Alto</Badge> : r === 'medio' ? <Badge className="badge-low-stock">Risco Médio</Badge> : <Badge className="badge-active">OK</Badge>;

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary" />Assistente de Pedidos</h1>
            <p className="text-sm text-muted-foreground">Sugestão de reposição por giro de vendas, estoque mínimo e risco de ruptura.</p>
          </div>
          <Button className="gap-1 shrink-0" onClick={gerarPedido} disabled={generating || items.length === 0}>
            <PackagePlus className="w-4 h-4" />
            {generating ? 'Gerando...' : 'Gerar Pedido de Compra'}
          </Button>
        </div>
        {items.filter(i => i.risk === 'alto').length > 0 && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
            <span className="text-sm text-destructive">{items.filter(i => i.risk === 'alto').length} produto(s) com risco de ruptura de estoque</span>
          </div>
        )}
        {items.length > 0 && (
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Top Produtos por Venda (30 dias)</CardTitle></CardHeader>
            <CardContent><div className="w-full min-w-0 overflow-hidden h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={items.slice(0, 10)} layout="vertical" margin={{ left: 8, right: 16 }}><CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis type="number" tick={{ fontSize: 11 }} /><YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={100} /><Tooltip /><Bar dataKey="sold30" fill="hsl(var(--chart-1))" name="Vendidos (30d)" /></BarChart></ResponsiveContainer></div></CardContent>
          </Card>
        )}
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Produto</th><th className="px-4 py-2 text-right whitespace-nowrap">Vend. 30d</th><th className="px-4 py-2 text-right whitespace-nowrap">Vend. 60d</th><th className="px-4 py-2 text-right whitespace-nowrap">Estoque</th><th className="px-4 py-2 text-right whitespace-nowrap">Sugerido</th><th className="px-4 py-2 text-center whitespace-nowrap">Risco</th></tr></thead>
          <tbody>{items.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Sem dados de vendas para análise</td></tr>}
            {items.map(i => <tr key={i.name} className="border-t hover:bg-muted/50"><td className="px-4 py-2 font-medium">{i.name}</td><td className="px-4 py-2 text-right">{i.sold30}</td><td className="px-4 py-2 text-right">{i.sold60}</td><td className={`px-4 py-2 text-right font-medium ${i.risk === 'alto' ? 'text-destructive' : ''}`}>{i.stock}</td><td className="px-4 py-2 text-right text-primary font-medium">{i.suggested}</td><td className="px-4 py-2 text-center">{riskBadge(i.risk)}</td></tr>)}
          </tbody></table></div></CardContent></Card>
      </div>
    </MainLayout>
  );
}
