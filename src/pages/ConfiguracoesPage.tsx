import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Settings, Bell, Plug, Download, Loader2 } from 'lucide-react';

interface ConfigData { key: string; value: string }

export default function ConfiguracoesPage() {
  const [configs, setConfigs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);

  const downloadBackup = async () => {
    setBackupLoading(true);
    try {
      const tables = [
        'clients', 'client_addresses', 'products', 'suppliers', 'sales', 'sale_items',
        'payment_splits', 'profiles', 'configurations', 'cash_registers', 'accounts_receivable',
        'accounts_payable', 'credit_sales', 'credit_payments', 'prescriptions', 'deliveries',
        'campaigns', 'campaign_products', 'cashback_rules', 'loyalty_rules', 'stock_movements',
        'stock_entries', 'stock_entry_items', 'branches', 'pre_sales', 'pre_sale_items',
        'purchase_orders', 'purchase_order_items', 'invoices', 'nfe_attempts', 'sngpc_entries',
        'farmacia_popular_sales', 'epharma_sales', 'portal_drogaria_orders', 'catalog_orders',
        'manipulation_formulas', 'manipulation_orders', 'telemedicine_appointments', 'time_clocks',
        'timeclock_entries', 'training_modules', 'training_assignments', 'reverse_logistics',
        'temperature_readings', 'health_plans', 'commissions', 'client_segments', 'chatbot_faqs',
        'notification_templates', 'integration_settings', 'pickup_schedules', 'role_permissions',
      ];
      const dataMap: Record<string, unknown> = {};
      for (const table of tables) {
        const { data, error } = await supabase.from(table).select('*').limit(5000);
        dataMap[table] = error ? { error: error.message } : (data ?? []);
      }
      const backup = {
        app: 'FarmaGestao',
        generated_at: new Date().toISOString(),
        tables: dataMap,
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `farmagestao-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Backup gerado com sucesso!');
    } catch {
      toast.error('Erro ao gerar backup. Tente novamente.');
    } finally {
      setBackupLoading(false);
    }
  };

  const load = async () => {
    const { data } = await supabase.from('configurations').select('key, value');
    const map: Record<string, string> = {};
    (data || []).forEach((c: ConfigData) => { map[c.key] = c.value; });
    setConfigs(map);
  };
  useEffect(() => { load(); }, []);

  const set = (key: string, value: string) => setConfigs(c => ({ ...c, [key]: value }));

  const save = async (keys: string[]) => {
    setLoading(true);
    for (const key of keys) {
      const { data: existing } = await supabase.from('configurations').select('id').eq('key', key).maybeSingle();
      if (existing) { await supabase.from('configurations').update({ value: configs[key] || '' }).eq('key', key); }
      else { await supabase.from('configurations').insert({ key, value: configs[key] || '' }); }
    }
    toast.success('Configurações salvas');
    setLoading(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><Settings className="w-5 h-5 text-primary" />Configurações</h1>
        <Tabs defaultValue="integracoes">
          <TabsList><TabsTrigger value="integracoes">Integrações</TabsTrigger><TabsTrigger value="notificacoes">Notificações</TabsTrigger><TabsTrigger value="farmacia">Farmácia</TabsTrigger><TabsTrigger value="backup">Backup</TabsTrigger></TabsList>

          <TabsContent value="integracoes">
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Plug className="w-4 h-4" />Nota Fiscal Eletrônica (NF-e)</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1"><Label>Chave de API</Label><Input type="password" value={configs['nfe_api_key'] || ''} onChange={e => set('nfe_api_key', e.target.value)} placeholder="Chave da API de NF-e" /></div>
                  <div className="space-y-1"><Label>URL do Serviço</Label><Input value={configs['nfe_service_url'] || ''} onChange={e => set('nfe_service_url', e.target.value)} placeholder="https://..." /></div>
                  <Button size="sm" onClick={() => save(['nfe_api_key', 'nfe_service_url'])} disabled={loading}>Salvar</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">iFood / Rappi (Delivery)</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1"><Label>Token iFood</Label><Input type="password" value={configs['ifood_token'] || ''} onChange={e => set('ifood_token', e.target.value)} /></div>
                  <div className="space-y-1"><Label>Token Rappi</Label><Input type="password" value={configs['rappi_token'] || ''} onChange={e => set('rappi_token', e.target.value)} /></div>
                  <Button size="sm" onClick={() => save(['ifood_token', 'rappi_token'])} disabled={loading}>Salvar</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Contabilidade</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1"><Label>Sistema Contábil</Label><Input value={configs['accounting_system'] || ''} onChange={e => set('accounting_system', e.target.value)} placeholder="Ex: Contaazul, Omie..." /></div>
                  <div className="space-y-1"><Label>Chave de Integração</Label><Input type="password" value={configs['accounting_api_key'] || ''} onChange={e => set('accounting_api_key', e.target.value)} /></div>
                  <Button size="sm" onClick={() => save(['accounting_system', 'accounting_api_key'])} disabled={loading}>Salvar</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Balanças Eletrônicas</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1"><Label>Modelo da Balança</Label><Input value={configs['scale_model'] || ''} onChange={e => set('scale_model', e.target.value)} placeholder="Ex: Toledo, Filizola..." /></div>
                  <div className="space-y-1"><Label>Porta COM</Label><Input value={configs['scale_port'] || ''} onChange={e => set('scale_port', e.target.value)} placeholder="Ex: COM1, /dev/ttyS0" /></div>
                  <Button size="sm" onClick={() => save(['scale_model', 'scale_port'])} disabled={loading}>Salvar</Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="notificacoes">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Bell className="w-4 h-4" />Configurações de Notificações</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1"><Label>Chave API SMS (ex: Twilio)</Label><Input type="password" value={configs['sms_api_key'] || ''} onChange={e => set('sms_api_key', e.target.value)} /></div>
                <div className="space-y-1"><Label>De (número SMS)</Label><Input value={configs['sms_from'] || ''} onChange={e => set('sms_from', e.target.value)} /></div>
                <div className="space-y-1"><Label>SMTP Host (E-mail)</Label><Input value={configs['smtp_host'] || ''} onChange={e => set('smtp_host', e.target.value)} /></div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1"><Label>SMTP Usuário</Label><Input value={configs['smtp_user'] || ''} onChange={e => set('smtp_user', e.target.value)} /></div>
                  <div className="space-y-1"><Label>SMTP Senha</Label><Input type="password" value={configs['smtp_password'] || ''} onChange={e => set('smtp_password', e.target.value)} /></div>
                </div>
                <div className="space-y-2 pt-1">
                  <p className="text-sm font-medium">Alertas Automáticos</p>
                  {[['notify_expiry', 'Vencimento de produtos (90 dias)'], ['notify_low_stock', 'Estoque baixo'], ['notify_crediario', 'Crediário vencendo'], ['notify_temperature', 'Temperatura fora da faixa']].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer text-sm">
                      <Checkbox checked={configs[key] === 'true'} onCheckedChange={v => set(key, v ? 'true' : 'false')} />
                      {label}
                    </label>
                  ))}
                </div>
                <Button size="sm" onClick={() => save(['sms_api_key', 'sms_from', 'smtp_host', 'smtp_user', 'smtp_password', 'notify_expiry', 'notify_low_stock', 'notify_crediario', 'notify_temperature'])} disabled={loading}>Salvar Notificações</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="farmacia">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Dados da Farmácia</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1"><Label>Nome da Farmácia</Label><Input value={configs['pharmacy_name'] || ''} onChange={e => set('pharmacy_name', e.target.value)} /></div>
                <div className="space-y-1"><Label>CNPJ</Label><Input value={configs['pharmacy_cnpj'] || ''} onChange={e => set('pharmacy_cnpj', e.target.value)} /></div>
                <div className="space-y-1"><Label>Endereço</Label><Input value={configs['pharmacy_address'] || ''} onChange={e => set('pharmacy_address', e.target.value)} /></div>
                <div className="space-y-1"><Label>Telefone</Label><Input value={configs['pharmacy_phone'] || ''} onChange={e => set('pharmacy_phone', e.target.value)} /></div>
                <div className="space-y-1"><Label>E-mail</Label><Input value={configs['pharmacy_email'] || ''} onChange={e => set('pharmacy_email', e.target.value)} /></div>
                <div className="space-y-1"><Label>Farmacêutico Responsável (CRF)</Label><Input value={configs['pharmacist_crf'] || ''} onChange={e => set('pharmacist_crf', e.target.value)} /></div>
                <Button size="sm" onClick={() => save(['pharmacy_name', 'pharmacy_cnpj', 'pharmacy_address', 'pharmacy_phone', 'pharmacy_email', 'pharmacist_crf'])} disabled={loading}>Salvar</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="backup">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Download className="w-4 h-4" />Backup de Dados
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground text-pretty">
                  Exporte todos os dados do sistema (clientes, endereços, produtos, vendas,
                  financeiro, estoque e configurações) em um arquivo .json para guardar em local seguro.
                </p>
                <Button size="sm" className="gap-2" onClick={downloadBackup} disabled={backupLoading}>
                  {backupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {backupLoading ? 'Gerando backup...' : 'Baixar Backup (.json)'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
