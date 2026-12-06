import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, PieChart, Pie, Cell
} from 'recharts';
import {
  ShoppingCart, Package, AlertTriangle, CreditCard, Truck,
  Thermometer, TrendingUp, DollarSign, Users, Calendar
} from 'lucide-react';
import { format, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { DashboardStats } from '@/types';

const COLORS = [
  'hsl(156,72%,30%)',  /* primary green */
  'hsl(199,80%,28%)',  /* secondary teal */
  'hsl(38,92%,42%)',   /* warning amber */
  'hsl(0,72%,45%)',    /* destructive red */
  'hsl(270,50%,48%)',  /* chart-5 purple */
];

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    salesToday: 0, salesCount: 0, lowStockCount: 0,
    expiringCount: 0, openCreditCount: 0, pendingDeliveries: 0, temperatureAlerts: 0
  });
  const [salesChart, setSalesChart] = useState<{ day: string; total: number }[]>([]);
  const [categoryChart, setCategoryChart] = useState<{ name: string; value: number }[]>([]);
  const [topProducts, setTopProducts] = useState<{ name: string; qty: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const thirtyDaysAgo = format(subDays(new Date(), 30), 'yyyy-MM-dd');
    const ninetyDaysAhead = format(new Date(Date.now() + 90 * 86400000), 'yyyy-MM-dd');

    const [salesRes, lowStockRes, expiringRes, creditRes, deliveryRes, tempRes] = await Promise.all([
      supabase.from('sales').select('total, created_at').gte('created_at', thirtyDaysAgo),
      // Fetch stock + min_stock to compare column-vs-column client-side (Supabase REST doesn't support col-vs-col filter)
      supabase.from('products').select('id, stock_quantity, min_stock').eq('is_active', true).limit(1000),
      supabase.from('products').select('id', { count: 'exact' }).lte('expiry_date', ninetyDaysAhead).gte('expiry_date', today),
      supabase.from('credit_sales').select('id', { count: 'exact' }).eq('status', 'aberto'),
      supabase.from('deliveries').select('id', { count: 'exact' }).eq('status', 'pendente'),
      supabase.from('temperature_readings').select('id', { count: 'exact' }).eq('is_alert', true).gte('recorded_at', `${today}T00:00:00`),
    ]);

    const sales = salesRes.data || [];
    const todaySales = sales.filter(s => s.created_at.startsWith(today));
    const todayTotal = todaySales.reduce((a, b) => a + (b.total || 0), 0);

    // Count products where stock_quantity <= min_stock
    const lowStockCount = (lowStockRes.data || []).filter(
      (p) => p.stock_quantity <= p.min_stock
    ).length;

    // Build last-7-days chart
    const days7: { day: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
      const label = format(subDays(new Date(), i), 'dd/MM', { locale: ptBR });
      const total = sales.filter(s => s.created_at.startsWith(d)).reduce((a, b) => a + (b.total || 0), 0);
      days7.push({ day: label, total: Math.round(total * 100) / 100 });
    }

    setStats({
      salesToday: todayTotal,
      salesCount: todaySales.length,
      lowStockCount,
      expiringCount: expiringRes.count || 0,
      openCreditCount: creditRes.count || 0,
      pendingDeliveries: deliveryRes.count || 0,
      temperatureAlerts: tempRes.count || 0,
    });
    setSalesChart(days7);

    // Category breakdown from products
    const { data: prodCats } = await supabase.from('products').select('category').eq('is_active', true);
    const cats: Record<string, number> = {};
    (prodCats || []).forEach(p => { cats[p.category] = (cats[p.category] || 0) + 1; });
    setCategoryChart(Object.entries(cats).map(([name, value]) => ({ name, value })));

    // Top products by sale items
    const { data: saleItems } = await supabase
      .from('sale_items')
      .select('quantity, product_id, products!sale_items_product_id_fkey(name)')
      .order('quantity', { ascending: false })
      .limit(100);

    const prodMap: Record<string, { name: string; qty: number }> = {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (saleItems || []).forEach((item: any) => {
      const name = item.products?.name || item.product_id;
      if (!prodMap[name]) prodMap[name] = { name, qty: 0 };
      prodMap[name].qty += item.quantity;
    });
    const top5 = Object.values(prodMap).sort((a, b) => b.qty - a.qty).slice(0, 5);
    setTopProducts(top5);
    setLoading(false);
  };

  const kpis = [
    {
      title: 'Vendas Hoje', value: `R$ ${stats.salesToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      sub: `${stats.salesCount} transações`, icon: DollarSign, color: 'text-primary', bg: 'bg-primary/10'
    },
    {
      title: 'Estoque Baixo', value: stats.lowStockCount, sub: 'produtos abaixo do mínimo',
      icon: Package, color: 'text-warning', bg: 'bg-warning/10', alert: stats.lowStockCount > 0
    },
    {
      title: 'Vencendo (90d)', value: stats.expiringCount, sub: 'produtos próximos ao vencimento',
      icon: AlertTriangle, color: 'text-destructive', bg: 'bg-destructive/10', alert: stats.expiringCount > 0
    },
    {
      title: 'Crediário Aberto', value: stats.openCreditCount, sub: 'contas em aberto',
      icon: CreditCard, color: 'text-secondary', bg: 'bg-secondary/10'
    },
    {
      title: 'Entregas Pendentes', value: stats.pendingDeliveries, sub: 'aguardando envio',
      icon: Truck, color: 'text-primary', bg: 'bg-primary/10'
    },
    {
      title: 'Alertas Temperatura', value: stats.temperatureAlerts, sub: 'hoje',
      icon: Thermometer, color: 'text-destructive', bg: 'bg-destructive/10', alert: stats.temperatureAlerts > 0
    },
  ];

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2 border-solid border-[#6c9cda] bg-[#da0e55f7] bg-none border-[0px] border-[#366eb6]">
          <div>
            <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              {format(new Date(), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </p>
          </div>
          <Badge variant="outline" className="gap-1">
            <Calendar className="w-3 h-3" />
            Atualizado agora
          </Badge>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {kpis.map((k, i) => (
            <Card key={i} className="h-full">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground truncate">{k.title}</p>
                    <p className="text-xl font-bold mt-1 text-foreground">{loading ? '...' : k.value}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 text-pretty">{k.sub}</p>
                  </div>
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${k.bg}`}>
                    <k.icon className={`w-5 h-5 ${k.color}`} />
                  </div>
                </div>
                {k.alert && (
                  <Badge variant="destructive" className="mt-2 text-xs">Atenção</Badge>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Sales last 7 days */}
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Vendas – Últimos 7 Dias
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="w-full min-w-0 overflow-hidden h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesChart} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={55} tickFormatter={v => `R$${v}`} />
                    <Tooltip formatter={(v: number) => [`R$ ${(Number(v) || 0).toFixed(2)}`, 'Vendas']} />
                    <Bar dataKey="total" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Product categories */}
          <Card className="h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-primary" />
                Categorias de Produtos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="w-full min-w-0 overflow-hidden h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryChart} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }) => `${name} ${(Number(percent * 100) || 0).toFixed(0)}%`}>
                      {categoryChart.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top products */}
        {topProducts.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Produtos Mais Vendidos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="w-full min-w-0 overflow-hidden h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProducts} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                    <Tooltip />
                    <Bar dataKey="qty" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} name="Qtd." />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}
