import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import {
  Settings, Bell, Plug, Download, Upload, Loader2, Wrench, Eraser,
  CheckCircle2, AlertTriangle, Database,
} from 'lucide-react';
import { REPAIR_STEPS, repairStep, fieldLabel, type RepairResult } from '@/lib/databaseRepair';

interface ConfigData { key: string; value: string }

const BACKUP_TABLES = [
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

const CACHE_KEEP_KEYS = ['app_license_key', 'app_license_expires', 'device_id'];

export default function ConfiguracoesPage() {
  const [searchParams] = useSearchParams();
  const [configs, setConfigs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [tab, setTab] = useState(searchParams.get('tab') || 'integracoes');

  const [repairing, setRepairing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [results, setResults] = useState<RepairResult[]>([]);
  const repairingRef = useRef(false);

  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState(0);
  const [restoreLog, setRestoreLog] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoRan = useRef(false);

  const downloadBackup = async () => {
    setBackupLoading(true);
    try {
      const dataMap: Record<string, unknown> = {};
      for (const table of BACKUP_TABLES) {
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
      toast.success('Backup completo gerado com sucesso!');
    } catch {
      toast.error('Erro ao gerar backup. Tente novamente.');
    } finally {
      setBackupLoading(false);
    }
  };

  const runRepair = useCallback(async () => {
    if (repairingRef.current) return;
    repairingRef.current = true;
    setRepairing(true);
    setResults([]);
    setProgress(0);
    const acc: RepairResult[] = [];
    try {
      for (let i = 0; i < REPAIR_STEPS.length; i++) {
        const step = REPAIR_STEPS[i];
        setCurrentStep(step.label);
        const res = await repairStep(step);
        acc.push(res);
        setResults([...acc]);
        setProgress(Math.round(((i + 1) / REPAIR_STEPS.length) * 100));
      }
      const total = acc.reduce((s, r) => s + r.total, 0);
      const failed = acc.filter(r => r.error).length;
      if (failed > 0) toast.warning(`Reparo concluído com ${failed} tabela(s) com falha.`);
      else toast.success(`Reparo concluído: ${total} registro(s) normalizado(s).`);
    } finally {
      repairingRef.current = false;
      setRepairing(false);
      setCurrentStep('');
    }
  }, []);

  const clearCache = () => {
    try {
      Object.keys(localStorage).forEach(k => {
        if (CACHE_KEEP_KEYS.includes(k) || k.startsWith('sb-')) return;
        localStorage.removeItem(k);
      });
      sessionStorage.clear();
      toast.success('Cache local limpo. Recarregando o sistema...');
      setTimeout(() => window.location.reload(), 700);
    } catch {
      toast.error('Não foi possível limpar o cache local.');
    }
  };

  const handleRestore = async (file: File) => {
    setRestoring(true);
    setRestoreProgress(0);
    setRestoreLog([]);
    const log: string[] = [];
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const tables = parsed?.tables;
      if (!tables || typeof tables !== 'object') {
        throw new Error('Arquivo inválido: estrutura "tables" não encontrada.');
      }
      const available = BACKUP_TABLES.filter(t => Array.isArray(tables[t]) && tables[t].length > 0);
      if (available.length === 0) throw new Error('O arquivo não contém registros para restaurar.');

      let done = 0;
      for (const table of available) {
        const rows = tables[table] as Record<string, unknown>[];
        let tableOk = true;
        for (let i = 0; i < rows.length; i += 200) {
          const batch = rows.slice(i, i + 200);
          const { error } = await supabase.from(table).upsert(batch);
          if (error) {
            log.push(`✗ ${table}: ${error.message}`);
            tableOk = false;
            break;
          }
        }
        if (tableOk) log.push(`✓ ${table}: ${rows.length} registro(s)`);
        done++;
        setRestoreProgress(Math.round((done / available.length) * 100));
        setRestoreLog([...log]);
      }

      const failures = log.filter(l => l.startsWith('✗')).length;
      if (failures > 0) toast.warning(`Restauração concluída com ${failures} tabela(s) com falha.`);
      else toast.success('Backup restaurado com sucesso!');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao restaurar backup');
    } finally {
      setRestoring(false);
      setRestoreFile(null);
    }
  };

  const load = async () => {
    const { data } = await supabase.from('configurations').select('key, value');
    const map: Record<string, string> = {};
    (data || []).forEach((c: ConfigData) => { map[c.key] = c.value; });
    setConfigs(map);
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (searchParams.get('reparar') === '1' && !autoRan.current) {
      autoRan.current = true;
      setTab('manutencao');
      runRepair();
    }
  }, [searchParams, runRepair]);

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

  const repairSummary = (() => {
    const parts = results.filter(r => r.total > 0).map(r => `${r.total} registro(s) de ${r.label.toLowerCase()}`);
    return parts.length > 0
      ? `${parts.join(', ')} normalizados com sucesso.`
      : 'Nenhuma inconsistência encontrada — banco de dados íntegro.';
  })();

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><Settings className="w-5 h-5 text-primary" />Configurações</h1>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="integracoes">Integrações</TabsTrigger>
            <TabsTrigger value="notificacoes">Notificações</TabsTrigger>
            <TabsTrigger value="farmacia">Farmácia</TabsTrigger>
            <TabsTrigger value="manutencao">Manutenção e Reparo</TabsTrigger>
          </TabsList>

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

          <TabsContent value="manutencao">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Wrench className="w-4 h-4" />Reparador de Tabelas e Diagnóstico
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground text-pretty">
                  Varre as tabelas de Clientes, Produtos, Vendas, Pré-Vendas, Caixa, Estoque e Usuários,
                  corrigindo campos numéricos nulos ou inválidos (preenchendo com 0), status vazios,
                  indicadores de ativação e datas de criação ausentes.
                </p>

                <Button className="gap-2 w-full md:w-auto" onClick={runRepair} disabled={repairing}>
                  {repairing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                  {repairing ? `Verificando ${currentStep}...` : 'Verificar e Reparar Banco de Dados'}
                </Button>

                {(repairing || results.length > 0) && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Progress value={progress} className="h-2" />
                      <p className="text-xs text-muted-foreground">{progress}% concluído</p>
                    </div>
                    <div className="space-y-2">
                      {results.map(r => (
                        <div key={r.table} className="flex items-start gap-2 text-sm">
                          {r.error
                            ? <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                            : <CheckCircle2 className="w-4 h-4 text-success mt-0.5 shrink-0" />}
                          <div className="min-w-0">
                            <p className="font-medium">
                              {r.label}{' '}
                              <span className="text-muted-foreground font-normal">
                                — {r.error ? r.error : `${r.total} registro(s) normalizado(s)`}
                              </span>
                            </p>
                            {!r.error && r.total > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {Object.entries(r.details).filter(([, v]) => v > 0).map(([k, v]) => (
                                  <span key={k} className="text-xs bg-muted rounded px-1.5 py-0.5">{fieldLabel(k)}: {v}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    {!repairing && results.length === REPAIR_STEPS.length && (
                      <div className="rounded-lg border bg-muted/50 p-3">
                        <p className="text-sm font-medium">Reparo concluído</p>
                        <p className="text-sm text-muted-foreground text-pretty">{repairSummary}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="border-t pt-4 space-y-3">
                  <p className="text-sm font-medium">Manutenção e Backup</p>
                  <div className="flex flex-col md:flex-row md:flex-wrap gap-2">
                    <Button variant="outline" className="gap-2" onClick={clearCache}>
                      <Eraser className="w-4 h-4" />Limpar Cache Local e Recarregar
                    </Button>
                    <Button variant="outline" className="gap-2" onClick={downloadBackup} disabled={backupLoading}>
                      {backupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      {backupLoading ? 'Gerando backup...' : 'Exportar Backup Completo (.json)'}
                    </Button>
                    <Button variant="outline" className="gap-2" onClick={() => fileInputRef.current?.click()} disabled={restoring}>
                      {restoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      {restoring ? 'Restaurando...' : 'Restaurar Backup (.json)'}
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) setRestoreFile(f);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {restoring && (
                    <div className="space-y-1">
                      <Progress value={restoreProgress} className="h-2" />
                      <p className="text-xs text-muted-foreground">{restoreProgress}% restaurado</p>
                    </div>
                  )}
                  {restoreLog.length > 0 && (
                    <div className="max-h-40 overflow-y-auto rounded-md border bg-muted/40 p-2 space-y-0.5">
                      {restoreLog.map((line, i) => (
                        <p key={i} className={`text-xs break-words ${line.startsWith('✗') ? 'text-destructive' : 'text-muted-foreground'}`}>{line}</p>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <AlertDialog open={!!restoreFile} onOpenChange={o => { if (!o && !restoring) setRestoreFile(null); }}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar backup?</AlertDialogTitle>
            <AlertDialogDescription>
              O arquivo <strong>{restoreFile?.name}</strong> será importado para o banco de dados.
              Registros com o mesmo ID serão atualizados e novos serão inseridos.
              Recomendamos exportar um backup atual antes de continuar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restoring}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={restoring}
              onClick={() => { if (restoreFile) handleRestore(restoreFile); }}
            >
              {restoring ? 'Restaurando...' : 'Restaurar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
