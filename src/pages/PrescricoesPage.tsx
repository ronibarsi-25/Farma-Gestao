import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Search, ScrollText } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { Prescription, Client } from '@/types';

export default function PrescricoesPage() {
  const { profile } = useAuth();
  const [items, setItems] = useState<Prescription[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ client_id: '', doctor_name: '', doctor_crm: '', prescribed_products: '', notes: '' });

  const load = async () => {
    const q = supabase.from('prescriptions').select('*, client:clients(name)').order('created_at', { ascending: false });
    if (search) q.ilike('doctor_name', `%${search}%`);
    const { data } = await q.limit(100);
    setItems(data || []);
    const { data: cl } = await supabase.from('clients').select('id,name').eq('is_active', true).order('name').limit(200);
    setClients((cl || []) as any);
  };
  useEffect(() => { load(); }, [search]);

  const save = async () => {
    setLoading(true);
    const { error } = await supabase.from('prescriptions').insert({ ...form, client_id: form.client_id || null, created_by: profile?.id, branch_id: profile?.branch_id || null });
    if (error) { toast.error(error.message); } else { toast.success('Prescrição registrada'); setOpen(false); setForm({ client_id: '', doctor_name: '', doctor_crm: '', prescribed_products: '', notes: '' }); load(); }
    setLoading(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><ScrollText className="w-5 h-5 text-primary" />Prescrições Médicas</h1>
          <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Nova Prescrição</Button>
        </div>
        <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Buscar médico..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Paciente</th><th className="px-4 py-2 text-left whitespace-nowrap">Médico</th><th className="px-4 py-2 text-left whitespace-nowrap">CRM</th><th className="px-4 py-2 text-left whitespace-nowrap">Medicamentos</th><th className="px-4 py-2 text-left whitespace-nowrap">Data</th></tr></thead>
          <tbody>{items.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhuma prescrição</td></tr>}
            {items.map(p => <tr key={p.id} className="border-t hover:bg-muted/50"><td className="px-4 py-2 font-medium">{(p as Prescription & { client?: { name: string } }).client?.name || 'Não vinculado'}</td><td className="px-4 py-2">{p.doctor_name || '-'}</td><td className="px-4 py-2 text-muted-foreground">{p.doctor_crm || '-'}</td><td className="px-4 py-2 text-xs text-muted-foreground max-w-[200px] truncate">{p.prescribed_products || '-'}</td><td className="px-4 py-2 text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString('pt-BR')}</td></tr>)}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>Nova Prescrição</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Paciente</Label><Select value={form.client_id || 'none'} onValueChange={v => setForm(f => ({ ...f, client_id: v === 'none' ? '' : v }))}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="none">Sem vínculo</SelectItem>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Médico</Label><Input value={form.doctor_name} onChange={e => setForm(f => ({ ...f, doctor_name: e.target.value }))} /></div>
              <div className="space-y-1"><Label>CRM</Label><Input value={form.doctor_crm} onChange={e => setForm(f => ({ ...f, doctor_crm: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label>Medicamentos Prescritos</Label><Input value={form.prescribed_products} onChange={e => setForm(f => ({ ...f, prescribed_products: e.target.value }))} placeholder="Ex: Amoxicilina 500mg, Dipirona..." /></div>
            <div className="space-y-1"><Label>Observações</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
