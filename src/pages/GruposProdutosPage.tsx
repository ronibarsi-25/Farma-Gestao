import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Pencil, Loader2, Tags, Percent } from 'lucide-react';
import type { ProductGroup } from '@/types';

export default function GruposProdutosPage() {
  const [groups, setGroups] = useState<ProductGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<ProductGroup | null>(null);
  const [form, setForm] = useState({ name: '', commission_percent: 0, description: '', is_active: true });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await supabase.from('product_groups').select('*').order('name');
      const { data: prods } = await supabase.from('products').select('group_id');
      const counts: Record<string, number> = {};
      (prods || []).forEach((p: { group_id?: string | null }) => {
        if (p.group_id) counts[p.group_id] = (counts[p.group_id] || 0) + 1;
      });
      setGroups(((data || []) as ProductGroup[]).map(g => ({ ...g, product_count: counts[g.id] || 0 })));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', commission_percent: 0, description: '', is_active: true });
    setOpen(true);
  };

  const openEdit = (g: ProductGroup) => {
    setEditing(g);
    setForm({ name: g.name, commission_percent: Number(g.commission_percent) || 0, description: g.description || '', is_active: g.is_active });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) { toast.error('Informe o nome do grupo'); return; }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      commission_percent: Number(form.commission_percent) || 0,
      description: form.description || null,
      is_active: form.is_active,
      updated_at: new Date().toISOString(),
    };
    const { error } = editing
      ? await supabase.from('product_groups').update(payload).eq('id', editing.id)
      : await supabase.from('product_groups').insert(payload);
    if (error) toast.error(error.message);
    else { toast.success(editing ? 'Grupo atualizado' : 'Grupo criado'); setOpen(false); load(); }
    setSaving(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2"><Tags className="w-5 h-5 text-primary" />Grupos de Produtos</h1>
            <p className="text-sm text-muted-foreground text-pretty">Defina o percentual de comissão por grupo. Produtos sem grupo usam a comissão do vendedor.</p>
          </div>
          <Button onClick={openNew} className="gap-2"><Plus className="w-4 h-4" />Novo Grupo</Button>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Grupo</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Descrição</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Comissão</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Produtos</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                    <th className="px-4 py-2 whitespace-nowrap"></th>
                  </tr>
                </thead>
                <tbody>
                  {loading && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
                  {!loading && groups.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nenhum grupo cadastrado</td></tr>}
                  {groups.map(g => (
                    <tr key={g.id} className="border-t hover:bg-muted/50">
                      <td className="px-4 py-2 font-medium">{g.name}</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs max-w-[240px] truncate">{g.description || '—'}</td>
                      <td className="px-4 py-2 text-right font-semibold text-primary">{(Number(g.commission_percent) || 0).toFixed(2)}%</td>
                      <td className="px-4 py-2 text-center">{g.product_count || 0}</td>
                      <td className="px-4 py-2 text-center">
                        {g.is_active ? <Badge className="badge-active text-xs">Ativo</Badge> : <Badge variant="secondary" className="text-xs">Inativo</Badge>}
                      </td>
                      <td className="px-4 py-2">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(g)}><Pencil className="w-3.5 h-3.5" /></Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader><DialogTitle>{editing ? 'Editar Grupo' : 'Novo Grupo de Produtos'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Nome *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Genéricos" /></div>
            <div className="space-y-1">
              <Label className="flex items-center gap-1"><Percent className="w-3.5 h-3.5" />Comissão do grupo (%)</Label>
              <Input type="number" step="0.01" min={0} value={form.commission_percent} onChange={e => setForm(f => ({ ...f, commission_percent: Number(e.target.value) }))} />
              <p className="text-xs text-muted-foreground">Se 0%, o vendedor recebe o percentual padrão do seu cadastro.</p>
            </div>
            <div className="space-y-1"><Label>Descrição</Label><Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="h-4 w-4 accent-primary" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
              Grupo ativo
            </label>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
