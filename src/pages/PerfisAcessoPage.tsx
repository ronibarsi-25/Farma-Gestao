import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  KeyRound, Shield, Users, RefreshCw, Save, RotateCcw, Info
} from 'lucide-react';
import {
  ROLE_LABELS, ROLE_DESCRIPTIONS, ROLE_COLORS,
  ALL_MODULES, MODULE_GROUPS, DEFAULT_ROLE_MODULES,
  invalidatePermCache,
} from '@/lib/permissions';
import type { UserRole } from '@/types';

const CONFIGURABLE_ROLES: UserRole[] = ['manager', 'pharmacist', 'cashier', 'deliverer', 'user'];

interface UserProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  position: string | null;
  is_active: boolean;
}

export default function PerfisAcessoPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  // Aba de usuários
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [savingUser, setSavingUser] = useState<string | null>(null);

  // Aba de permissões por perfil
  const [selectedRole, setSelectedRole] = useState<UserRole>('manager');
  // moduleKey -> allowed (estado local editável)
  const [perms, setPerms] = useState<Record<string, boolean>>({});
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => { loadUsers(); }, []);
  useEffect(() => { loadRolePerms(selectedRole); }, [selectedRole]);

  const loadUsers = async () => {
    setLoadingUsers(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, position, is_active')
      .order('full_name');
    if (error) toast.error('Erro ao carregar usuários');
    setUsers((data || []) as UserProfile[]);
    setLoadingUsers(false);
  };

  const loadRolePerms = async (role: UserRole) => {
    setLoadingPerms(true);
    setDirty(false);
    const { data } = await supabase
      .from('role_permissions')
      .select('module_key, allowed')
      .eq('role', role);

    // Monta estado: banco tem prioridade, fallback = DEFAULT_ROLE_MODULES
    const dbMap: Record<string, boolean> = {};
    (data || []).forEach((r: { module_key: string; allowed: boolean }) => {
      dbMap[r.module_key] = r.allowed;
    });

    const merged: Record<string, boolean> = {};
    ALL_MODULES.forEach(m => {
      merged[m.key] = dbMap[m.key] !== undefined
        ? dbMap[m.key]
        : (DEFAULT_ROLE_MODULES[role]?.includes(m.key) ?? false);
    });
    setPerms(merged);
    setLoadingPerms(false);
  };

  const updateRole = async (userId: string, newRole: UserRole) => {
    if (!isAdmin) { toast.error('Sem permissão'); return; }
    setSavingUser(userId);
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
    if (error) { toast.error('Erro ao atualizar perfil'); }
    else {
      toast.success('Perfil atualizado!');
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    }
    setSavingUser(null);
  };

  const togglePerm = (key: string, val: boolean) => {
    setPerms(p => ({ ...p, [key]: val }));
    setDirty(true);
  };

  const toggleGroup = (group: string, val: boolean) => {
    const keys = ALL_MODULES.filter(m => m.group === group).map(m => m.key);
    setPerms(p => {
      const next = { ...p };
      keys.forEach(k => { next[k] = val; });
      return next;
    });
    setDirty(true);
  };

  const savePerms = async () => {
    if (!isAdmin) return;
    setSaving(true);
    let hasError = false;
    for (const [moduleKey, allowed] of Object.entries(perms)) {
      const { error } = await supabase.rpc('upsert_role_permission', {
        p_role: selectedRole,
        p_module_key: moduleKey,
        p_allowed: allowed,
      });
      if (error) { hasError = true; console.error(error); }
    }
    invalidatePermCache();
    setSaving(false);
    setDirty(false);
    if (hasError) toast.error('Alguns itens não foram salvos');
    else toast.success(`Permissões de "${ROLE_LABELS[selectedRole]}" salvas!`);
  };

  const resetToDefault = () => {
    const defaults: Record<string, boolean> = {};
    ALL_MODULES.forEach(m => {
      defaults[m.key] = DEFAULT_ROLE_MODULES[selectedRole]?.includes(m.key) ?? false;
    });
    setPerms(defaults);
    setDirty(true);
  };

  // Agrupa módulos por grupo
  const grouped = MODULE_GROUPS.map(g => ({
    group: g,
    modules: ALL_MODULES.filter(m => m.group === g),
  }));

  return (
    <MainLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold">Perfis de Acesso</h1>
        </div>

        <Tabs defaultValue="permissoes">
          <TabsList>
            <TabsTrigger value="permissoes" className="gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Permissões por Perfil
            </TabsTrigger>
            <TabsTrigger value="usuarios" className="gap-1.5">
              <Users className="w-3.5 h-3.5" /> Usuários
            </TabsTrigger>
          </TabsList>

          {/* ====== ABA PERMISSÕES ====== */}
          <TabsContent value="permissoes" className="mt-4 space-y-4">
            {!isAdmin && (
              <div className="flex items-center gap-2 bg-muted/60 border rounded-lg px-4 py-3 text-sm text-muted-foreground">
                <Info className="w-4 h-4 shrink-0" />
                Somente administradores podem editar permissões.
              </div>
            )}

            {/* Seleção de perfil */}
            <div className="flex flex-wrap gap-2">
              {CONFIGURABLE_ROLES.map(role => (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    selectedRole === role
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border hover:bg-muted'
                  }`}
                >
                  {ROLE_LABELS[role]}
                </button>
              ))}
            </div>

            {/* Descrição do perfil */}
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-3 flex items-start gap-3">
                <Shield className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-primary">{ROLE_LABELS[selectedRole]}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{ROLE_DESCRIPTIONS[selectedRole]}</p>
                </div>
              </CardContent>
            </Card>

            {/* Grid de módulos por grupo */}
            {loadingPerms ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
                <RefreshCw className="w-4 h-4 animate-spin" /> Carregando...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {grouped.map(({ group, modules }) => {
                  const allOn = modules.every(m => perms[m.key]);
                  const someOn = modules.some(m => perms[m.key]);
                  return (
                    <Card key={group}>
                      <CardHeader className="py-2.5 px-4 border-b">
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle className="text-sm">{group}</CardTitle>
                          {isAdmin && (
                            <div className="flex items-center gap-1.5">
                              <Checkbox
                                id={`grp-${group}`}
                                checked={allOn}
                                data-state={!allOn && someOn ? 'indeterminate' : allOn ? 'checked' : 'unchecked'}
                                onCheckedChange={v => toggleGroup(group, !!v)}
                              />
                              <Label htmlFor={`grp-${group}`} className="text-xs text-muted-foreground cursor-pointer">
                                {allOn ? 'Desmarcar todos' : 'Marcar todos'}
                              </Label>
                            </div>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="p-3 space-y-2">
                        {modules.map(m => (
                          <div key={m.key} className="flex items-center gap-2">
                            <Checkbox
                              id={`perm-${m.key}`}
                              checked={perms[m.key] ?? false}
                              onCheckedChange={v => isAdmin && togglePerm(m.key, !!v)}
                              disabled={!isAdmin}
                            />
                            <Label
                              htmlFor={`perm-${m.key}`}
                              className={`text-sm ${!isAdmin ? 'opacity-70' : 'cursor-pointer'}`}
                            >
                              {m.label}
                            </Label>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Botões de ação */}
            {isAdmin && (
              <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={resetToDefault}
                  disabled={saving}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restaurar padrão
                </Button>
                <Button
                  size="sm"
                  className="gap-1.5"
                  onClick={savePerms}
                  disabled={saving || !dirty}
                >
                  {saving
                    ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Salvando...</>
                    : <><Save className="w-3.5 h-3.5" /> Salvar permissões</>
                  }
                </Button>
              </div>
            )}
          </TabsContent>

          {/* ====== ABA USUÁRIOS ====== */}
          <TabsContent value="usuarios" className="mt-4 space-y-4">
            {/* Cards de resumo */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {(['admin', 'manager', 'pharmacist', 'cashier', 'deliverer', 'user'] as UserRole[]).map(role => (
                <Card key={role} className="h-full">
                  <CardContent className="p-3">
                    <div className="flex items-start gap-2">
                      <Shield className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-xs">{ROLE_LABELS[role]}</span>
                          <Badge variant="outline" className={`text-xs ${ROLE_COLORS[role]}`}>
                            {users.filter(u => u.role === role && u.is_active).length}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{ROLE_DESCRIPTIONS[role]}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Tabela */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Users className="w-4 h-4" /> Usuários do Sistema
                  </CardTitle>
                  <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={loadUsers}>
                    <RefreshCw className="w-3 h-3" /> Atualizar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {!isAdmin && (
                  <div className="px-4 py-3 bg-muted/50 border-b text-sm text-muted-foreground flex items-center gap-2">
                    <Shield className="w-4 h-4 shrink-0" />
                    Somente administradores podem alterar perfis de acesso.
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted text-muted-foreground text-xs border-b">
                        <th className="px-4 py-2 text-left whitespace-nowrap">Nome</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Usuário</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Cargo</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Perfil de Acesso</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingUsers ? (
                        <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                          <RefreshCw className="w-4 h-4 animate-spin inline mr-2" />Carregando...
                        </td></tr>
                      ) : users.length === 0 ? (
                        <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                          Nenhum usuário encontrado
                        </td></tr>
                      ) : users.map(u => (
                        <tr key={u.id} className="border-t hover:bg-muted/40">
                          <td className="px-4 py-2 font-medium whitespace-nowrap">
                            {u.full_name || '—'}
                            {u.id === profile?.id && <Badge variant="outline" className="ml-2 text-xs">Você</Badge>}
                          </td>
                          <td className="px-4 py-2 text-muted-foreground text-xs whitespace-nowrap">
                            {u.email?.replace('@miaoda.com', '') || '—'}
                          </td>
                          <td className="px-4 py-2 text-xs whitespace-nowrap">{u.position || '—'}</td>
                          <td className="px-4 py-2 text-center whitespace-nowrap">
                            <Badge variant={u.is_active ? 'default' : 'secondary'} className="text-xs">
                              {u.is_active ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap">
                            {isAdmin && u.id !== profile?.id ? (
                              <div className="flex items-center gap-2">
                                <select
                                  value={u.role}
                                  onChange={e => updateRole(u.id, e.target.value as UserRole)}
                                  disabled={savingUser === u.id}
                                  className="text-xs border rounded px-2 py-1 bg-background h-8"
                                >
                                  {(['admin','manager','pharmacist','cashier','deliverer','user'] as UserRole[]).map(r => (
                                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                                  ))}
                                </select>
                                {savingUser === u.id && <RefreshCw className="w-3 h-3 animate-spin text-muted-foreground" />}
                              </div>
                            ) : (
                              <Badge variant="outline" className={`text-xs ${ROLE_COLORS[u.role]}`}>
                                {ROLE_LABELS[u.role]}
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
