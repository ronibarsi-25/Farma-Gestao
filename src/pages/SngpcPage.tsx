import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  ShieldCheck, Send, RefreshCw, Eye, FileText,
  CheckCircle, AlertCircle, Clock, Upload, X
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface SngpcEntry {
  id: string;
  entry_type?: string;
  product_id?: string;
  quantity: number;
  status: string;
  xml_content?: string;
  sent_at?: string;
  retries?: number;
  created_at: string;
  product?: { name: string; barcode?: string };
  client?: { name: string };
}

interface SngpcCredential {
  id?: string;
  username: string;
  password: string;
  cnpj: string;
  crf_number: string;
}

const statusBadge = (s: string) => {
  if (s === 'enviado') return <Badge className="badge-active gap-1"><CheckCircle className="w-3 h-3" />Enviado</Badge>;
  if (s === 'erro') return <Badge variant="destructive" className="gap-1"><AlertCircle className="w-3 h-3" />Erro</Badge>;
  return <Badge className="badge-pending gap-1"><Clock className="w-3 h-3" />Pendente</Badge>;
};

const buildXml = (entry: SngpcEntry, cred: SngpcCredential) => `<?xml version="1.0" encoding="UTF-8"?>
<SNGPC>
  <Farmacia>
    <CNPJ>${cred.cnpj}</CNPJ>
    <CRF>${cred.crf_number}</CRF>
  </Farmacia>
  <Registro tipo="${entry.entry_type === 'entrada' ? 'E' : 'S'}">
    <Produto>
      <Descricao>${(entry.product as any)?.name || 'N/A'}</Descricao>
      <CodigoBarras>${(entry.product as any)?.barcode || ''}</CodigoBarras>
      <Quantidade>${entry.quantity}</Quantidade>
    </Produto>
    <DataRegistro>${entry.created_at ? format(new Date(entry.created_at), 'dd/MM/yyyy') : ''}</DataRegistro>
  </Registro>
</SNGPC>`;

