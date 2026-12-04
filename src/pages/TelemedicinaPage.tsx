import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Video, Link } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { TelemedicineConsultation, Client } from '@/types';

export default function TelemedicinaPage() {
  const { profile } = useAuth();
  const [items, setItems] = useState<TelemedicineConsultation[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ client_id: '', doctor_name: '', specialty: '', scheduled_at: '', meeting_link: '' });

  const load = async () => {
    const { data } = await supabase.from('telemedicine_appointments').select('*, client:clients(name)').order('scheduled_at', { ascending: false }).limit(100);
    setItems(data || []);
    const { data: cl } = await supabase.from('clients').select('id,name').eq('is_active', true).order('name').limit(200);
    setClients((cl || []) as any);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.client_id || !form.scheduled_at) { toast.error('Cliente e data são obrigatórios'); return; }
    setLoading(true);
    const { error } = await supabase.from('telemedicine_appointments').insert({ ...form, status: 'agendada', branch_id: profile?.branch_id || null, meeting_link: form.meeting_link || null });
    if (error) { toast.error(error.message); } else { toast.success('Consulta agendada'); setOpen(false); setForm({ client_id: '', doctor_name: '', specialty: '', scheduled_at: '', meeting_link: '' }); load(); }
    setLoading(false);
  };

  const statusBadge = (s: string) => ({ agendada: <Badge variant="outline">Agendada</Badge>, realizada: <Badge className="badge-active">Realizada</Badge>, cancelada: <Badge variant="destructive">Cancelada</Badge> }[s] || <Badge variant="outline">{s}</Badge>);

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><Video className="w-5 h-5 text-primary" />Telemedicina</h1>
          <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Agendar Consulta</Button>
        </div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Paciente</th><th className="px-4 py-2 text-left whitespace-nowrap">Médico</th><th className="px-4 py-2 text-left whitespace-nowrap">Especialidade</th><th className="px-4 py-2 text-left whitespace-nowrap">Data/Hora</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{items.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nenhuma consulta</td></tr>}
            {items.map(c => (
              <tr key={c.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-medium">{(c as TelemedicineConsultation & { client?: { name: string } }).client?.name || '-'}</td>
                <td className="px-4 py-2 text-muted-foreground">{c.doctor_name || '-'}</td>
                <td className="px-4 py-2 text-muted-foreground">{c.specialty || '-'}</td>
                <td className="px-4 py-2 text-xs text-muted-foreground">{new Date(c.scheduled_at).toLocaleString('pt-BR')}</td>
                <td className="px-4 py-2 text-center">{statusBadge(c.status)}</td>
                <td className="px-4 py-2">{c.meeting_link && <a href={c.meeting_link} target="_blank" rel="noopener noreferrer"><Button variant="ghost" size="icon" className="h-7 w-7"><Link className="w-3.5 h-3.5" /></Button></a>}</td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>Agendar Consulta</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Paciente *</Label><Select value={form.client_id || 'none'} onValueChange={v => setForm(f => ({ ...f, client_id: v === 'none' ? '' : v }))}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="none">Selecionar...</SelectItem>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Médico</Label><Input value={form.doctor_name} onChange={e => setForm(f => ({ ...f, doctor_name: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Especialidade</Label><Input value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label>Data e Hora *</Label><Input type="datetime-local" value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Link da Consulta</Label><Input value={form.meeting_link} onChange={e => setForm(f => ({ ...f, meeting_link: e.target.value }))} placeholder="https://..." /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Agendar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
