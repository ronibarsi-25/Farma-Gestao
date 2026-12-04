import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Megaphone } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { Campaign } from '@/types';

export default function MarketingPage() {
  const { profile } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', discount_percent: 0, start_date: '', end_date: '' });

  const load = async () => { const { data } = await supabase.from('campaigns').select('*').order('created_at', { ascending: false }).limit(50); setCampaigns(data || []); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name.trim() || !form.start_date || !form.end_date) { toast.error('Preencha nome e datas'); return; }
    setLoading(true);
    const { error } = await supabase.from('campaigns').insert({ ...form, status: 'ativa', created_by: profile?.id, branch_id: profile?.branch_id || null, description: form.description || null });
    if (error) { toast.error(error.message); } else { toast.success('Campanha criada'); setOpen(false); setForm({ name: '', description: '', discount_percent: 0, start_date: '', end_date: '' }); load(); }
    setLoading(false);
  };

  const toggle = async (id: string, current: string) => {
    const next = current === 'ativa' ? 'pausada' : 'ativa';
    await supabase.from('campaigns').update({ status: next }).eq('id', id);
    toast.success(`Campanha ${next}`); load();
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><Megaphone className="w-5 h-5 text-primary" />Campanhas de Marketing</h1>
          <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Nova Campanha</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {campaigns.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma campanha</p>}
          {campaigns.map(c => (
            <Card key={c.id} className="h-full flex flex-col">
              <CardContent className="p-4 flex-1 flex flex-col">
                <div className="flex items-start gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{new Date(c.start_date).toLocaleDateString('pt-BR')} – {new Date(c.end_date).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <Badge className={c.status === 'ativa' ? 'badge-active' : 'badge-pending'}>{c.status}</Badge>
                </div>
                {c.description && <p className="text-xs text-muted-foreground flex-1 text-pretty">{c.description}</p>}
                {(c.discount_percent ?? 0) > 0 && <p className="text-sm font-medium text-success mt-2">{c.discount_percent}% de desconto</p>}
                <Button variant="outline" size="sm" className="mt-3" onClick={() => toggle(c.id, c.status)}>{c.status === 'ativa' ? 'Pausar' : 'Ativar'}</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>Nova Campanha</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Nome *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Descrição</Label><Textarea rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Desconto (%)</Label><Input type="number" step="0.5" value={form.discount_percent} onChange={e => setForm(f => ({ ...f, discount_percent: Number(e.target.value) }))} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Início *</Label><Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Fim *</Label><Input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Criar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