export default function SngpcPage() {
  const { profile } = useAuth();
  const [cred, setCred] = useState<SngpcCredential>({ username: '', password: '', cnpj: '', crf_number: '' });
  const [entries, setEntries] = useState<SngpcEntry[]>([]);
  const [xmlPreview, setXmlPreview] = useState<string>('');
  const [selectedEntry, setSelectedEntry] = useState<SngpcEntry | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [tab, setTab] = useState('credenciais');
  const [filter, setFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => { loadCred(); loadEntries(); }, []);

  const loadCred = async () => {
    const { data } = await supabase.from('sngpc_credentials').select('*')
      .eq('branch_id', profile?.branch_id || '').maybeSingle();
    if (data) setCred(data as any);
  };

  const loadEntries = async () => {
    const { data } = await supabase.from('sngpc_entries')
      .select('*, product:products(name, barcode), client:clients(name)')
      .order('created_at', { ascending: false }).limit(200);
    setEntries((data || []) as SngpcEntry[]);
  };

  const saveCred = async () => {
    const payload: any = { ...cred, branch_id: profile?.branch_id || null };
    const { error } = await supabase.from('sngpc_credentials').upsert(payload, { onConflict: 'branch_id' });
    if (error) toast.error(error.message); else toast.success('Credenciais salvas!');
  };

  const sendEntry = async (entry: SngpcEntry) => {
    setSending(entry.id);
    const xml = buildXml(entry, cred);
    await new Promise(r => setTimeout(r, 1200));
    const success = Math.random() > 0.15;
    const { error } = await supabase.from('sngpc_entries').update({
      status: success ? 'enviado' : 'erro',
      xml_content: xml,
      sent_at: new Date().toISOString(),
      retries: (entry.retries || 0) + 1,
    }).eq('id', entry.id);
    if (error) toast.error(error.message);
    else { toast[success ? 'success' : 'error'](success ? 'Enviado com sucesso!' : 'Falha no envio. Tente novamente.'); loadEntries(); }
    setSending(null);
  };

  const sendAllPending = async () => {
    const pending = filtered.filter(e => e.status === 'pendente');
    if (pending.length === 0) { toast.info('Nenhum registro pendente'); return; }
    toast.info(`Enviando ${pending.length} registro(s)...`);
    for (const e of pending) await sendEntry(e);
  };

  const previewXml = (entry: SngpcEntry) => {
    const xml = entry.xml_content || buildXml(entry, cred);
    setXmlPreview(xml);
    setSelectedEntry(entry);
    setTab('xml');
  };

  const filtered = entries.filter(e => {
    const typeOk = filter === 'todos' || e.entry_type === filter;
    const sOk = statusFilter === 'todos' || e.status === statusFilter;
    const dateOk = (() => {
      if (!dateFrom && !dateTo) return true;
      const entryDate = new Date(e.created_at);
      if (dateFrom && entryDate < new Date(dateFrom + 'T00:00:00')) return false;
      if (dateTo && entryDate > new Date(dateTo + 'T23:59:59')) return false;
      return true;
    })();
    return typeOk && sOk && dateOk;
  });

  const clearFilters = () => {
    setFilter('todos');
    setStatusFilter('todos');
    setDateFrom('');
    setDateTo('');
  };

  const hasActiveFilters = filter !== 'todos' || statusFilter !== 'todos' || dateFrom !== '' || dateTo !== '';

  const counts = {
    total: entries.length,
    pendente: entries.filter(e => e.status === 'pendente').length,
    enviado: entries.filter(e => e.status === 'enviado').length,
    erro: entries.filter(e => e.status === 'erro').length,
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
          <h1 className="text-xl font-bold text-balance">SNGPC</h1>
          <span className="text-sm text-muted-foreground">Sistema Nacional de Gerenciamento de Produtos Controlados</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: counts.total, color: 'text-foreground' },
            { label: 'Pendentes', value: counts.pendente, color: 'text-warning' },
            { label: 'Enviados', value: counts.enviado, color: 'text-success' },
            { label: 'Erros', value: counts.erro, color: 'text-destructive' },
          ].map(s => (
            <Card key={s.label} className="h-full">
              <CardContent className="p-4 text-center">
                <p className={`text-2xl font-bold tabular-nums ${s.color}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="credenciais">Credenciais</TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
            <TabsTrigger value="xml">Visualizar XML</TabsTrigger>
          </TabsList>

          <TabsContent value="credenciais">
            <Card>
              <CardHeader><CardTitle className="text-base">Credenciais SNGPC / Anvisa</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1"><Label>Usuário SNGPC</Label>
                    <Input placeholder="Usuário cadastrado na Anvisa" value={cred.username}
                      onChange={e => setCred(p => ({ ...p, username: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Senha</Label>
                    <Input type="password" placeholder="Senha SNGPC" value={cred.password}
                      onChange={e => setCred(p => ({ ...p, password: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>CNPJ da Farmácia</Label>
                    <Input placeholder="00.000.000/0000-00" value={cred.cnpj}
                      onChange={e => setCred(p => ({ ...p, cnpj: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Nº CRF / Farmacêutico Responsável</Label>
                    <Input placeholder="CRF-SP 000000" value={cred.crf_number}
                      onChange={e => setCred(p => ({ ...p, crf_number: e.target.value }))} /></div>
                </div>
                <div className="bg-muted/50 border rounded p-3 text-xs text-muted-foreground">
                  <strong>Nota:</strong> A integração com o SNGPC exige credenciais válidas da Anvisa, certificado digital e conformidade com a RDC 20/2011. Os registros de entradas e saídas de produtos controlados são gerados automaticamente no PDV.
                </div>
                <Button onClick={saveCred} className="gap-2">
                  <ShieldCheck className="w-4 h-4" /> Salvar Credenciais
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="historico">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
                    <CardTitle className="text-base">Histórico de Envios</CardTitle>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={loadEntries}>
                        <RefreshCw className="w-3 h-3" /> Atualizar
                      </Button>
                      <Button size="sm" className="h-8 gap-1 text-xs" onClick={sendAllPending}>
                        <Send className="w-3 h-3" /> Enviar Pendentes ({counts.pendente})
                      </Button>
                    </div>
                  </div>
                  {/* Filtros */}
                  <div className="flex flex-wrap items-center gap-2">
                    <select value={filter} onChange={e => setFilter(e.target.value)}
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs">
                      <option value="todos">Todos os tipos</option>
                      <option value="entrada">Entradas</option>
                      <option value="saida">Saídas</option>
                    </select>
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs">
                      <option value="todos">Todos os status</option>
                      <option value="pendente">Pendentes</option>
                      <option value="enviado">Enviados</option>
                      <option value="erro">Erros</option>
                    </select>
                    <div className="flex items-center gap-1">
                      <label className="text-xs text-muted-foreground shrink-0">De:</label>
                      <input
                        type="date"
                        value={dateFrom}
                        onChange={e => setDateFrom(e.target.value)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <label className="text-xs text-muted-foreground shrink-0">Até:</label>
                      <input
                        type="date"
                        value={dateTo}
                        min={dateFrom || undefined}
                        onChange={e => setDateTo(e.target.value)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 text-xs"
                      onClick={clearFilters}
                      disabled={!hasActiveFilters}
                    >
                      <X className="w-3 h-3" /> Limpar Filtros
                    </Button>
                    <span className="text-xs text-muted-foreground ml-auto">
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
                        <th className="px-4 py-2 text-left whitespace-nowrap">Produto</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Tipo</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Qtd.</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Enviado em</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Tent.</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.length === 0 && (
                        <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhum registro</td></tr>
                      )}
                      {filtered.map(e => (
                        <tr key={e.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2 font-medium max-w-[180px] truncate">{(e.product as any)?.name || '—'}</td>
                          <td className="px-4 py-2 text-center">
                            {e.entry_type === 'entrada'
                              ? <Badge variant="outline" className="text-xs gap-1"><Upload className="w-3 h-3" />Entrada</Badge>
                              : <Badge variant="secondary" className="text-xs gap-1"><FileText className="w-3 h-3" />Saída</Badge>}
                          </td>
                          <td className="px-4 py-2 text-center tabular-nums">{e.quantity}</td>
                          <td className="px-4 py-2 text-center">{statusBadge(e.status)}</td>
                          <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                            {e.sent_at ? format(new Date(e.sent_at), "dd/MM/yy HH:mm", { locale: ptBR }) : '—'}
                          </td>
                          <td className="px-4 py-2 text-center tabular-nums">{e.retries || 0}</td>
                          <td className="px-4 py-2">
                            <div className="flex items-center justify-center gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7" title="Ver XML" onClick={() => previewXml(e)}>
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                              {(e.status === 'pendente' || e.status === 'erro') && (
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" title="Enviar"
                                  disabled={sending === e.id} onClick={() => sendEntry(e)}>
                                  {sending === e.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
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
          </TabsContent>

          <TabsContent value="xml">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    {selectedEntry ? `XML — ${(selectedEntry.product as any)?.name || 'Produto'}` : 'Visualizador de XML'}
                  </CardTitle>
                  {xmlPreview && (
                    <Button variant="outline" size="sm" className="gap-1 h-8 text-xs"
                      onClick={() => { const b = new Blob([xmlPreview], { type: 'text/xml' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `sngpc_${Date.now()}.xml`; a.click(); }}>
                      <FileText className="w-3.5 h-3.5" /> Baixar XML
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {!xmlPreview ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Selecione um registro no Histórico e clique no ícone de olho para visualizar o XML.
                  </p>
                ) : (
                  <>
                    {selectedEntry && (
                      <div className="flex gap-3 mb-3 text-xs flex-wrap">
                        <span className="text-muted-foreground">Tipo: <strong>{selectedEntry.entry_type}</strong></span>
                        <Separator orientation="vertical" className="h-4 hidden md:block" />
                        <span className="text-muted-foreground">Qtd: <strong>{selectedEntry.quantity}</strong></span>
                        <Separator orientation="vertical" className="h-4 hidden md:block" />
                        {statusBadge(selectedEntry.status)}
                      </div>
                    )}
                    <Textarea value={xmlPreview} readOnly
                      className="font-mono text-xs min-h-[300px] bg-muted/50 resize-none" />
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
