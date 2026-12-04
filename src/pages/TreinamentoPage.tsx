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
import { Plus, GraduationCap, BookOpen } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { TrainingModule } from '@/types';

export default function TreinamentoPage() {
  const { profile } = useAuth();
  const [modules, setModules] = useState<TrainingModule[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', content: '', duration_minutes: 30 });

  const load = async () => { const { data } = await supabase.from('training_modules').select('*').eq('is_active', true).order('created_at', { ascending: false }); setModules(data || []); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.title.trim()) { toast.error('Título é obrigatório'); return; }
    setLoading(true);
    const { error } = await supabase.from('training_modules').insert({ ...form, created_by: profile?.id, description: form.description || null });
    if (error) { toast.error(error.message); } else { toast.success('Módulo criado'); setOpen(false); setForm({ title: '', description: '', content: '', duration_minutes: 30 }); load(); }
    setLoading(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><GraduationCap className="w-5 h-5 text-primary" />Treinamentos</h1>
          <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Novo Módulo</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modules.length === 0 && <p className="text-sm text-muted-foreground">Nenhum módulo cadastrado</p>}
          {modules.map(m => (
            <Card key={m.id} className="h-full flex flex-col">
              <CardContent className="p-4 flex-1 flex flex-col">
                <div className="flex items-start gap-2 mb-2">
                  <BookOpen className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-balance">{m.title}</p>
                    <p className="text-xs text-muted-foreground">{m.duration_minutes} min</p>
                  </div>
                  <Badge className="badge-active shrink-0">Ativo</Badge>
                </div>
                {m.description && <p className="text-xs text-muted-foreground flex-1 text-pretty">{m.description}</p>}
                <Button variant="outline" size="sm" className="mt-3 h-8 text-xs" onClick={() => toast.info("Treinamento iniciado!")}>Iniciar Treinamento</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>Novo Módulo de Treinamento</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Título *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Descrição</Label><Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Conteúdo</Label><Textarea rows={4} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} placeholder="Conteúdo do módulo..." /></div>
            <div className="space-y-1"><Label>Duração (minutos)</Label><Input type="number" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Criar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
