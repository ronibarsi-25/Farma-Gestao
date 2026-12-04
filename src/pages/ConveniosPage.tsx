import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Pencil, HeartPulse } from 'lucide-react';
import type { HealthPlan } from '@/types';

export default function ConveniosPage() {
  const [plans, setPlans] = useState<HealthPlan[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<HealthPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', cnpj: '', phone: '', coverage_percent: 0, contact_email: '' });

  const load = async () => { const { data } = await supabase.from('health_plans').select('*').eq('is_active', true).order('name'); setPlans(data || []); };
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setForm({ name: '', cnpj: '', phone: '', coverage_percent: 0, contact_email: '' }); setOpen(true); };
  const openEdit = (p: HealthPlan) => { setEditing(p); setForm({ name: p.name, cnpj: p.cnpj || '', phone: p.phone || '', coverage_percent: p.coverage_percent || 0, contact_email: p.contact_email || '' }); setOpen(true); };

  const save = async () => {
    if (!form.name.trim()) { toast.error('Nome é obrigatório'); return; }
    setLoading(true);
    const payload = { ...form, cnpj: form.cnpj || null, phone: form.phone || null, contact_email: form.contact_email || null };
    const { error } = editing ? await supabase.from('health_plans').update(payload).eq('id', editing.id) : await supabase.from('health_plans').insert(payload);
    if (error) { toast.error(error.message); } else { toast.success(editing ? 'Convênio atualizado' : 'Convênio cadastrado'); setOpen(false); load(); }
    setLoading(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><HeartPulse className="w-5 h-5 text-primary" />Convênios e Planos de Saúde</h1>
          <Button onClick={openNew} className="gap-2"><Plus className="w-4 h-4" />Novo Convênio</Button>
        </div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Plano</th><th className="px-4 py-2 text-left whitespace-nowrap">CNPJ</th><th className="px-4 py-2 text-right whitespace-nowrap">Cobertura</th><th className="px-4 py-2 text-left whitespace-nowrap">Telefone</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{plans.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhum convênio cadastrado</td></tr>}
            {plans.map(p => <tr key={p.id} className="border-t hover:bg-muted/50"><td className="px-4 py-2 font-medium">{p.name}</td><td className="px-4 py-2 text-muted-foreground">{p.cnpj || '-'}</td><td className="px-4 py-2 text-right">{p.coverage_percent || 0}%</td><td className="px-4 py-2 text-muted-foreground">{p.phone || '-'}</td><td className="px-4 py-2"><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(p)}><Pencil className="w-3.5 h-3.5" /></Button></td></tr>)}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Editar Convênio' : 'Novo Convênio'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2 space-y-1"><Label>Nome *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>CNPJ</Label><Input value={form.cnpj} onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Telefone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
            <div className="space-y-1"><Label>E-mail Contato</Label><Input value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Cobertura (%)</Label><Input type="number" value={form.coverage_percent} onChange={e => setForm(f => ({ ...f, coverage_percent: Number(e.target.value) }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
