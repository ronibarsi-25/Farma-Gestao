import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  Receipt, Download, X, RefreshCw, Plus, Send,
  Clock, AlertCircle, Eye, FileText, Zap,
  History, Settings, WifiOff, RotateCcw, ShieldAlert, ShieldCheck, Printer,
} from 'lucide-react';
import DanfeViewer from '@/components/nfe/DanfeViewer';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface SaleOption {
  id: string;
  sale_number: string;
  total: number;
  created_at: string;
  client?: { name: string } | null;
  has_invoice: boolean;
}

interface InvoiceRow {
  id: string;
  sale_id?: string;
  invoice_number?: string;
  series?: string;
  access_key?: string;
  xml_url?: string;
  pdf_url?: string;
  status: string;
  sefaz_code?: string;
  sefaz_message?: string;
  environment?: string;
  retry_count?: number;
  last_attempt_at?: string;
  issued_at?: string;
  created_at: string;
  sale?: { sale_number: string; total: number; client?: { name: string } | null } | null;
}

interface NfeAttempt {
  id: string;
  invoice_id: string;
  status: string;
  sefaz_code?: string;
  sefaz_message?: string;
  attempted_at: string;
}

interface EmitterConfig {
  cnpj: string;
  name: string;
  ie: string;
  crt: string;
  uf: string;
}

