import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Search, Pencil } from 'lucide-react';
import type { Supplier } from '@/types';

export default function FornecedoresPage() {
  const [items, setItems] = useState<Supplier[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', cnpj: '', phone: '', email: '', address: '', contact_name: '' });

  const load = async () => {
    const q = supabase.from('suppliers').select('*').eq('is_active', true).order('name');
    if (search) q.or(`name.ilike.%${search}%,cnpj.ilike.%${search}%`);
    const { data } = await q.limit(100);
    setItems(data || []);
  };
  useEffect(() => { load(); }, [search]);

  const openNew = () => { setEditing(null); setForm({ name: '', cnpj: '', phone: '', email: '', address: '', contact_name: '' }); setOpen(true); };
  const openEdit = (s: Supplier) => { setEditing(s); setForm({ name: s.name, cnpj: s.cnpj || '', phone: s.phone || '', email: s.email || '', address: s.address || '', contact_name: s.contact_name || '' }); setOpen(true); };

  const save = async () => {
    if (!form.name.trim()) { toast.error('Nome é obrigatório'); return; }
    setLoading(true);
    const payload = { ...form, cnpj: form.cnpj || null, phone: form.phone || null, email: form.email || null, address: form.address || null, contact_name: form.contact_name || null };
    const { error } = editing ? await supabase.from('suppliers').update(payload).eq('id', editing.id) : await supabase.from('suppliers').insert(payload);
    if (error) { toast.error(error.message); } else { toast.success(editing ? 'Fornecedor atualizado' : 'Fornecedor cadastrado'); setOpen(false); load(); }
    setLoading(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold">Fornecedores</h1>
          <Button onClick={openNew} className="gap-2"><Plus className="w-4 h-4" />Novo Fornecedor</Button>
        </div>
        <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Buscar..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Nome</th><th className="px-4 py-2 text-left whitespace-nowrap">CNPJ</th><th className="px-4 py-2 text-left whitespace-nowrap">Contato</th><th className="px-4 py-2 text-left whitespace-nowrap">Telefone</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{items.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhum fornecedor</td></tr>}
            {items.map(s => <tr key={s.id} className="border-t hover:bg-muted/50"><td className="px-4 py-2 font-medium">{s.name}</td><td className="px-4 py-2 text-muted-foreground">{s.cnpj || '-'}</td><td className="px-4 py-2 text-muted-foreground">{s.contact_name || '-'}</td><td className="px-4 py-2 text-muted-foreground">{s.phone || '-'}</td><td className="px-4 py-2"><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(s)}><Pencil className="w-3.5 h-3.5" /></Button></td></tr>)}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Editar Fornecedor' : 'Novo Fornecedor'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2 space-y-1"><Label>Nome *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>CNPJ</Label><Input value={form.cnpj} onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Telefone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
            <div className="space-y-1"><Label>E-mail</Label><Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Contato</Label><Input value={form.contact_name} onChange={e => setForm(f => ({ ...f, contact_name: e.target.value }))} /></div>
            <div className="md:col-span-2 space-y-1"><Label>Endereço</Label><Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
