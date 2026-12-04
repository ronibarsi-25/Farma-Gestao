import { useCallback, useEffect, useRef, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import {
  Plus, Search, Pencil, Star, Trash2, Loader2,
  ChevronLeft, ChevronRight, MapPin, Users,
} from 'lucide-react';
import type { Client } from '@/types';

// ── máscaras ──────────────────────────────────────────────────────────────────
const maskCPF = (v: string) =>
  v.replace(/\D/g, '').slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');

const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 10)
    return d.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
  return d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
};

const maskCEP = (v: string) =>
  v.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d{0,3})/, '$1-$2');

// ── validação CPF ─────────────────────────────────────────────────────────────
const validarCPF = (cpf: string) => {
  const n = cpf.replace(/\D/g, '');
  if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
  let s = 0;
  for (let i = 0; i < 9; i++) s += +n[i] * (10 - i);
  let r = (s * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  if (r !== +n[9]) return false;
  s = 0;
  for (let i = 0; i < 10; i++) s += +n[i] * (11 - i);
  r = (s * 10) % 11;
  if (r === 10 || r === 11) r = 0;
  return r === +n[10];
};

// ── tipos do formulário ────────────────────────────────────────────────────────
const EMPTY_FORM = {
  name: '', cpf: '', phone: '', email: '',
  address: '', city: '', state: '', zip_code: '',
  birth_date: '', credit_limit: '',
};

type FormState = typeof EMPTY_FORM;

const PAGE_SIZE = 50;

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [loadingList, setLoadingList] = useState(false);

  // formulário
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);

  // exclusão
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  // debounce de busca
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(0);
    }, 350);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [search]);

  // ── carregar lista ──────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoadingList(true);
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let q = supabase
      .from('clients')
      .select('*', { count: 'exact' })
      .eq('is_active', true)
      .order('name')
      .range(from, to);

    if (debouncedSearch) {
      const s = debouncedSearch.replace(/\D/g, '');
      if (s.length >= 3) {
        q = q.or(`name.ilike.%${debouncedSearch}%,cpf.ilike.%${s}%,phone.ilike.%${s}%`);
      } else {
        q = q.ilike('name', `%${debouncedSearch}%`);
      }
    }

    const { data, count } = await q;
    setClients(data || []);
    setTotal(count ?? 0);
    setLoadingList(false);
  }, [page, debouncedSearch]);

  useEffect(() => { load(); }, [load]);

  // ── abrir formulário ────────────────────────────────────────────────────────
  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setForm({
      name: c.name,
      cpf: c.cpf ? maskCPF(c.cpf) : '',
      phone: c.phone ? maskPhone(c.phone) : '',
      email: c.email || '',
      address: c.address || '',
      city: c.city || '',
      state: c.state || '',
      zip_code: c.zip_code ? maskCEP(c.zip_code) : '',
      birth_date: c.birth_date || '',
      credit_limit: c.credit_limit != null ? String(c.credit_limit) : '',
    });
    setOpen(true);
  };

  // ── busca CEP via ViaCEP ────────────────────────────────────────────────────
  const buscarCEP = async () => {
    const cep = form.zip_code.replace(/\D/g, '');
    if (cep.length !== 8) { toast.error('CEP inválido'); return; }
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await res.json();
      if (data.erro) { toast.error('CEP não encontrado'); return; }
      setForm(f => ({
        ...f,
        address: data.logradouro || f.address,
        city: data.localidade || f.city,
        state: data.uf || f.state,
      }));
      toast.success('Endereço preenchido');
    } catch {
      toast.error('Erro ao buscar CEP');
    } finally {
      setCepLoading(false);
    }
  };

  // ── salvar ──────────────────────────────────────────────────────────────────
  const save = async () => {
    if (!form.name.trim()) { toast.error('Nome é obrigatório'); return; }

    const cpfRaw = form.cpf.replace(/\D/g, '');
    if (cpfRaw && !validarCPF(cpfRaw)) { toast.error('CPF inválido'); return; }

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      cpf: cpfRaw || null,
      phone: form.phone.replace(/\D/g, '') || null,
      email: form.email.trim() || null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim().toUpperCase() || null,
      zip_code: form.zip_code.replace(/\D/g, '') || null,
      birth_date: form.birth_date || null,
      credit_limit: form.credit_limit !== '' ? Number(form.credit_limit) : null,
    };

    if (editing) {
      const { error } = await supabase.from('clients').update(payload).eq('id', editing.id);
      if (error) toast.error(error.message);
      else { toast.success('Cliente atualizado com sucesso'); setOpen(false); load(); }
    } else {
      const { error } = await supabase.from('clients').insert(payload);
      if (error) {
        if (error.code === '23505') toast.error('CPF já cadastrado no sistema');
        else toast.error(error.message);
      } else {
        toast.success('Cliente cadastrado com sucesso');
        setOpen(false);
        load();
      }
    }
    setSaving(false);
  };

  // ── excluir ─────────────────────────────────────────────────────────────────
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase
      .from('clients')
      .update({ is_active: false })
      .eq('id', deleteTarget.id);
    if (error) toast.error(error.message);
    else { toast.success('Cliente removido'); load(); }
    setDeleteTarget(null);
  };

  // ── helpers ─────────────────────────────────────────────────────────────────
  const formatCPF = (v?: string) => {
    if (!v) return '-';
    const d = v.replace(/\D/g, '');
    return d.length === 11
      ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
      : v;
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const field = (key: keyof FormState, transform?: (v: string) => string) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = transform ? transform(e.target.value) : e.target.value;
      setForm(f => ({ ...f, [key]: v }));
    };

  return (
    <MainLayout>
      <div className="space-y-4">
        {/* cabeçalho */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-5 h-5 text-primary shrink-0" />
            <h1 className="text-xl font-bold truncate">Clientes</h1>
            {total > 0 && (
              <span className="text-sm text-muted-foreground shrink-0">
                ({total.toLocaleString('pt-BR')})
              </span>
            )}
          </div>
          <Button onClick={openNew} className="gap-2 shrink-0">
            <Plus className="w-4 h-4" />
            Novo Cliente
          </Button>
        </div>

        {/* busca */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, CPF ou telefone..."
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* tabela */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Nome</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">CPF</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Telefone</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Cidade</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Pontos</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Cashback</th>
                    <th className="px-4 py-2 whitespace-nowrap"></th>
                  </tr>
                </thead>
                <tbody>
                  {loadingList && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                        <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
                        Carregando...
                      </td>
                    </tr>
                  )}
                  {!loadingList && clients.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                        {debouncedSearch ? 'Nenhum cliente encontrado para esta busca.' : 'Nenhum cliente cadastrado.'}
                      </td>
                    </tr>
                  )}
                  {!loadingList && clients.map(c => (
                    <tr key={c.id} className="border-t hover:bg-muted/40 transition-colors">
                      <td className="px-4 py-2 font-medium max-w-[200px] truncate">{c.name}</td>
                      <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{formatCPF(c.cpf)}</td>
                      <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{c.phone ? maskPhone(c.phone) : '-'}</td>
                      <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{c.city || '-'}</td>
                      <td className="px-4 py-2 text-right">
                        <span className="flex items-center justify-end gap-1">
                          <Star className="w-3 h-3 text-yellow-500" />
                          {c.points}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right text-green-600 whitespace-nowrap">
                        R$ {c.cashback_balance.toFixed(2)}
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-1 justify-end">
                          <Button
                            variant="ghost" size="icon" className="h-7 w-7"
                            title="Editar" onClick={() => openEdit(c)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost" size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            title="Remover" onClick={() => setDeleteTarget(c)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* paginação */}
            {total > PAGE_SIZE && (
              <div className="flex items-center justify-between px-4 py-3 border-t text-sm text-muted-foreground">
                <span>
                  {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} de {total.toLocaleString('pt-BR')}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline" size="icon" className="h-7 w-7"
                    disabled={page === 0} onClick={() => setPage(p => p - 1)}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span>Pág. {page + 1} / {totalPages}</span>
                  <Button
                    variant="outline" size="icon" className="h-7 w-7"
                    disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Dialog de cadastro/edição ───────────────────────────────────────── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Cliente' : 'Novo Cliente'}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {/* nome */}
            <div className="md:col-span-2 space-y-1">
              <Label>Nome completo <span className="text-destructive">*</span></Label>
              <Input
                placeholder="Nome do cliente"
                value={form.name}
                onChange={field('name')}
                autoFocus
              />
            </div>

            {/* CPF */}
            <div className="space-y-1">
              <Label>CPF</Label>
              <Input
                placeholder="000.000.000-00"
                value={form.cpf}
                onChange={field('cpf', maskCPF)}
                inputMode="numeric"
              />
            </div>

            {/* telefone */}
            <div className="space-y-1">
              <Label>Telefone / WhatsApp</Label>
              <Input
                placeholder="(00) 00000-0000"
                value={form.phone}
                onChange={field('phone', maskPhone)}
                inputMode="tel"
              />
            </div>

            {/* e-mail */}
            <div className="md:col-span-2 space-y-1">
              <Label>E-mail</Label>
              <Input
                type="email"
                placeholder="email@exemplo.com"
                value={form.email}
                onChange={field('email')}
              />
            </div>

            {/* CEP + botão buscar */}
            <div className="space-y-1">
              <Label>CEP</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="00000-000"
                  value={form.zip_code}
                  onChange={field('zip_code', maskCEP)}
                  inputMode="numeric"
                  className="flex-1"
                />
                <Button
                  type="button" variant="outline" size="icon"
                  className="shrink-0" title="Buscar endereço pelo CEP"
                  onClick={buscarCEP} disabled={cepLoading}
                >
                  {cepLoading
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <MapPin className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {/* data nascimento */}
            <div className="space-y-1">
              <Label>Data de nascimento</Label>
              <Input
                type="date"
                value={form.birth_date}
                onChange={field('birth_date')}
              />
            </div>

            {/* endereço */}
            <div className="md:col-span-2 space-y-1">
              <Label>Endereço (rua, número)</Label>
              <Input
                placeholder="Rua Exemplo, 123"
                value={form.address}
                onChange={field('address')}
              />
            </div>

            {/* cidade */}
            <div className="space-y-1">
              <Label>Cidade</Label>
              <Input
                placeholder="Cidade"
                value={form.city}
                onChange={field('city')}
              />
            </div>

            {/* UF */}
            <div className="space-y-1">
              <Label>UF</Label>
              <Input
                placeholder="MG"
                value={form.state}
                onChange={e => setForm(f => ({ ...f, state: e.target.value.toUpperCase().slice(0, 2) }))}
                maxLength={2}
              />
            </div>

            {/* limite crediário */}
            <div className="space-y-1">
              <Label>Limite de crediário (R$)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="0,00"
                value={form.credit_limit}
                onChange={field('credit_limit')}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-3 pt-2 border-t">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={saving} className="min-w-[100px]">
              {saving
                ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Salvando...</>
                : (editing ? 'Salvar alterações' : 'Cadastrar cliente')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Confirmação de exclusão ─────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={o => { if (!o) setDeleteTarget(null); }}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              O cliente <strong>{deleteTarget?.name}</strong> será desativado e não aparecerá mais
              na listagem. Esta ação pode ser revertida pelo suporte.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
