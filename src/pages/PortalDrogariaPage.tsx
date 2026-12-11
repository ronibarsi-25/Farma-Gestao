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
import { toast } from 'sonner';
import { ShoppingBag, RefreshCw, Send, Search, FileInput } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface PortalOrder {
  id: string;
  supplier_name?: string;
  total_amount?: number;
  status: string;
  external_id?: string;
  sent_at?: string;
  confirmed_at?: string;
  created_at: string;
}

const STATUS_LABEL: Record<string, string> = {
  pendente: 'Pendente', enviado: 'Enviado', confirmado: 'Confirmado',
  recebido: 'Recebido', cancelado: 'Cancelado',
};

export default function PortalDrogariaPage() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<PortalOrder[]>([]);
  const [query, setQuery] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => { load(); loadToken(); }, []);

  const load = async () => {
    const { data } = await supabase.from('portal_drogaria_orders')
      .select('*').order('created_at', { ascending: false }).limit(100);
    setOrders((data || []) as PortalOrder[]);
  };

  const loadToken = async () => {
    const { data } = await supabase.from('integration_settings').select('value')
      .eq('key', 'portal_drogaria_token').maybeSingle();
    if (data) setApiToken((data as any).value || '');
  };

  const saveToken = async () => {
    const { error } = await supabase.from('integration_settings').upsert(
      { key: 'portal_drogaria_token', value: apiToken, branch_id: profile?.branch_id || null },
      { onConflict: 'key' }
    );
    if (error) toast.error(error.message); else toast.success('Token salvo!');
  };

  const sync = async () => {
    setSyncing(true);
    // Get purchase orders not yet synced
    const { data: pos } = await supabase.from('purchase_orders')
      .select('*, supplier:suppliers(name)')
      .eq('status', 'aprovado').limit(20);
    let count = 0;
    for (const po of (pos || [])) {
      const existing = orders.find(o => o.external_id === po.id);
      if (!existing) {
        await supabase.from('portal_drogaria_orders').insert({
          purchase_order_id: po.id,
          supplier_name: (po.supplier as any)?.name || 'Desconhecido',
          total_amount: po.total_amount || 0,
          status: 'enviado',
          external_id: po.id,
          sent_at: new Date().toISOString(),
        });
        count++;
      }
    }
    await load();
    toast.success(`Sincronizado! ${count} novo(s) pedido(s) integrado(s).`);
    setSyncing(false);
  };

  const updateStatus = async (id: string, status: string) => {
    const updates: any = { status };
    if (status === 'confirmado') updates.confirmed_at = new Date().toISOString();
    await supabase.from('portal_drogaria_orders').update(updates).eq('id', id);
    load();
    toast.success('Status atualizado');
  };

  const filtered = orders.filter(o =>
    !query || (o.supplier_name || '').toLowerCase().includes(query.toLowerCase()) ||
    (o.external_id || '').includes(query)
  );

  return (
    <MainLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold">Portal da Drogaria</h1>
        </div>

        <Tabs defaultValue="pedidos">
          <TabsList>
            <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
            <TabsTrigger value="precos">Consulta de Preços</TabsTrigger>
            <TabsTrigger value="config">Configuração</TabsTrigger>
          </TabsList>

          <TabsContent value="pedidos">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
                  <CardTitle className="text-base">Pedidos Sincronizados</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input placeholder="Buscar pedido..." className="pl-8 h-8 text-xs w-48"
                        value={query} onChange={e => setQuery(e.target.value)} />
                    </div>
                    <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={load}>
                      <RefreshCw className="w-3 h-3" /> Atualizar
                    </Button>
                    <Button size="sm" className="h-8 gap-1 text-xs" onClick={sync} disabled={syncing}>
                      {syncing ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                      Sincronizar
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs">
                        <th className="px-4 py-2 text-left whitespace-nowrap">Fornecedor</th>
                        <th className="px-4 py-2 text-right whitespace-nowrap">Valor</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Enviado em</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.length === 0 && (
                        <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                          Nenhum pedido sincronizado. Clique em "Sincronizar" para integrar pedidos de compra.
                        </td></tr>
                      )}
                      {filtered.map(o => (
                        <tr key={o.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2 font-medium">{o.supplier_name || '—'}</td>
                          <td className="px-4 py-2 text-right tabular-nums">
                            {o.total_amount != null ? `R$ ${(Number(o.total_amount) || 0).toFixed(2)}` : '—'}
                          </td>
                          <td className="px-4 py-2 text-center">
                            <Badge variant="outline" className="text-xs">{STATUS_LABEL[o.status] || o.status}</Badge>
                          </td>
                          <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                            {o.sent_at ? format(new Date(o.sent_at), "dd/MM/yy HH:mm", { locale: ptBR }) : '—'}
                          </td>
                          <td className="px-4 py-2 text-center">
                            {o.status === 'enviado' && (
                              <Button variant="ghost" size="sm" className="h-7 text-xs"
                                onClick={() => updateStatus(o.id, 'confirmado')}>
                                Confirmar
                              </Button>
                            )}
                            {o.status === 'confirmado' && (
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-success"
                                onClick={() => updateStatus(o.id, 'recebido')}>
                                Recebido
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="precos">
            <Card>
              <CardHeader><CardTitle className="text-base">Consulta de Preços e Disponibilidade</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Buscar produto por nome ou código..." className="pl-9" />
                  </div>
                  <Button className="gap-2 shrink-0" onClick={() => toast.info('Configure o token na aba Configuração para ativar a consulta.')}><Search className="w-4 h-4" /> Consultar</Button>
                </div>
                <div className="bg-muted/50 border rounded p-4 text-sm text-muted-foreground text-center">
                  A consulta de preços em tempo real requer integração ativa com o Portal da Drogaria. Configure o token de acesso na aba "Configuração".
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="config">
            <Card>
              <CardHeader><CardTitle className="text-base">Configuração da Integração</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <Label>Token de Acesso (API Key)</Label>
                  <Input placeholder="Cole aqui o token fornecido pelo Portal da Drogaria"
                    value={apiToken} onChange={e => setApiToken(e.target.value)} />
                </div>
                <div className="bg-muted/50 border rounded p-3 text-xs text-muted-foreground">
                  <FileInput className="inline w-3.5 h-3.5 mr-1" />
                  Para obter o token, acesse o painel do Portal da Drogaria e gere uma chave de integração na seção de API.
                </div>
                <Button onClick={saveToken} className="gap-2">
                  <ShoppingBag className="w-4 h-4" /> Salvar Configuração
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
