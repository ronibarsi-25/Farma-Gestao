import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Pencil, Building2 } from 'lucide-react';
import type { Branch } from '@/types';

export default function FiliaisPage() {
  const [items, setItems] = useState<Branch[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', cnpj: '', address: '', phone: '', email: '', responsible: '' });

  const load = async () => { const { data } = await supabase.from('branches').select('*').eq('is_active', true).order('name'); setItems(data || []); };
  useEffect(() => { load(); }, []);
  const openNew = () => { setEditing(null); setForm({ name: '', cnpj: '', address: '', phone: '', email: '', responsible: '' }); setOpen(true); };
  const openEdit = (b: Branch) => { setEditing(b); setForm({ name: b.name, cnpj: b.cnpj || '', address: b.address || '', phone: b.phone || '', email: b.email || '', responsible: b.responsible || '' }); setOpen(true); };
  const save = async () => {
    if (!form.name.trim()) { toast.error('Nome é obrigatório'); return; }
    setLoading(true);
    const payload = { name: form.name, cnpj: form.cnpj || null, address: form.address || null, phone: form.phone || null, email: form.email || null, responsible: form.responsible || null };
    const { error } = editing ? await supabase.from('branches').update(payload).eq('id', editing.id) : await supabase.from('branches').insert(payload);
    if (error) { toast.error(error.message); } else { toast.success(editing ? 'Filial atualizada' : 'Filial cadastrada'); setOpen(false); load(); }
    setLoading(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap"><h1 className="text-xl font-bold flex items-center gap-2"><Building2 className="w-5 h-5 text-primary" />Filiais</h1><Button onClick={openNew} className="gap-2"><Plus className="w-4 h-4" />Nova Filial</Button></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.length === 0 && <p className="text-muted-foreground text-sm col-span-3">Nenhuma filial cadastrada</p>}
          {items.map(b => (
            <Card key={b.id} className="h-full flex flex-col">
              <CardContent className="p-4 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{b.name}</p>
                    <p className="text-xs text-muted-foreground">{b.cnpj || 'CNPJ não informado'}</p>
                  </div>
                  <Badge variant="outline" className="badge-active shrink-0">Ativa</Badge>
                </div>
                <div className="mt-3 text-xs text-muted-foreground space-y-1 flex-1">
                  {b.address && <p>{b.address}</p>}
                  {b.phone && <p>{b.phone}</p>}
                  {b.responsible && <p>Resp.: {b.responsible}</p>}
                </div>
                <Button variant="outline" size="sm" className="mt-3 gap-1" onClick={() => openEdit(b)}><Pencil className="w-3.5 h-3.5" />Editar</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Editar Filial' : 'Nova Filial'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2 space-y-1"><Label>Nome *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>CNPJ</Label><Input value={form.cnpj} onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Telefone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
            <div className="md:col-span-2 space-y-1"><Label>Endereço</Label><Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
            <div className="space-y-1"><Label>E-mail</Label><Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Responsável</Label><Input value={form.responsible} onChange={e => setForm(f => ({ ...f, responsible: e.target.value }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
