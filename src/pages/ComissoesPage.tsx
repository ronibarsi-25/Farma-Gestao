import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign } from 'lucide-react';
import type { Profile } from '@/types';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';

interface CommissionData { name: string; sales: number; commission: number }

export default function ComissoesPage() {
  const [data, setData] = useState<CommissionData[]>([]);
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [employees, setEmployees] = useState<Profile[]>([]);

  const load = async () => {
    const start = startOfMonth(new Date(month + '-01')).toISOString();
    const end = endOfMonth(new Date(month + '-01')).toISOString();
    const { data: sales } = await supabase.from('sales').select('seller_id, total, profiles!sales_seller_id_fkey(full_name, commission_percent)').gte('created_at', start).lte('created_at', end).eq('status', 'concluida');
    const map: Record<string, CommissionData> = {};
    (sales || []).forEach((s: any) => {
      if (!s.seller_id) return;
      const name = s.profiles?.full_name || s.seller_id;
      const pct = s.profiles?.commission_percent || 0;
      if (!map[s.seller_id]) map[s.seller_id] = { name, sales: 0, commission: 0 };
      map[s.seller_id].sales += s.total;
      map[s.seller_id].commission += s.total * pct / 100;
    });
    setData(Object.values(map).sort((a, b) => b.commission - a.commission));
  };
  useEffect(() => { load(); }, [month]);

  const months = Array.from({ length: 6 }, (_, i) => { const d = subMonths(new Date(), i); return { value: format(d, 'yyyy-MM'), label: format(d, 'MM/yyyy') }; });

  const total = data.reduce((a, b) => a + b.commission, 0);

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><DollarSign className="w-5 h-5 text-primary" />Comissões</h1>
        <div className="max-w-xs space-y-1"><Label>Período</Label><Select value={month} onValueChange={setMonth}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="md:col-span-1"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total a Pagar</p><p className="text-2xl font-bold text-primary mt-1">R$ {(Number(total) || 0).toFixed(2)}</p></CardContent></Card>
        </div>
        {data.length > 0 && (
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Comissões por Vendedor</CardTitle></CardHeader>
            <CardContent><div className="w-full min-w-0 overflow-hidden h-48"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}><CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `R$${v}`} /><YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} /><Tooltip formatter={(v: number) => [`R$ ${(Number(v) || 0).toFixed(2)}`]} /><Bar dataKey="commission" fill="hsl(var(--chart-1))" name="Comissão" /></BarChart></ResponsiveContainer></div></CardContent>
          </Card>
        )}
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Vendedor</th><th className="px-4 py-2 text-right whitespace-nowrap">Total Vendas</th><th className="px-4 py-2 text-right whitespace-nowrap">Comissão</th></tr></thead>
          <tbody>{data.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">Nenhuma comissão no período</td></tr>}
            {data.map(d => <tr key={d.name} className="border-t hover:bg-muted/50"><td className="px-4 py-2 font-medium">{d.name}</td><td className="px-4 py-2 text-right">R$ {(Number(d.sales) || 0).toFixed(2)}</td><td className="px-4 py-2 text-right font-bold text-success">R$ {(Number(d.commission) || 0).toFixed(2)}</td></tr>)}
          </tbody></table></div></CardContent></Card>
      </div>
    </MainLayout>
  );
}
