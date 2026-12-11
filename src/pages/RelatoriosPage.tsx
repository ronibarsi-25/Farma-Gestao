import { useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { FileText, Download, BarChart3 } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';

type ReportType = 'vendas' | 'estoque' | 'validade' | 'crediario' | 'comissoes';

export default function RelatoriosPage() {
  const [type, setType] = useState<ReportType>('vendas');
  const [period, setPeriod] = useState(format(new Date(), 'yyyy-MM'));
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    const start = startOfMonth(new Date(period + '-01')).toISOString();
    const end = endOfMonth(new Date(period + '-01')).toISOString();

    if (type === 'vendas') {
      const { data } = await supabase.from('sales').select('sale_number, total, payment_method, status, created_at, profiles!sales_seller_id_fkey(full_name)').gte('created_at', start).lte('created_at', end).order('created_at', { ascending: false });
      return { headers: ['Nº Venda', 'Valor (R$)', 'Pagamento', 'Vendedor', 'Data', 'Status'], rows: // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (data || []).map((s: any) => [s.sale_number, (Number(s.total) || 0).toFixed(2), s.payment_method, s.profiles?.full_name || '-', new Date(s.created_at).toLocaleDateString('pt-BR'), s.status]) };
    }
    if (type === 'estoque') {
      const { data } = await supabase.from('products').select('name, category, stock_quantity, min_stock, price').eq('is_active', true).order('name');
      return { headers: ['Produto', 'Categoria', 'Estoque', 'Mínimo', 'Preço (R$)'], rows: (data || []).map((p: { name: string; category: string; stock_quantity: number; min_stock: number; price: number }) => [p.name, p.category, p.stock_quantity, p.min_stock, (Number(p.price) || 0).toFixed(2)]) };
    }
    if (type === 'validade') {
      const future = new Date(Date.now() + 90 * 86400000).toISOString();
      const { data } = await supabase.from('products').select('name, batch_number, expiry_date, stock_quantity').eq('is_active', true).not('expiry_date', 'is', null).lt('expiry_date', future).gt('stock_quantity', 0).order('expiry_date');
      return { headers: ['Produto', 'Lote', 'Validade', 'Qtd.'], rows: // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (data || []).map((b: any) => [b.name || '-', b.batch_number, new Date(b.expiry_date).toLocaleDateString('pt-BR'), b.stock_quantity]) };
    }
    if (type === 'crediario') {
      const { data } = await supabase.from('credit_sales').select('*, client:clients(name)').eq('status', 'aberto').order('due_date');
      return { headers: ['Cliente', 'Parcela', 'Vencimento', 'Valor (R$)', 'Status'], rows: (data || []).map((c: any) => [c.client?.name || '-', c.installments, new Date(c.due_date).toLocaleDateString('pt-BR'), (Number(c.installment_amount) || 0).toFixed(2) || '0.00', c.status]) };
    }
    if (type === 'comissoes') {
      const { data } = await supabase.from('sales').select('total, profiles!sales_seller_id_fkey(full_name, commission_percent)').gte('created_at', start).lte('created_at', end).eq('status', 'concluida');
      const map: Record<string, { name: string; sales: number; commission: number }> = {};
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (data || []).forEach((s: any) => {
        const name = s.profiles?.full_name || 'Desconhecido';
        if (!map[name]) map[name] = { name, sales: 0, commission: 0 };
        map[name].sales += s.total;
        map[name].commission += s.total * (s.profiles?.commission_percent || 0) / 100;
      });
      return { headers: ['Vendedor', 'Total Vendas (R$)', 'Comissão (R$)'], rows: Object.values(map).map(d => [d.name, (Number(d.sales) || 0).toFixed(2), (Number(d.commission) || 0).toFixed(2)]) };
    }
    return { headers: [], rows: [] };
  };

  const exportXLSX = async () => {
    setLoading(true);
    try {
      const { headers, rows } = await fetchData();
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, type);
      XLSX.writeFile(wb, `relatorio_${type}_${period}.xlsx`);
      toast.success('Exportado para Excel');
    } catch { toast.error('Erro ao exportar'); }
    setLoading(false);
  };

  const exportPDF = async () => {
    setLoading(true);
    try {
      const { headers, rows } = await fetchData();
      const doc = new jsPDF();
      doc.setFontSize(14);
      doc.text(`Relatório: ${type.toUpperCase()} – ${period}`, 14, 16);
      autoTable(doc, { head: [headers], body: rows, startY: 22, styles: { fontSize: 9 } });
      doc.save(`relatorio_${type}_${period}.pdf`);
      toast.success('Exportado para PDF');
    } catch { toast.error('Erro ao exportar'); }
    setLoading(false);
  };

  const types: { value: ReportType; label: string }[] = [
    { value: 'vendas', label: 'Vendas por Período' }, { value: 'estoque', label: 'Estoque Atual' },
    { value: 'validade', label: 'Controle de Validade' }, { value: 'crediario', label: 'Crediário em Aberto' },
    { value: 'comissoes', label: 'Comissões' },
  ];
  const months = Array.from({ length: 6 }, (_, i) => { const d = subMonths(new Date(), i); return { value: format(d, 'yyyy-MM'), label: format(d, 'MM/yyyy') }; });

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary" />Relatórios</h1>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><FileText className="w-4 h-4" />Gerar Relatório</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="space-y-1"><Label>Tipo de Relatório</Label><Select value={type} onValueChange={v => setType(v as ReportType)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{types.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1"><Label>Período</Label><Select value={period} onValueChange={setPeriod}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <div className="flex gap-2">
              <Button onClick={exportPDF} disabled={loading} className="gap-2"><Download className="w-4 h-4" />Exportar PDF</Button>
              <Button variant="outline" onClick={exportXLSX} disabled={loading} className="gap-2"><Download className="w-4 h-4" />Exportar Excel</Button>
            </div>
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {types.map(t => (
            <Card key={t.value} className="h-full">
              <CardContent className="p-4 flex items-center gap-3">
                <FileText className="w-8 h-8 text-primary/50 shrink-0" />
                <div>
                  <p className="font-medium text-sm">{t.label}</p>
                  <p className="text-xs text-muted-foreground">Exportar em PDF ou Excel</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}
