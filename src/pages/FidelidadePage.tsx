import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Star, Settings } from 'lucide-react';
import type { Client, LoyaltyRule } from '@/types';

export default function FidelidadePage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [rule, setRule] = useState<LoyaltyRule | null>(null);
  const [ruleForm, setRuleForm] = useState({ reais_per_point: 1, points_per_discount: 100, discount_value: 5, is_active: true });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data: cl } = await supabase.from('clients').select('id,name,points').eq('is_active', true).gt('points', 0).order('points', { ascending: false }).limit(100);
    setClients((cl || []) as any);
    const { data: r } = await supabase.from('loyalty_rules').select('*').maybeSingle();
    if (r) { setRule(r); setRuleForm({ reais_per_point: r.reais_per_point, points_per_discount: r.points_per_discount, discount_value: r.discount_value, is_active: r.is_active }); }
  };
  useEffect(() => { load(); }, []);

  const saveRule = async () => {
    setSaving(true);
    if (rule) { await supabase.from('loyalty_rules').update(ruleForm).eq('id', rule.id); }
    else { await supabase.from('loyalty_rules').insert(ruleForm); }
    toast.success('Regras salvas'); setSaving(false); load();
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2"><Star className="w-5 h-5 text-warning" />Programa de Fidelidade</h1>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Settings className="w-4 h-4" />Regras do Programa</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
              <div className="space-y-1"><Label>R$ por 1 ponto</Label><Input type="number" step="0.5" value={ruleForm.reais_per_point} onChange={e => setRuleForm(f => ({ ...f, reais_per_point: Number(e.target.value) }))} /></div>
              <div className="space-y-1"><Label>Pontos para desconto</Label><Input type="number" value={ruleForm.points_per_discount} onChange={e => setRuleForm(f => ({ ...f, points_per_discount: Number(e.target.value) }))} /></div>
              <div className="space-y-1"><Label>Valor do desconto (R$)</Label><Input type="number" step="0.5" value={ruleForm.discount_value} onChange={e => setRuleForm(f => ({ ...f, discount_value: Number(e.target.value) }))} /></div>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-sm"><Checkbox checked={ruleForm.is_active} onCheckedChange={v => setRuleForm(f => ({ ...f, is_active: !!v }))} />Programa Ativo</label>
              <Button onClick={saveRule} disabled={saving}>{saving ? 'Salvando...' : 'Salvar Regras'}</Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Clientes com Pontos</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th><th className="px-4 py-2 text-right whitespace-nowrap">Pontos</th><th className="px-4 py-2 text-right whitespace-nowrap">Valor Resgate</th></tr></thead>
              <tbody>{clients.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">Nenhum cliente com pontos</td></tr>}
                {clients.map(c => <tr key={c.id} className="border-t hover:bg-muted/50"><td className="px-4 py-2 font-medium">{c.name}</td><td className="px-4 py-2 text-right font-bold text-warning">{c.points}</td><td className="px-4 py-2 text-right text-success">R$ {(Number((c.points / (rule?.points_per_discount || 100)) * (rule?.discount_value || 5)) || 0).toFixed(2)}</td></tr>)}
              </tbody>
            </table></div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