function genAccessKey(series: string, nfNum: string): string {
  const now = new Date();
  const base = `35${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const cnpj = '00000000000000';
  const mod = '55';
  const nFNum = nfNum.padStart(9, '0');
  const serie = series.padStart(3, '0');
  const raw = `${base}${cnpj}${mod}${serie}${nFNum}1`;
  const padded = raw.padEnd(43, '0');
  return padded + '0';
}

function genInvoiceNumber(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

const statusBadge = (s: string) => {
  if (s === 'emitida') return <Badge className="badge-active gap-1 text-xs"><ShieldCheck className="w-3 h-3" />Autorizada</Badge>;
  if (s === 'cancelada') return <Badge variant="destructive" className="gap-1 text-xs"><X className="w-3 h-3" />Cancelada</Badge>;
  if (s === 'rejeitada') return <Badge className="gap-1 text-xs bg-destructive/10 text-destructive border-destructive/30 border"><ShieldAlert className="w-3 h-3" />Rejeitada</Badge>;
  if (s === 'denegada') return <Badge className="gap-1 text-xs bg-warning/10 text-warning border-warning/30 border"><AlertCircle className="w-3 h-3" />Denegada</Badge>;
  if (s === 'processamento') return <Badge className="gap-1 text-xs bg-primary/10 text-primary border-primary/30 border"><Clock className="w-3 h-3" />Processando</Badge>;
  if (s === 'enviando') return <Badge variant="outline" className="gap-1 text-xs"><RefreshCw className="w-3 h-3 animate-spin" />Enviando</Badge>;
  return <Badge variant="outline" className="gap-1 text-xs"><Clock className="w-3 h-3" />Pendente</Badge>;
};

const DEFAULT_EMITTER: EmitterConfig = {
  cnpj: '00000000000000',
  name: 'FARMÁCIA EXEMPLO LTDA',
  ie: '111111111111',
  crt: '1',
  uf: '35',
};

export default function NfePage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [sales, setSales] = useState<SaleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [emitting, setEmitting] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [environment, setEnvironment] = useState<'homologacao' | 'producao'>('homologacao');

  // Dialogs
  const [showEmitDialog, setShowEmitDialog] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState('');
  const [selectedSeries, setSelectedSeries] = useState('001');

  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRow | null>(null);
  const [attempts, setAttempts] = useState<NfeAttempt[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);

  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [emitter, setEmitter] = useState<EmitterConfig>({ ...DEFAULT_EMITTER });

  // DANFE
  const [showDanfe, setShowDanfe] = useState(false);
  const [danfeInvoiceId, setDanfeInvoiceId] = useState<string | null>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [{ data: invData }, { data: saleData }] = await Promise.all([
      supabase
        .from('invoices')
        .select('*, sale:sales(sale_number, total, client:clients(name))')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('sales')
        .select('id, sale_number, total, created_at, client:clients(name)')
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    const invRows = (invData || []) as InvoiceRow[];
    setInvoices(invRows);

    const issuedSaleIds = new Set(
      invRows.filter(i => i.status !== 'cancelada' && i.status !== 'rejeitada').map(i => i.sale_id)
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const saleRows: SaleOption[] = ((saleData || []) as any[]).map((s) => ({
      id: s.id as string,
      sale_number: s.sale_number as string,
      total: s.total as number,
      created_at: s.created_at as string,
      client: Array.isArray(s.client) ? (s.client[0] ?? null) : (s.client ?? null),
      has_invoice: issuedSaleIds.has(s.id as string),
    }));
    setSales(saleRows);
    setLoading(false);
  };

  const loadAttempts = async (invoiceId: string) => {
    setLoadingAttempts(true);
    const { data } = await supabase
      .from('nfe_attempts')
      .select('*')
      .eq('invoice_id', invoiceId)
      .order('attempted_at', { ascending: false })
      .limit(20);
    setAttempts((data || []) as NfeAttempt[]);
    setLoadingAttempts(false);
  };

  const openDetail = async (inv: InvoiceRow) => {
    setActiveInvoice(inv);
    setShowDetailDialog(true);
    await loadAttempts(inv.id);
  };

  // Emissão via Edge Function SEFAZ
  const transmitSefaz = async (invoiceId: string) => {
    setEmitting(invoiceId);
    try {
      const { data, error } = await supabase.functions.invoke('sefaz-nfe', {
        body: {
          action: 'emit',
          invoice_id: invoiceId,
          emitter,
          environment,
        },
      });

      if (error) {
        const msg = await error?.context?.text().catch(() => error?.message);
        throw new Error(msg || 'Erro na Edge Function');
      }

      if (data?.authorized) {
        toast.success(`NF-e autorizada pela SEFAZ — Cód. ${data.sefaz_code}`);
      } else {
        toast.error(`NF-e ${data?.status || 'rejeitada'} — ${data?.sefaz_code}: ${data?.sefaz_message}`);
      }

      await loadAll();
      if (activeInvoice?.id === invoiceId) await loadAttempts(invoiceId);
    } catch (err) {
      toast.error(`Erro ao transmitir: ${(err as Error).message}`);
      console.error(err);
    } finally {
      setEmitting(null);
    }
  };

  const createAndTransmit = async (saleId: string, series: string) => {
    if (!saleId) { toast.error('Selecione uma venda'); return; }
    setEmitting(saleId);
    try {
      const invoiceNumber = genInvoiceNumber();
      const accessKey = genAccessKey(series, invoiceNumber);

      const { data: inserted, error } = await supabase
        .from('invoices')
        .insert({
          sale_id: saleId,
          invoice_number: invoiceNumber,
          series,
          access_key: accessKey,
          status: 'pendente',
          environment,
        })
        .select('id')
        .maybeSingle();

      if (error || !inserted) throw error || new Error('Falha ao criar nota');

      setShowEmitDialog(false);
      setSelectedSaleId('');
      toast.info('Nota criada, transmitindo ao SEFAZ...');
      await transmitSefaz(inserted.id);
    } catch (err) {
      toast.error('Erro ao emitir NF-e');
      console.error(err);
      setEmitting(null);
    }
  };

  const emitAllPending = async () => {
    const pendingSales = sales.filter(s => !s.has_invoice);
    if (pendingSales.length === 0) { toast.info('Nenhuma venda sem NF-e'); return; }
    toast.info(`Emitindo ${pendingSales.length} NF-e(s)...`);
    for (const s of pendingSales) {
      await createAndTransmit(s.id, '001');
    }
    toast.success(`Emissão em lote concluída!`);
  };

  const cancelInvoice = async (id: string) => {
    await supabase.from('invoices').update({ status: 'cancelada' }).eq('id', id);
    toast.success('NF-e cancelada');
    setShowDetailDialog(false);
    loadAll();
  };

  const downloadXml = (inv: InvoiceRow) => {
    if (!inv.xml_url) { toast.error('XML não disponível'); return; }
    const a = document.createElement('a');
    a.href = inv.xml_url;
    a.download = `nfe_${inv.invoice_number || inv.id}.xml`;
    a.click();
  };

  const openDanfe = (inv: InvoiceRow) => {
    setDanfeInvoiceId(inv.id);
    setShowDanfe(true);
  };

  const filtered = invoices.filter(inv => {
    const statusOk = statusFilter === 'todos' || inv.status === statusFilter;
    const q = search.toLowerCase();
    const searchOk = !q
      || inv.invoice_number?.toLowerCase().includes(q)
      || inv.sale?.sale_number?.toLowerCase().includes(q)
      || inv.sale?.client?.name?.toLowerCase().includes(q)
      || inv.access_key?.toLowerCase().includes(q)
      || inv.sefaz_code?.includes(q);
    return statusOk && searchOk;
  });

  const hasFilters = statusFilter !== 'todos' || search !== '';
  const clearFilters = () => { setStatusFilter('todos'); setSearch(''); };

  const counts = {
    total: invoices.length,
    emitida: invoices.filter(i => i.status === 'emitida').length,
    rejeitada: invoices.filter(i => i.status === 'rejeitada').length,
    pendente: sales.filter(s => !s.has_invoice).length,
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-primary shrink-0" />
            <h1 className="text-xl font-bold text-balance">Notas Fiscais Eletrônicas (NF-e)</h1>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            {/* Ambiente badge */}
            <Button
              variant="outline"
              size="sm"
              className={`h-8 gap-1 text-xs font-medium ${environment === 'producao' ? 'border-success text-success' : 'border-warning text-warning'}`}
              onClick={() => setEnvironment(e => e === 'homologacao' ? 'producao' : 'homologacao')}
            >
              {environment === 'producao' ? <ShieldCheck className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {environment === 'producao' ? 'Produção' : 'Homologação'}
            </Button>
            <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setShowConfigDialog(true)}>
              <Settings className="w-3 h-3" /> Emitente
            </Button>
            <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={loadAll}>
              <RefreshCw className="w-3 h-3" /> Atualizar
            </Button>
            <Button variant="outline" size="sm" className="h-8 gap-1 text-xs"
              onClick={emitAllPending} disabled={counts.pendente === 0 || !!emitting}>
              <Zap className="w-3 h-3" /> Emitir Pendentes ({counts.pendente})
            </Button>
            <Button size="sm" className="h-8 gap-1 text-xs" onClick={() => setShowEmitDialog(true)}>
              <Plus className="w-3 h-3" /> Nova NF-e
            </Button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Autorizadas', value: counts.emitida, icon: <ShieldCheck className="w-4 h-4 text-success" /> },
            { label: 'Vendas sem NF-e', value: counts.pendente, icon: <Clock className="w-4 h-4 text-warning" /> },
            { label: 'Rejeitadas', value: counts.rejeitada, icon: <ShieldAlert className="w-4 h-4 text-destructive" /> },
            { label: 'Total no sistema', value: counts.total, icon: <FileText className="w-4 h-4 text-muted-foreground" /> },
          ].map(card => (
            <Card key={card.label} className="h-full">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center shrink-0">
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xl font-bold leading-none">{card.value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 text-pretty">{card.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters + Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
              <CardTitle className="text-base">Histórico de NF-e</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  placeholder="Buscar NF, venda, cliente, cód..."
                  className="h-8 w-full md:w-48 text-xs"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-8 w-full md:w-36 text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os status</SelectItem>
                    <SelectItem value="emitida">Autorizadas</SelectItem>
                    <SelectItem value="pendente">Pendentes</SelectItem>
                    <SelectItem value="rejeitada">Rejeitadas</SelectItem>
                    <SelectItem value="denegada">Denegadas</SelectItem>
                    <SelectItem value="cancelada">Canceladas</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" className="h-8 gap-1 text-xs"
                  onClick={clearFilters} disabled={!hasFilters}>
                  <X className="w-3 h-3" /> Limpar Filtros
                </Button>
                <span className="text-xs text-muted-foreground">
                  {filtered.length} registro{filtered.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Nº NF-e</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Venda</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Valor</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Tentativas</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Cód. SEFAZ</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                    <th className="px-4 py-2 whitespace-nowrap"></th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                        <RefreshCw className="w-4 h-4 animate-spin inline mr-2" />Carregando...
                      </td>
                    </tr>
                  )}
                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                        {hasFilters ? 'Nenhum resultado para os filtros aplicados' : 'Nenhuma nota fiscal no sistema'}
                      </td>
                    </tr>
                  )}
                  {filtered.map(inv => (
                    <tr key={inv.id} className="border-t hover:bg-muted/40 transition-colors">
                      <td className="px-4 py-2 font-mono text-xs font-medium">
                        {inv.invoice_number || inv.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="px-4 py-2 text-xs">{inv.sale?.sale_number || '-'}</td>
                      <td className="px-4 py-2 text-xs max-w-[130px] truncate">
                        {inv.sale?.client?.name || 'Consumidor Final'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-xs">
                        R$ {Number(inv.sale?.total || 0).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-center text-xs text-muted-foreground">
                        {inv.retry_count ?? 0}
                      </td>
                      <td className="px-4 py-2 text-xs">
                        {inv.sefaz_code ? (
                          <span className={`font-mono font-semibold ${inv.sefaz_code === '100' || inv.sefaz_code === '150' ? 'text-success' : 'text-destructive'}`}>
                            {inv.sefaz_code}
                          </span>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-2 text-center">{statusBadge(inv.status)}</td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" title="Detalhes / Histórico"
                            onClick={() => openDetail(inv)}>
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          {inv.status === 'emitida' && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" title="Imprimir DANFE"
                              onClick={() => openDanfe(inv)}>
                              <Printer className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          {inv.xml_url && (
                            <Button variant="ghost" size="icon" className="h-7 w-7" title="Baixar XML"
                              onClick={() => downloadXml(inv)}>
                              <Download className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          {(inv.status === 'rejeitada' || inv.status === 'pendente' || inv.status === 'erro') && (
                            <Button variant="ghost" size="sm" className="h-7 text-xs text-primary gap-1"
                              disabled={emitting === inv.id}
                              onClick={() => transmitSefaz(inv.id)}>
                              {emitting === inv.id
                                ? <RefreshCw className="w-3 h-3 animate-spin" />
                                : <><RotateCcw className="w-3 h-3" />Reenviar</>}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* ── Emit Dialog ── */}
        <Dialog open={showEmitDialog} onOpenChange={setShowEmitDialog}>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Send className="w-4 h-4 text-primary" /> Emitir Nova NF-e
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <label className="text-sm font-normal text-muted-foreground">Venda</label>
                <Select value={selectedSaleId} onValueChange={setSelectedSaleId}>
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Selecione uma venda..." />
                  </SelectTrigger>
                  <SelectContent>
                    {sales.filter(s => !s.has_invoice).length === 0 && (
                      <SelectItem value="none" disabled>Todas as vendas já têm NF-e</SelectItem>
                    )}
                    {sales.filter(s => !s.has_invoice).map(s => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.sale_number} — R$ {(Number(s.total) || 0).toFixed(2)}
                        {s.client?.name ? ` • ${s.client.name}` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-3">
                <div className="space-y-1.5 flex-1">
                  <label className="text-sm font-normal text-muted-foreground">Série</label>
                  <Select value={selectedSeries} onValueChange={setSelectedSeries}>
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="001">001</SelectItem>
                      <SelectItem value="002">002</SelectItem>
                      <SelectItem value="003">003</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 flex-1">
                  <label className="text-sm font-normal text-muted-foreground">Ambiente</label>
                  <div className={`h-9 flex items-center px-3 rounded-md border text-xs font-medium gap-1 ${environment === 'producao' ? 'text-success border-success/40 bg-success/5' : 'text-warning border-warning/40 bg-warning/5'}`}>
                    {environment === 'producao' ? <ShieldCheck className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                    {environment === 'producao' ? 'Produção' : 'Homologação'}
                  </div>
                </div>
              </div>
              {selectedSaleId && (
                <div className="bg-muted/50 rounded-md p-3 text-xs space-y-1.5 border">
                  <p className="font-medium text-muted-foreground">Prévia</p>
                  <Separator />
                  {(() => {
                    const s = sales.find(x => x.id === selectedSaleId);
                    if (!s) return null;
                    return (
                      <>
                        <div className="flex justify-between"><span className="text-muted-foreground">Venda</span><span className="font-mono">{s.sale_number}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Valor</span><span>R$ {(Number(s.total) || 0).toFixed(2)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Série</span><span>{selectedSeries}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Emissão</span><span>{format(new Date(), 'dd/MM/yyyy HH:mm')}</span></div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowEmitDialog(false)}>Cancelar</Button>
              <Button className="gap-1" disabled={!selectedSaleId || !!emitting}
                onClick={() => createAndTransmit(selectedSaleId, selectedSeries)}>
                {emitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Emitir e Transmitir
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Detail Dialog (Histórico de tentativas + rejeição) ── */}
        <Dialog open={showDetailDialog} onOpenChange={v => { setShowDetailDialog(v); if (!v) setActiveInvoice(null); }}>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-sm">
                <History className="w-4 h-4 text-primary" />
                NF-e {activeInvoice?.invoice_number || '—'} — Detalhes e Tentativas
              </DialogTitle>
            </DialogHeader>
            {activeInvoice && (
              <Tabs defaultValue="info">
                <TabsList className="h-8 text-xs">
                  <TabsTrigger value="info" className="text-xs h-7">Informações</TabsTrigger>
                  <TabsTrigger value="history" className="text-xs h-7">Histórico SEFAZ</TabsTrigger>
                </TabsList>

                <TabsContent value="info" className="space-y-3 mt-3">
                  {/* Status + código de erro em destaque */}
                  {activeInvoice.status === 'rejeitada' && (
                    <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 space-y-1">
                      <div className="flex items-center gap-2 text-destructive font-semibold text-sm">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        NF-e Rejeitada pela SEFAZ
                      </div>
                      {activeInvoice.sefaz_code && (
                        <p className="text-xs text-destructive font-mono">
                          Cód. {activeInvoice.sefaz_code} — {activeInvoice.sefaz_message}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        Corrija os dados do emitente em <strong>Configurações → Emitente</strong> e clique em Reenviar.
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      ['Nº NF-e', activeInvoice.invoice_number || '—'],
                      ['Série', activeInvoice.series || '001'],
                      ['Venda', activeInvoice.sale?.sale_number || '—'],
                      ['Valor', `R$ ${Number(activeInvoice.sale?.total || 0).toFixed(2)}`],
                      ['Status', activeInvoice.status],
                      ['Ambiente', activeInvoice.environment || 'homologacao'],
                      ['Tentativas', String(activeInvoice.retry_count ?? 0)],
                      ['Última tentativa', activeInvoice.last_attempt_at
                        ? format(new Date(activeInvoice.last_attempt_at), 'dd/MM/yyyy HH:mm:ss', { locale: ptBR })
                        : '—'],
                    ].map(([label, value]) => (
                      <div key={label} className="bg-muted/40 rounded p-2">
                        <p className="text-muted-foreground">{label}</p>
                        <p className="font-medium truncate">{value}</p>
                      </div>
                    ))}
                  </div>

                  {activeInvoice.access_key && (
                    <div className="bg-muted/40 rounded p-2 text-xs">
                      <p className="text-muted-foreground mb-1">Chave de Acesso</p>
                      <p className="font-mono break-all">{activeInvoice.access_key}</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="history" className="mt-3">
                  {loadingAttempts ? (
                    <div className="py-6 text-center text-muted-foreground text-sm">
                      <RefreshCw className="w-4 h-4 animate-spin inline mr-2" /> Carregando...
                    </div>
                  ) : attempts.length === 0 ? (
                    <p className="py-6 text-center text-muted-foreground text-sm">Nenhuma tentativa registrada</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {attempts.map((at, idx) => (
                        <div key={at.id} className={`rounded-md border p-3 text-xs space-y-1 ${at.status === 'autorizada' || at.status === 'emitida' ? 'border-success/30 bg-success/5' : at.status === 'rejeitada' ? 'border-destructive/30 bg-destructive/5' : 'border-border bg-muted/30'}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-foreground">Tentativa #{attempts.length - idx}</span>
                            <span className="text-muted-foreground">
                              {format(new Date(at.attempted_at), 'dd/MM/yyyy HH:mm:ss', { locale: ptBR })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {statusBadge(at.status)}
                            {at.sefaz_code && (
                              <span className={`font-mono font-bold ${at.sefaz_code === '100' || at.sefaz_code === '150' ? 'text-success' : 'text-destructive'}`}>
                                Cód. {at.sefaz_code}
                              </span>
                            )}
                          </div>
                          {at.sefaz_message && (
                            <p className="text-muted-foreground text-pretty">{at.sefaz_message}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            )}
            <DialogFooter className="flex-wrap gap-2">
              {activeInvoice?.xml_url && (
                <Button variant="outline" size="sm" className="gap-1 text-xs h-8" onClick={() => downloadXml(activeInvoice)}>
                  <Download className="w-3.5 h-3.5" /> Baixar XML
                </Button>
              )}
              {activeInvoice?.status === 'emitida' && (
                <Button variant="outline" size="sm" className="gap-1 text-xs h-8 text-primary border-primary/40"
                  onClick={() => { setShowDetailDialog(false); openDanfe(activeInvoice); }}>
                  <Printer className="w-3.5 h-3.5" /> Imprimir DANFE
                </Button>
              )}
              {activeInvoice && (activeInvoice.status === 'rejeitada' || activeInvoice.status === 'pendente') && (
                <Button size="sm" className="gap-1 text-xs h-8"
                  disabled={emitting === activeInvoice.id}
                  onClick={() => transmitSefaz(activeInvoice.id)}>
                  {emitting === activeInvoice.id
                    ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    : <RotateCcw className="w-3.5 h-3.5" />}
                  Reenviar à SEFAZ
                </Button>
              )}
              {activeInvoice?.status === 'emitida' && (
                <Button variant="outline" size="sm" className="gap-1 text-xs h-8 text-destructive hover:text-destructive"
                  onClick={() => cancelInvoice(activeInvoice.id)}>
                  <X className="w-3.5 h-3.5" /> Cancelar NF-e
                </Button>
              )}
              <Button variant="outline" size="sm" className="h-8 text-xs"
                onClick={() => { setShowDetailDialog(false); setActiveInvoice(null); }}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Emitter Config Dialog ── */}
        <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-sm">
                <Settings className="w-4 h-4 text-primary" /> Dados do Emitente
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-1">
              <p className="text-xs text-muted-foreground">
                Esses dados são enviados ao webservice SEFAZ. Em produção, use o CNPJ e IE reais da farmácia.
              </p>
              {([
                ['cnpj', 'CNPJ (somente números)'],
                ['name', 'Razão Social'],
                ['ie', 'Inscrição Estadual'],
                ['crt', 'CRT (1=Simples, 3=Normal)'],
                ['uf', 'Código UF (ex: 35 = SP)'],
              ] as [keyof EmitterConfig, string][]).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <label className="text-xs text-muted-foreground">{label}</label>
                  <Input
                    className="h-8 text-xs"
                    value={emitter[field]}
                    onChange={e => setEmitter(prev => ({ ...prev, [field]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEmitter({ ...DEFAULT_EMITTER })}>
                Restaurar Padrão
              </Button>
              <Button onClick={() => { setShowConfigDialog(false); toast.success('Dados do emitente salvos'); }}>
                Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── DANFE Viewer ── */}
        {showDanfe && danfeInvoiceId && (
          <DanfeViewer
            invoiceId={danfeInvoiceId}
            emitterName={emitter.name}
            emitterCnpj={emitter.cnpj}
            emitterIe={emitter.ie}
            emitterUf={emitter.uf}
            open={showDanfe}
            onClose={() => { setShowDanfe(false); setDanfeInvoiceId(null); }}
          />
        )}
      </div>
    </MainLayout>
  );
}
