import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Percent, Loader2, RefreshCw, Users, Tags, DollarSign, TrendingUp } from 'lucide-react';
import { resolveCommissionPercent } from '@/lib/commissions';

interface CommissionRow {
  id: string;
  seller_id: string;
  sale_id?: string | null;
  sale_total: number;
  commission_percent: number;
  commission_value: number;
  period_month: number;
  period_year: number;
  status?: string | null;
  seller?: { full_name: string; commission_percent?: number | null } | null;
}

interface SellerRow {
  id: string;
  full_name: string;
  commission_percent?: number | null;
  role?: string;
}

interface GroupRow {
  id: string;
  name: string;
  commission_percent: number;
}

interface ItemRow {
  product_id: string;
  total: number;
  commission_value?: number | null;
  commission_percent?: number | null;
}

const money = (v: number | null | undefined) => `R$ ${(Number(v) || 0).toFixed(2)}`;
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export default function ComissoesPage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [commissions, setCommissions] = useState<CommissionRow[]>([]);
  const [sellers, setSellers] = useState<SellerRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [productGroup, setProductGroup] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const m = Number(month);
      const y = Number(year);
      const start = new Date(y, m - 1, 1).toISOString();
      const end = new Date(y, m, 1).toISOString();

      const [commRes, sellerRes, groupRes, prodRes, periodSales] = await Promise.all([
        supabase.from('commissions').select('*, seller:profiles(full_name, commission_percent)').eq('period_month', m).eq('period_year', y).order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name, commission_percent, role').eq('is_active', true).order('full_name'),
        supabase.from('product_groups').select('id, name, commission_percent').order('name'),
        supabase.from('products').select('id, group_id'),
        supabase.from('sales').select('id').gte('created_at', start).lt('created_at', end),
      ]);

      setCommissions((commRes.data || []) as unknown as CommissionRow[]);
      setSellers((sellerRes.data || []) as SellerRow[]);
      setGroups((groupRes.data || []) as GroupRow[]);
      const map: Record<string, string> = {};
      (prodRes.data || []).forEach((p: { id: string; group_id?: string | null }) => { if (p.group_id) map[p.id] = p.group_id; });
      setProductGroup(map);

      const saleIds = (periodSales.data || []).map((s: { id: string }) => s.id);
      if (saleIds.length > 0) {
        const { data: si } = await supabase
          .from('sale_items')
          .select('product_id, total, commission_value, commission_percent')
          .in('sale_id', saleIds);
        setItems((si || []) as unknown as ItemRow[]);
      } else {
        setItems([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [month, year]);

  const sellerTotals = sellers.map(s => {
    const rows = commissions.filter(c => c.seller_id === s.id);
    const totalSold = rows.reduce((a, c) => a + (Number(c.sale_total) || 0), 0);
    const totalCommission = rows.reduce((a, c) => a + (Number(c.commission_value) || 0), 0);
    return { ...s, salesCount: rows.length, totalSold, totalCommission };
  }).filter(s => s.salesCount > 0 || (Number(s.commission_percent) || 0) > 0);

  const groupTotals = groups.map(g => {
    const rows = items.filter(i => productGroup[i.product_id] === g.id);
    const totalSold = rows.reduce((a, i) => a + (Number(i.total) || 0), 0);
    const totalCommission = rows.reduce((a, i) => {
      const pct = Number(i.commission_percent) || Number(g.commission_percent) || 0;
      return a + (Number(i.commission_value) || (Number(i.total) || 0) * pct / 100);
    }, 0);
    return { ...g, itemsCount: rows.length, totalSold, totalCommission };
  }).filter(g => g.itemsCount > 0);

  const grandSold = commissions.reduce((a, c) => a + (Number(c.sale_total) || 0), 0);
  const grandCommission = commissions.reduce((a, c) => a + (Number(c.commission_value) || 0), 0);
  const grandGroupCommission = groupTotals.reduce((a, g) => a + g.totalCommission, 0);

  const recalc = async () => {
    setLoading(true);
    try {
      const m = Number(month);
      const y = Number(year);
      const start = new Date(y, m - 1, 1).toISOString();
      const end = new Date(y, m, 1).toISOString();
      const { data: sales } = await supabase.from('sales').select('id, seller_id, total, created_at').gte('created_at', start).lt('created_at', end).eq('status', 'concluida');
      if (!sales || sales.length === 0) { toast.info('Nenhuma venda concluída no período'); return; }
      const { data: itemsData } = await supabase.from('sale_items').select('sale_id, product_id, total').in('sale_id', sales.map(s => s.id));
      const { data: prods } = await supabase.from('products').select('id, group_id');
      const { data: grps } = await supabase.from('product_groups').select('id, commission_percent');
      const gPct: Record<string, number> = {};
      (grps || []).forEach((g: { id: string; commission_percent: number }) => { gPct[g.id] = Number(g.commission_percent) || 0; });
      const pGroup: Record<string, string> = {};
      (prods || []).forEach((p: { id: string; group_id?: string | null }) => { if (p.group_id) pGroup[p.id] = p.group_id; });
      const sellerPct: Record<string, number> = {};
      sellers.forEach(s => { sellerPct[s.id] = Number(s.commission_percent) || 0; });

      const bySale: Record<string, { total: number; commission: number }> = {};
      (itemsData || []).forEach((i: { sale_id: string; product_id: string; total: number }) => {
        const pct = resolveCommissionPercent(gPct[pGroup[i.product_id]], 0);
        const entry = bySale[i.sale_id] || { total: 0, commission: 0 };
        entry.total += Number(i.total) || 0;
        entry.commission += (Number(i.total) || 0) * pct / 100;
        bySale[i.sale_id] = entry;
      });

      await supabase.from('commissions').delete().eq('period_month', m).eq('period_year', y);
      const rows = sales.map(s => {
        const agg = bySale[s.id];
        const pct = agg && agg.total > 0 ? Math.round((agg.commission / agg.total) * 10000) / 100 : (sellerPct[s.seller_id] || 0);
        const value = agg && agg.commission > 0 ? Math.round(agg.commission * 100) / 100 : (Number(s.total) || 0) * pct / 100;
        return {
          seller_id: s.seller_id,
          sale_id: s.id,
          sale_total: Number(s.total) || 0,
          commission_percent: pct,
          commission_value: Math.round(value * 100) / 100,
          period_month: m,
          period_year: y,
        };
      });
      const { error } = await supabase.from('commissions').insert(rows);
      if (error) { toast.error(error.message); return; }
      toast.success(`${rows.length} comissões recalculadas`);
      load();
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2"><Percent className="w-5 h-5 text-primary" />Comissões</h1>
            <p className="text-sm text-muted-foreground text-pretty">Comissão por grupo de produto com fallback para o percentual do vendedor.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
              <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-24 h-9"><SelectValue /></SelectTrigger>
              <SelectContent>{[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
            </Select>
            <Button variant="outline" className="gap-1.5" onClick={recalc} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}Recalcular
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" />Total vendido</p><p className="text-lg font-bold">{money(grandSold)}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" />Comissões registradas</p><p className="text-lg font-bold text-primary">{money(grandCommission)}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground flex items-center gap-1"><Tags className="w-3.5 h-3.5" />Comissão por grupo</p><p className="text-lg font-bold">{money(grandGroupCommission)}</p></CardContent></Card>
        </div>

        <Tabs defaultValue="vendedor">
          <TabsList>
            <TabsTrigger value="vendedor" className="gap-1.5"><Users className="w-3.5 h-3.5" />Por Vendedor</TabsTrigger>
            <TabsTrigger value="grupo" className="gap-1.5"><Tags className="w-3.5 h-3.5" />Por Grupo</TabsTrigger>
          </TabsList>

          <TabsContent value="vendedor" className="mt-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Comissões por Vendedor</CardTitle></CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">Vendedor</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Vendas</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Total Vendido</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Comissão</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">% Médio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
                      {!loading && sellerTotals.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhuma comissão no período</td></tr>}
                      {sellerTotals.map(s => (
                        <tr key={s.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2 font-medium">{s.full_name}</td>
                          <td className="px-4 py-2 text-center">{s.salesCount}</td>
                          <td className="px-4 py-2 text-right">{money(s.totalSold)}</td>
                          <td className="px-4 py-2 text-right font-semibold text-primary">{money(s.totalCommission)}</td>
                          <td className="px-4 py-2 text-right">{s.totalSold > 0 ? ((s.totalCommission / s.totalSold) * 100).toFixed(2) : (Number(s.commission_percent) || 0).toFixed(2)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="grupo" className="mt-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Comissões por Grupo de Produtos</CardTitle></CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">Grupo</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Itens</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Total Vendido</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">% Grupo</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Comissão</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
                      {!loading && groupTotals.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhuma venda com grupo no período</td></tr>}
                      {groupTotals.map(g => (
                        <tr key={g.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2 font-medium">{g.name}</td>
                          <td className="px-4 py-2 text-center">{g.itemsCount}</td>
                          <td className="px-4 py-2 text-right">{money(g.totalSold)}</td>
                          <td className="px-4 py-2 text-right"><Badge variant="outline" className="text-xs">{(Number(g.commission_percent) || 0).toFixed(2)}%</Badge></td>
                          <td className="px-4 py-2 text-right font-semibold text-primary">{money(g.totalCommission)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
