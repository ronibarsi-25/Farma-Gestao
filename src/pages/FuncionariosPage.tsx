import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Search, Pencil, Users, KeyRound, UserPlus, Copy, UserX, UserCheck, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { Profile, UserRole } from '@/types';

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Administrador' },
  { value: 'manager', label: 'Gerente' },
  { value: 'pharmacist', label: 'Farmacêutico' },
  { value: 'cashier', label: 'Atendente/Caixa' },
  { value: 'deliverer', label: 'Entregador' },
];

const EMPTY_FORM = {
  full_name: '', email: '', phone: '', cpf: '', role: 'cashier' as UserRole,
  position: '', hire_date: '', commission_percent: 0,
  address: '', address_number: '', complement: '', neighborhood: '',
  city: '', state: '', zip_code: '',
};

type FormState = typeof EMPTY_FORM;

export default function FuncionariosPage() {
  const { profile: currentProfile } = useAuth();
  const [employees, setEmployees] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ativos');
  const [open, setOpen] = useState(false);
  const [openPassword, setOpenPassword] = useState(false);
  const [openInvite, setOpenInvite] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [inviteForm, setInviteForm] = useState<FormState>(EMPTY_FORM);
  const [passwordForm, setPasswordForm] = useState({ newPassword: '' });
  const [tempPasswordShown, setTempPasswordShown] = useState('');

  const load = async () => {
    setLoadingList(true);
    try {
      const { data, error } = await supabase.from('profiles').select('*').order('full_name');
      if (error) toast.error(error.message);
      setEmployees((data as Profile[]) || []);
    } catch {
      setEmployees([]);
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filtered = employees.filter(e => {
    if (statusFilter === 'ativos' && e.is_active === false) return false;
    if (statusFilter === 'cancelados' && e.is_active !== false) return false;
    if (!search) return true;
    const s = search.toLowerCase();
    return (e.full_name || '').toLowerCase().includes(s)
      || (e.phone || '').includes(search)
      || (e.email || '').toLowerCase().includes(s)
      || (e.cpf || '').includes(search);
  });

  // Chama a função de administração exibindo a mensagem real de erro
  const invokeAdmin = async (body: Record<string, unknown>, fallback: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Sessão expirada. Saia e faça login novamente.');

    const call = () => supabase.functions.invoke('admin-update-user', { body });
    let { data, error } = await call();

    // Repetição única em falhas transitórias (ex.: função reiniciando)
    const status = (error as { context?: Response } | null)?.context?.status ?? 0;
    if (error && status >= 500) {
      await new Promise(r => setTimeout(r, 800));
      ({ data, error } = await call());
    }

    if (error || data?.error) {
      let msg = data?.error as string | undefined;
      if (!msg) {
        const ctx = (error as { context?: Response } | null)?.context;
        if (ctx && typeof ctx.json === 'function') {
          try {
            const parsed = await ctx.json();
            if (parsed?.error) msg = String(parsed.error);
          } catch { /* corpo não-JSON */ }
        }
      }
      throw new Error(msg || fallback);
    }
    return data;
  };

  const openEdit = (e: Profile) => {
    setEditing(e);
    setForm({
      full_name: e.full_name || '', email: e.email || '', phone: e.phone || '',
      cpf: e.cpf || '', role: e.role, position: e.position || '',
      hire_date: e.hire_date || '', commission_percent: e.commission_percent || 0,
      address: e.address || '', address_number: e.address_number || '',
      complement: e.complement || '', neighborhood: e.neighborhood || '',
      city: e.city || '', state: e.state || '', zip_code: e.zip_code || '',
    });
    setOpen(true);
  };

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
    try {
      await invokeAdmin(
        { action: 'updatePassword', userId: editing.id, newPassword: passwordForm.newPassword },
        'Erro ao redefinir senha',
      );
      toast.success('Senha redefinida com sucesso');
      setOpenPassword(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao redefinir senha');
    } finally {
      setLoading(false);
    }
  };

  const saveInvite = async () => {
    if (!inviteForm.full_name.trim() || !inviteForm.email.trim()) {
      toast.error('Nome e e-mail são obrigatórios');
      return;
    }
    setLoading(true);
    try {
      const data = await invokeAdmin({
        action: 'inviteUser',
        email: inviteForm.email.trim(),
        fullName: inviteForm.full_name.trim(),
        role: inviteForm.role,
        profile: {
          phone: inviteForm.phone || null,
          cpf: inviteForm.cpf || null,
          position: inviteForm.position || null,
          hire_date: inviteForm.hire_date || null,
          commission_percent: Number(inviteForm.commission_percent) || 0,
          address: inviteForm.address || null,
          address_number: inviteForm.address_number || null,
          complement: inviteForm.complement || null,
          neighborhood: inviteForm.neighborhood || null,
          city: inviteForm.city || null,
          state: inviteForm.state || null,
          zip_code: inviteForm.zip_code || null,
        },
      }, 'Erro ao criar funcionário');
      toast.success('Funcionário criado com sucesso!');
      setTempPasswordShown(data.tempPassword);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao criar funcionário');
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    if (!form.full_name.trim()) { toast.error('Nome é obrigatório'); return; }
    if (!editing) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('profiles').update({
        full_name: form.full_name.trim(),
        role: form.role,
        phone: form.phone || null,
        cpf: form.cpf || null,
        position: form.position || null,
        hire_date: form.hire_date || null,
        commission_percent: Number(form.commission_percent) || 0,
        address: form.address || null,
        address_number: form.address_number || null,
        complement: form.complement || null,
        neighborhood: form.neighborhood || null,
        city: form.city || null,
        state: form.state || null,
        zip_code: form.zip_code || null,
      }).eq('id', editing.id);
      if (error) throw error;
      toast.success('Funcionário atualizado');
      setOpen(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao salvar funcionário');
    } finally {
      setLoading(false);
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await invokeAdmin(
        { action: 'deactivateUser', userId: cancelTarget.id },
        'Erro ao cancelar acesso',
      );
      toast.success('Acesso cancelado. O funcionário não poderá mais entrar no sistema.');
      setCancelTarget(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao cancelar acesso');
    } finally {
      setCancelling(false);
    }
  };

  const reactivate = async (e: Profile) => {
    try {
      await invokeAdmin(
        { action: 'reactivateUser', userId: e.id },
        'Erro ao reativar acesso',
      );
      toast.success('Acesso reativado');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao reativar acesso');
    }
  };

  const roleLabel = (r: string) => ROLES.find(x => x.value === r)?.label || r;
  const formatDate = (d?: string) => d ? new Date(`${d}T00:00:00`).toLocaleDateString('pt-BR') : '-';

  const renderFormFields = (state: FormState, setState: (f: FormState) => void, isInvite: boolean) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div className="md:col-span-2 space-y-1">
        <Label>Nome Completo <span className="text-destructive">*</span></Label>
        <Input value={state.full_name} onChange={e => setState({ ...state, full_name: e.target.value })} placeholder="Ex: Maria Silva" />
      </div>
      <div className="space-y-1">
        <Label>E-mail {isInvite && <span className="text-destructive">*</span>}</Label>
        <Input type="email" value={state.email} onChange={e => setState({ ...state, email: e.target.value })} placeholder="funcionario@farmacia.com" disabled={!isInvite} />
      </div>
      <div className="space-y-1">
        <Label>Telefone / WhatsApp</Label>
        <Input value={state.phone} onChange={e => setState({ ...state, phone: e.target.value })} placeholder="(00) 00000-0000" />
      </div>
      <div className="space-y-1">
        <Label>CPF</Label>
        <Input value={state.cpf} onChange={e => setState({ ...state, cpf: e.target.value })} placeholder="000.000.000-00" />
      </div>
      <div className="space-y-1">
        <Label>Data de Admissão</Label>
        <Input type="date" value={state.hire_date} onChange={e => setState({ ...state, hire_date: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label>Cargo no Sistema</Label>
        <Select value={state.role} onValueChange={v => setState({ ...state, role: v as UserRole })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{ROLES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Função/Posição</Label>
        <Input value={state.position} onChange={e => setState({ ...state, position: e.target.value })} placeholder="Ex: Balconista" />
      </div>
      <div className="space-y-1">
        <Label>Comissão (%)</Label>
        <Input type="number" step="0.5" min="0" value={state.commission_percent} onChange={e => setState({ ...state, commission_percent: Number(e.target.value) || 0 })} />
      </div>
      <div className="space-y-1">
        <Label>CEP</Label>
        <Input value={state.zip_code} onChange={e => setState({ ...state, zip_code: e.target.value })} placeholder="00000-000" />
      </div>
      <div className="md:col-span-2 space-y-1">
        <Label>Endereço (rua/avenida)</Label>
        <Input value={state.address} onChange={e => setState({ ...state, address: e.target.value })} placeholder="Rua Exemplo" />
      </div>
      <div className="space-y-1">
        <Label>Número</Label>
        <Input value={state.address_number} onChange={e => setState({ ...state, address_number: e.target.value })} placeholder="123" />
      </div>
      <div className="space-y-1">
        <Label>Complemento</Label>
        <Input value={state.complement} onChange={e => setState({ ...state, complement: e.target.value })} placeholder="Apto, bloco..." />
      </div>
      <div className="space-y-1">
        <Label>Bairro</Label>
        <Input value={state.neighborhood} onChange={e => setState({ ...state, neighborhood: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label>Cidade</Label>
        <Input value={state.city} onChange={e => setState({ ...state, city: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label>UF</Label>
        <Input value={state.state} onChange={e => setState({ ...state, state: e.target.value.toUpperCase().slice(0, 2) })} maxLength={2} />
      </div>
    </div>
  );

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-primary" />Funcionários</h1>
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground hidden md:block">Gerencie os perfis dos funcionários</p>
            <Button size="sm" className="gap-1.5" onClick={() => { setInviteForm(EMPTY_FORM); setTempPasswordShown(''); setOpenInvite(true); }}>
              <UserPlus className="w-4 h-4" /> Novo Funcionário
            </Button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-2">
          <div className="relative w-full md:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar nome, CPF, e-mail ou telefone..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ativos">Ativos</SelectItem>
              <SelectItem value="cancelados">Cancelados</SelectItem>
              <SelectItem value="todos">Todos</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="bg-muted text-muted-foreground text-xs">
            <th className="px-4 py-2 text-left whitespace-nowrap">Nome</th>
            <th className="px-4 py-2 text-left whitespace-nowrap">Contato</th>
            <th className="px-4 py-2 text-left whitespace-nowrap">Cargo</th>
            <th className="px-4 py-2 text-left whitespace-nowrap">Admissão</th>
            <th className="px-4 py-2 text-right whitespace-nowrap">Comissão</th>
            <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
            <th className="px-4 py-2 whitespace-nowrap"></th>
          </tr></thead>
          <tbody>
            {loadingList && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
            {!loadingList && filtered.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Nenhum funcionário encontrado</td></tr>}
            {!loadingList && filtered.map(e => (
              <tr key={e.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-medium whitespace-nowrap">{e.full_name || '-'}</td>
                <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">
                  <div>{e.phone || '-'}</div>
                  <div className="text-xs">{e.email || ''}</div>
                </td>
                <td className="px-4 py-2 whitespace-nowrap">{roleLabel(e.role)}</td>
                <td className="px-4 py-2 whitespace-nowrap">{formatDate(e.hire_date)}</td>
                <td className="px-4 py-2 text-right whitespace-nowrap">{(Number(e.commission_percent) || 0)}%</td>
                <td className="px-4 py-2 text-center whitespace-nowrap">{e.is_active !== false ? <Badge className="badge-active">Ativo</Badge> : <Badge variant="outline">Cancelado</Badge>}</td>
                <td className="px-4 py-2"><div className="flex gap-1 justify-end">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(e)} title="Editar"><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-500" onClick={() => openResetPassword(e)} title="Redefinir Senha"><KeyRound className="w-3.5 h-3.5" /></Button>
                  {e.is_active !== false ? (
                    <Button
                      variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => setCancelTarget(e)} title="Cancelar acesso"
                      disabled={e.id === currentProfile?.id}
                    >
                      <UserX className="w-3.5 h-3.5" />
                    </Button>
                  ) : (
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-success hover:text-success" onClick={() => reactivate(e)} title="Reativar acesso">
                      <UserCheck className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table></div></CardContent></Card>
      </div>

      {/* Editar funcionário */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar Funcionário</DialogTitle></DialogHeader>
          {renderFormFields(form, setForm, false)}
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Redefinir senha */}
      <Dialog open={openPassword} onOpenChange={setOpenPassword}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle>Redefinir Senha</DialogTitle>
            <DialogDescription>Defina uma nova senha para {editing?.full_name || editing?.email}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Nova Senha</Label>
              <Input type="text" value={passwordForm.newPassword} onChange={e => setPasswordForm({ newPassword: e.target.value })} placeholder="Mínimo de 6 caracteres" />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setOpenPassword(false)}>Cancelar</Button>
            <Button onClick={savePassword} disabled={loading}>{loading ? 'Salvando...' : 'Salvar Senha'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Novo funcionário */}
      <Dialog open={openInvite} onOpenChange={v => { if (!v) { setOpenInvite(false); setTempPasswordShown(''); } }}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus className="w-4 h-4 text-primary" />Novo Funcionário</DialogTitle>
            <DialogDescription>Cadastro completo do funcionário com dados pessoais e endereço.</DialogDescription>
          </DialogHeader>
          {!tempPasswordShown ? (
            <>
              {renderFormFields(inviteForm, setInviteForm, true)}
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

      {/* Cancelar acesso */}
      <AlertDialog open={!!cancelTarget} onOpenChange={o => { if (!o) setCancelTarget(null); }}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar acesso do funcionário?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{cancelTarget?.full_name}</strong> perderá o acesso ao sistema imediatamente
              e não conseguirá mais fazer login. O histórico de vendas e registros é preservado.
              Você poderá reativar o acesso depois.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmCancel}
              disabled={cancelling}
            >
              {cancelling ? 'Cancelando...' : 'Cancelar acesso'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
