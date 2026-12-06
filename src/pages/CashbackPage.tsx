import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Banknote, Settings } from 'lucide-react';
import type { Client, CashbackRule } from '@/types';

export default function CashbackPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [rule, setRule] = useState<CashbackRule | null>(null);
  const [ruleForm, setRuleForm] = useState({ percent: 2, validity_days: 90, is_active: true });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data: cl } = await supabase.from('clients').select('id,name,cashback_balance,cashback_expiry').eq('is_active', true).gt('cashback_balance', 0).order('cashback_balance', { ascending: false }).limit(100);
    setClients((cl || []) as any);
    const { data: r } = await supabase.from('cashback_rules').select('*').maybeSingle();
    if (r) { setRule(r); setRuleForm({ percent: r.percent, validity_days: r.validity_days, is_active: r.is_active }); }
  };
  useEffect(() => { load(); }, []);

  const saveRule = async () => {
    setSaving(true);
    if (rule) { await supabase.from('cashback_rules').update(ruleForm).eq('id', rule.id); }
    else { await supabase.from('cashback_rules').insert(ruleForm); }
    toast.success('Regras salvas'); setSaving(false); load();
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><Banknote className="w-5 h-5 text-success" />Programa de Cashback</h1>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Settings className="w-4 h-4" />Regras do Cashback</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
              <div className="space-y-1"><Label>Percentual de Cashback (%)</Label><Input type="number" step="0.5" value={ruleForm.percent} onChange={e => setRuleForm(f => ({ ...f, percent: Number(e.target.value) }))} /></div>
              <div className="space-y-1"><Label>Validade (dias)</Label><Input type="number" value={ruleForm.validity_days} onChange={e => setRuleForm(f => ({ ...f, validity_days: Number(e.target.value) }))} /></div>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-sm"><Checkbox checked={ruleForm.is_active} onCheckedChange={v => setRuleForm(f => ({ ...f, is_active: !!v }))} />Programa Ativo</label>
              <Button onClick={saveRule} disabled={saving}>{saving ? 'Salvando...' : 'Salvar Regras'}</Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Saldos de Cashback</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th><th className="px-4 py-2 text-right whitespace-nowrap">Saldo</th><th className="px-4 py-2 text-left whitespace-nowrap">Validade</th></tr></thead>
              <tbody>{clients.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">Nenhum cliente com cashback</td></tr>}
                {clients.map(c => <tr key={c.id} className="border-t hover:bg-muted/50"><td className="px-4 py-2 font-medium">{c.name}</td><td className="px-4 py-2 text-right font-bold text-success">R$ {(Number(c.cashback_balance) || 0).toFixed(2)}</td><td className="px-4 py-2 text-xs text-muted-foreground">{c.cashback_expiry ? new Date(c.cashback_expiry).toLocaleDateString('pt-BR') : '-'}</td></tr>)}
              </tbody>
            </table></div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
