import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Search, Pencil, Users, KeyRound, UserPlus, Copy } from 'lucide-react';
import type { Profile, UserRole } from '@/types';

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Administrador' },
  { value: 'manager', label: 'Gerente' },
  { value: 'pharmacist', label: 'Farmacêutico' },
  { value: 'cashier', label: 'Atendente/Caixa' },
  { value: 'deliverer', label: 'Entregador' },
];

export default function FuncionariosPage() {
  const [employees, setEmployees] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [openPassword, setOpenPassword] = useState(false);
  const [openInvite, setOpenInvite] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ full_name: '', role: 'cashier' as UserRole, phone: '', commission_percent: 0, position: '' });
  const [passwordForm, setPasswordForm] = useState({ newPassword: '' });
  const [inviteForm, setInviteForm] = useState({ email: '', full_name: '', role: 'cashier' as UserRole });
  const [tempPasswordShown, setTempPasswordShown] = useState('');

  const load = async () => {
    const { data } = await supabase.from('profiles').select('*').order('full_name');
    let filtered = (data as Profile[]) || [];
    if (search) filtered = filtered.filter(p => p.full_name?.toLowerCase().includes(search.toLowerCase()) || p.phone?.includes(search));
    setEmployees(filtered);
  };
  useEffect(() => { load(); }, [search]);

  const openEdit = (e: Profile) => { setEditing(e); setForm({ full_name: e.full_name || '', role: e.role, phone: e.phone || '', commission_percent: e.commission_percent || 0, position: e.position || '' }); setOpen(true); };

  const openResetPassword = (e: Profile) => {
    setEditing(e);
    setPasswordForm({ newPassword: '' });
    setOpenPassword(true);
  };

  const savePassword = async () => {
    if (!editing) return;
    if (passwordForm.newPassword.length < 6) {
      toast.error('A senha deve ter no mínimo 6 caracteres');
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('admin-update-user', {
      body: { action: 'updatePassword', userId: editing.id, newPassword: passwordForm.newPassword }
    });
    setLoading(false);
    if (error || data?.error) {
      toast.error(error?.message || data?.error || 'Erro ao redefinir senha');
    } else {
      toast.success('Senha redefinida com sucesso');
      setOpenPassword(false);
    }
  };

  const saveInvite = async () => {
    if (!inviteForm.email.trim() || !inviteForm.full_name.trim()) {
      toast.error('E-mail e nome são obrigatórios');
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('admin-update-user', {
      body: { action: 'inviteUser', email: inviteForm.email.trim(), fullName: inviteForm.full_name.trim(), role: inviteForm.role }
    });
    setLoading(false);
    if (error || data?.error) {
      toast.error(error?.message || data?.error || 'Erro ao criar funcionário');
    } else {
      toast.success('Funcionário criado com sucesso!');
      setTempPasswordShown(data.tempPassword);
      load();
    }
  };

  const save = async () => {
    if (!form.full_name.trim()) { toast.error('Nome é obrigatório'); return; }
    if (!editing) return;
    setLoading(true);
    const { error } = await supabase.from('profiles').update({ full_name: form.full_name, role: form.role, phone: form.phone || null, commission_percent: form.commission_percent, position: form.position || null }).eq('id', editing.id);
    if (error) { toast.error(error.message); } else { toast.success('Funcionário atualizado'); setOpen(false); load(); }
    setLoading(false);
  };

  const toggleActive = async (id: string, active: boolean) => {
    await supabase.from('profiles').update({ is_active: !active }).eq('id', id);
    toast.success(active ? 'Desativado' : 'Ativado'); load();
  };

  const roleLabel = (r: string) => ROLES.find(x => x.value === r)?.label || r;

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-primary" />Funcionários</h1>
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground hidden md:block">Gerencie os perfis dos funcionários</p>
            <Button size="sm" className="gap-1.5" onClick={() => { setInviteForm({ email: '', full_name: '', role: 'cashier' }); setTempPasswordShown(''); setOpenInvite(true); }}>
              <UserPlus className="w-4 h-4" /> Novo Funcionário
            </Button>
          </div>
        </div>
        <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Buscar nome ou telefone..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Nome</th><th className="px-4 py-2 text-left whitespace-nowrap">Telefone</th><th className="px-4 py-2 text-left whitespace-nowrap">Cargo</th><th className="px-4 py-2 text-right whitespace-nowrap">Comissão</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{employees.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Nenhum funcionário encontrado</td></tr>}
            {employees.map(e => (
              <tr key={e.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-medium">{e.full_name || '-'}</td>
                <td className="px-4 py-2 text-muted-foreground">{e.phone || '-'}</td>
                <td className="px-4 py-2">{roleLabel(e.role)}</td>
                <td className="px-4 py-2 text-right">{e.commission_percent || 0}%</td>
                <td className="px-4 py-2 text-center">{e.is_active !== false ? <Badge className="badge-active">Ativo</Badge> : <Badge variant="outline">Inativo</Badge>}</td>
                <td className="px-4 py-2"><div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(e)} title="Editar"><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-500" onClick={() => openResetPassword(e)} title="Redefinir Senha"><KeyRound className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground ml-1" onClick={() => toggleActive(e.id, e.is_active !== false)}>{e.is_active !== false ? 'Desativar' : 'Ativar'}</Button>
                </div></td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>

      {/* Editar funcionário */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle>Editar Funcionário</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2 space-y-1"><Label>Nome Completo *</Label><Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Telefone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Cargo no Sistema</Label><Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v as UserRole }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ROLES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1"><Label>Função/Posição</Label><Input value={form.position} onChange={e => setForm(f => ({ ...f, position: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Comissão (%)</Label><Input type="number" step="0.5" value={form.commission_percent} onChange={e => setForm(f => ({ ...f, commission_percent: Number(e.target.value) }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-4"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button></div>
        </DialogContent>
      </Dialog>

      {/* Redefinir senha */}
      <Dialog open={openPassword} onOpenChange={setOpenPassword}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle>Redefinir Senha</DialogTitle>
            <DialogDescription>
              Defina uma nova senha para {editing?.full_name || editing?.email}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Nova Senha</Label>
              <Input
                type="text"
                value={passwordForm.newPassword}
                onChange={e => setPasswordForm({ newPassword: e.target.value })}
                placeholder="Mínimo de 6 caracteres"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setOpenPassword(false)}>Cancelar</Button>
            <Button onClick={savePassword} disabled={loading}>{loading ? 'Salvando...' : 'Salvar Senha'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Novo funcionário / convite */}
      <Dialog open={openInvite} onOpenChange={v => { if (!v) { setOpenInvite(false); setTempPasswordShown(''); } }}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus className="w-4 h-4 text-primary" />Novo Funcionário</DialogTitle>
            <DialogDescription>Crie um acesso para um novo funcionário no sistema.</DialogDescription>
          </DialogHeader>
          {!tempPasswordShown ? (
            <>
              <div className="space-y-3 pt-1">
                <div className="space-y-1">
                  <Label>Nome Completo *</Label>
                  <Input value={inviteForm.full_name} onChange={e => setInviteForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Ex: Maria Silva" />
                </div>
                <div className="space-y-1">
                  <Label>E-mail *</Label>
                  <Input type="email" value={inviteForm.email} onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))} placeholder="funcionario@farmacia.com" />
                </div>
                <div className="space-y-1">
                  <Label>Cargo</Label>
                  <Select value={inviteForm.role} onValueChange={v => setInviteForm(f => ({ ...f, role: v as UserRole }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ROLES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setOpenInvite(false)}>Cancelar</Button>
                <Button onClick={saveInvite} disabled={loading}>{loading ? 'Criando...' : 'Criar Acesso'}</Button>
              </div>
            </>
          ) : (
            <div className="space-y-4 pt-2">
              <div className="bg-success/10 border border-success/30 rounded-lg p-3 text-sm text-success font-medium">
                ✓ Funcionário criado com sucesso!
              </div>
              <p className="text-sm text-muted-foreground">Anote a senha temporária abaixo e entregue ao funcionário. Ele poderá alterá-la após o primeiro acesso.</p>
              <div className="space-y-1">
                <Label>Senha Temporária</Label>
                <div className="flex items-center gap-2">
                  <Input readOnly value={tempPasswordShown} className="font-mono" />
                  <Button variant="outline" size="icon" className="shrink-0" onClick={() => { navigator.clipboard.writeText(tempPasswordShown); toast.success('Copiado!'); }}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => { setOpenInvite(false); setTempPasswordShown(''); }}>Concluir</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
