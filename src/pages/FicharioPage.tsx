import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  BookUser, Search, Loader2, UserRound, Phone, Mail, MapPin, Star, Wallet,
  CreditCard, ShoppingBag, StickyNote, ChevronDown, ChevronRight, Save,
  AlertTriangle, CalendarDays, Receipt, IdCard, Cake, CheckCircle2, FileText,
  Banknote, TrendingUp, Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Client, CreditSale, Sale } from '@/types';

// ── tipos locais ──────────────────────────────────────────────────────────────
// A coluna clients.notes existe no banco, mas ainda não está no tipo compartilhado.
type ClientRecord = Client & { notes?: string | null };

interface AccountReceivable {
  id: string;
  sale_id?: string | null;
  client_id?: string | null;
  description?: string | null;
  installment_number?: number | null;
  total_installments?: number | null;
  amount: number;
  amount_paid: number;
  due_date: string;
  paid_at?: string | null;
  status: string;
  created_at: string;
}

// ── helpers ───────────────────────────────────────────────────────────────────
const money = (v?: number | null) =>
  (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const formatDate = (v?: string | null) => {
  if (!v) return '-';
  const d = v.length <= 10 ? new Date(`${v}T00:00:00`) : new Date(v);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('pt-BR');
};

const formatDateTime = (v?: string | null) => {
  if (!v) return '-';
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? '-'
    : d.toLocaleString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
};

const maskCPF = (v?: string | null) => {
  if (!v) return '-';
  const d = v.replace(/\D/g, '');
  return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : v;
};

const maskPhone = (v?: string | null) => {
  if (!v) return '-';
  const d = v.replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  return v;
};

const maskCEP = (v?: string | null) => {
  if (!v) return '-';
  const d = v.replace(/\D/g, '');
  return d.length === 8 ? d.replace(/(\d{5})(\d{3})/, '$1-$2') : v;
};

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const isOverdue = (due?: string | null) => !!due && due.slice(0, 10) < todayISO();

const PAID_STATUSES = ['pago', 'recebido', 'quitado', 'baixado'];
const CANCELED_STATUSES = ['cancelado', 'cancelada', 'estornado'];
const isPaidStatus = (s?: string | null) => PAID_STATUSES.includes((s || '').toLowerCase());
const isCanceledStatus = (s?: string | null) => CANCELED_STATUSES.includes((s || '').toLowerCase());
const isOpenStatus = (s?: string | null) => !isPaidStatus(s) && !isCanceledStatus(s);

const PAYMENT_LABELS: Record<string, string> = {
  dinheiro: 'Dinheiro',
  cartao_credito: 'Cartão de Crédito',
  cartao_debito: 'Cartão de Débito',
  pix: 'PIX',
  crediario: 'Crediário',
  convenio: 'Convênio',
  cashback: 'Cashback',
  pontos: 'Pontos',
};

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase() || '').join('') || '?';

const fullAddress = (c: ClientRecord) =>
  [c.address, c.city, c.state, c.zip_code ? maskCEP(c.zip_code) : null]
    .filter(Boolean).join(', ') || '-';

// ── componentes auxiliares ────────────────────────────────────────────────────
function Stat({
  label, value, icon: Icon, tone,
}: {
  label: string;
  value: ReactNode;
  icon: ComponentType<{ className?: string }>;
  tone?: string;
}) {
  return (
    <div className="rounded-md border bg-muted/40 px-3 py-2 min-w-0">
      <div className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-muted-foreground">
        <Icon className="w-3 h-3 shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      <div className={cn('text-sm font-semibold mt-0.5 truncate', tone)}>{value}</div>
    </div>
  );
}

function InfoField({
  label, value, icon: Icon,
}: {
  label: string;
  value: ReactNode;
  icon?: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-md border bg-card px-3 py-2 min-w-0">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
        {Icon && <Icon className="w-3 h-3 shrink-0" />}
        <span className="truncate">{label}</span>
      </div>
      <div className="text-sm font-medium mt-0.5 break-words">{value || '-'}</div>
    </div>
  );
}

function SaleStatusBadge({ status }: { status?: string | null }) {
  if (status === 'concluida') return <Badge className="badge-active">Concluída</Badge>;
  if (status === 'cancelada') return <Badge variant="destructive">Cancelada</Badge>;
  return <Badge className="badge-pending">Pendente</Badge>;
}

function CreditStatusBadge({ status, overdue }: { status?: string | null; overdue?: boolean }) {
  if (isPaidStatus(status)) return <Badge className="badge-active">Pago</Badge>;
  if (isCanceledStatus(status)) return <Badge variant="secondary">Cancelado</Badge>;
  if (overdue) return <Badge variant="destructive">Vencido</Badge>;
  return <Badge className="badge-low-stock">Em aberto</Badge>;
}

function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-8 text-center text-muted-foreground text-sm">
        {children}
      </td>
    </tr>
  );
}

// ── página ────────────────────────────────────────────────────────────────────
export default function FicharioPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loadingClients, setLoadingClients] = useState(true);

  const [selected, setSelected] = useState<ClientRecord | null>(null);
  const [creditSales, setCreditSales] = useState<CreditSale[]>([]);
  const [receivables, setReceivables] = useState<AccountReceivable[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loadingFile, setLoadingFile] = useState(false);
  const [expandedSale, setExpandedSale] = useState<string | null>(null);

  const [tab, setTab] = useState('dados');
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  // debounce da busca
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setDebouncedSearch(search), 350);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [search]);

  // ── lista de clientes ───────────────────────────────────────────────────────
  const loadClients = useCallback(async () => {
    setLoadingClients(true);
    try {
      let q = supabase
        .from('clients')
        .select('*')
        .eq('is_active', true)
        .order('name')
        .limit(50);

      const term = debouncedSearch.replace(/[%,()]/g, ' ').trim();
      if (term) {
        const digits = term.replace(/\D/g, '');
        if (digits.length >= 3) {
          q = q.or(`name.ilike.%${term}%,cpf.ilike.%${digits}%,phone.ilike.%${digits}%`);
        } else {
          q = q.ilike('name', `%${term}%`);
        }
      }

      const { data, error } = await q;
      if (error) throw error;
      setClients((data || []) as ClientRecord[]);
    } catch {
      setClients([]);
    } finally {
      setLoadingClients(false);
    }
  }, [debouncedSearch]);

  useEffect(() => { loadClients(); }, [loadClients]);

  // ── ficha do cliente ────────────────────────────────────────────────────────
  const loadFile = useCallback(async (client: ClientRecord) => {
    setLoadingFile(true);
    setExpandedSale(null);
    try {
      const [creditRes, arRes, salesRes] = await Promise.all([
        supabase.from('credit_sales').select('*').eq('client_id', client.id).order('due_date', { ascending: true }),
        supabase.from('accounts_receivable').select('*').eq('client_id', client.id).order('due_date', { ascending: true }),
        supabase
          .from('sales')
          .select('*, items:sale_items(*, product:products!sale_items_product_id_fkey(name))')
          .eq('client_id', client.id)
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      setCreditSales((creditRes.data || []) as CreditSale[]);
      setReceivables(arRes.error ? [] : ((arRes.data || []) as AccountReceivable[]));
      setSales((salesRes.data || []) as Sale[]);

      if (creditRes.error && salesRes.error) {
        toast.error('Não foi possível carregar os dados da ficha');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao carregar a ficha do cliente');
      setCreditSales([]);
      setReceivables([]);
      setSales([]);
    } finally {
      setLoadingFile(false);
    }
  }, []);

  const selectClient = (c: ClientRecord) => {
    setSelected(c);
    setNotes(c.notes || '');
    setTab('dados');
    loadFile(c);
  };

  // seleciona automaticamente o primeiro resultado quando nada está selecionado
  useEffect(() => {
    if (loadingClients || clients.length === 0) return;
    if (selected && clients.some(c => c.id === selected.id)) return;
    const first = clients[0];
    setSelected(first);
    setNotes(first.notes || '');
    loadFile(first);
  }, [clients, loadingClients, selected, loadFile]);

  // ── observações ─────────────────────────────────────────────────────────────
  const saveNotes = async () => {
    if (!selected) return;
    setSavingNotes(true);
    const { error } = await supabase.from('clients').update({ notes }).eq('id', selected.id);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Observações salvas');
      setSelected(s => (s ? { ...s, notes } : s));
      setClients(list => list.map(c => (c.id === selected.id ? { ...c, notes } : c)));
    }
    setSavingNotes(false);
  };

  // ── totais ──────────────────────────────────────────────────────────────────
  const creditOpen = useMemo(
    () => creditSales.filter(c => isOpenStatus(c.status) && Number(c.remaining_amount) > 0.005),
    [creditSales],
  );

  const openCreditSaleIds = useMemo(
    () => new Set(creditOpen.map(c => c.sale_id).filter(Boolean) as string[]),
    [creditOpen],
  );

  // contas a receber já representadas por um crediário em aberto não são somadas duas vezes
  const receivablesOpen = useMemo(
    () => receivables.filter(r =>
      isOpenStatus(r.status)
      && Number(r.amount) - Number(r.amount_paid) > 0.005
      && !(r.sale_id && openCreditSaleIds.has(r.sale_id)),
    ),
    [receivables, openCreditSaleIds],
  );

  const creditDebt = useMemo(
    () => creditOpen.reduce((s, c) => s + Number(c.remaining_amount || 0), 0),
    [creditOpen],
  );

  const arDebt = useMemo(
    () => receivablesOpen.reduce((s, r) => s + Math.max(0, Number(r.amount || 0) - Number(r.amount_paid || 0)), 0),
    [receivablesOpen],
  );

  const totalDebt = creditDebt + arDebt;

  const overdueDebt = useMemo(() => {
    const fromCredit = creditOpen
      .filter(c => isOverdue(c.due_date))
      .reduce((s, c) => s + Number(c.remaining_amount || 0), 0);
    const fromAr = receivablesOpen
      .filter(r => isOverdue(r.due_date))
      .reduce((s, r) => s + Math.max(0, Number(r.amount || 0) - Number(r.amount_paid || 0)), 0);
    return fromCredit + fromAr;
  }, [creditOpen, receivablesOpen]);

  const upcomingDebt = Math.max(0, totalDebt - overdueDebt);

  const totalPurchased = useMemo(
    () => sales.filter(s => s.status !== 'cancelada').reduce((s, x) => s + Number(x.total || 0), 0),
    [sales],
  );

  const lastPurchase = useMemo(
    () => sales.find(s => s.status !== 'cancelada')?.created_at || null,
    [sales],
  );

  const creditLimit = Number(selected?.credit_limit) || 0;
  const availableCredit = Math.max(0, creditLimit - totalDebt);
  const openDebtCount = creditOpen.length + receivablesOpen.length;

  // ── render ──────────────────────────────────────────────────────────────────
  return (
    <MainLayout>
      <div className="space-y-4">
        {/* cabeçalho */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <BookUser className="w-5 h-5 text-primary shrink-0" />
            <h1 className="text-xl font-bold truncate">Fichário</h1>
            <span className="text-sm text-muted-foreground shrink-0">
              ({clients.length.toLocaleString('pt-BR')})
            </span>
          </div>
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, CPF ou telefone..."
              className="pl-9"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] items-start">
          {/* lista de clientes */}
          <Card className="lg:sticky lg:top-4">
            <CardHeader className="px-4 py-3 border-b">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-primary" />
                  Clientes
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {loadingClients ? '...' : `${clients.length} encontrados`}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[260px] lg:max-h-[calc(100vh-15rem)] overflow-y-auto">
                {loadingClients && (
                  <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                    <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
                    Carregando...
                  </div>
                )}

                {!loadingClients && clients.length === 0 && (
                  <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                    {debouncedSearch
                      ? 'Nenhum cliente encontrado para esta busca.'
                      : 'Nenhum cliente cadastrado.'}
                  </div>
                )}

                {!loadingClients && clients.map(c => {
                  const active = selected?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectClient(c)}
                      className={cn(
                        'w-full text-left px-4 py-2.5 border-b last:border-b-0 transition-colors hover:bg-muted/60',
                        active && 'bg-primary/10 border-l-2 border-l-primary',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn('text-sm truncate', active ? 'font-semibold text-primary' : 'font-medium')}>
                          {c.name}
                        </span>
                        {!c.is_active && <Badge variant="secondary" className="shrink-0">Inativo</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground truncate mt-0.5">
                        {maskCPF(c.cpf)} · {maskPhone(c.phone)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* ficha */}
          <div className="min-w-0 space-y-4">
            {!selected && (
              <Card className="border-dashed">
                <CardContent className="py-16 flex flex-col items-center justify-center text-center gap-2">
                  <BookUser className="w-10 h-10 text-muted-foreground/60" />
                  <p className="font-medium">Nenhum cliente selecionado</p>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Busque por nome, CPF ou telefone e selecione um cliente na lista para abrir a ficha completa.
                  </p>
                </CardContent>
              </Card>
            )}

            {selected && loadingFile && (
              <Card>
                <CardContent className="py-16 text-center text-muted-foreground">
                  <Loader2 className="w-6 h-6 animate-spin inline-block mr-2" />
                  Carregando ficha do cliente...
                </CardContent>
              </Card>
            )}

            {selected && !loadingFile && (
              <>
                {/* resumo */}
                <Card>
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shrink-0">
                        {initialsOf(selected.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-lg font-bold truncate">{selected.name}</h2>
                          <Badge className={selected.is_active ? 'badge-active' : 'badge-pending'}>
                            {selected.is_active ? 'Ativo' : 'Inativo'}
                          </Badge>
                          {openDebtCount > 0 && (
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              {openDebtCount} em aberto
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <IdCard className="w-3.5 h-3.5" />{maskCPF(selected.cpf)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5" />{maskPhone(selected.phone)}
                          </span>
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <Mail className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{selected.email || '-'}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{fullAddress(selected)}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                      <Stat label="Pontos" value={Number(selected.points || 0).toLocaleString('pt-BR')} icon={Star} />
                      <Stat label="Cashback" value={money(selected.cashback_balance)} icon={Wallet} tone="text-success" />
                      <Stat label="Limite" value={money(creditLimit)} icon={CreditCard} />
                      <Stat
                        label="Disponível"
                        value={money(availableCredit)}
                        icon={CheckCircle2}
                        tone={availableCredit > 0 ? 'text-success' : 'text-muted-foreground'}
                      />
                      <Stat label="Total comprado" value={money(totalPurchased)} icon={ShoppingBag} />
                      <Stat label="Última compra" value={lastPurchase ? formatDate(lastPurchase) : '—'} icon={CalendarDays} />
                    </div>
                  </CardContent>
                </Card>

                {/* abas */}
                <Tabs value={tab} onValueChange={setTab}>
                  <TabsList className="flex-wrap h-auto">
                    <TabsTrigger value="dados" className="gap-1.5">
                      <UserRound className="w-3.5 h-3.5" />Dados
                    </TabsTrigger>
                    <TabsTrigger value="crediario" className="gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" />Crediário
                      {openDebtCount > 0 && (
                        <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{openDebtCount}</Badge>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="compras" className="gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5" />Compras
                      {sales.length > 0 && (
                        <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{sales.length}</Badge>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="observacoes" className="gap-1.5">
                      <StickyNote className="w-3.5 h-3.5" />Observações
                    </TabsTrigger>
                  </TabsList>

                  {/* ── Dados ── */}
                  <TabsContent value="dados" className="mt-4">
                    <Card>
                      <CardHeader className="px-4 py-3 border-b">
                        <CardTitle className="text-sm flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-primary" />
                          Dados cadastrais
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4">
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          <InfoField label="Nome completo" value={selected.name} icon={UserRound} />
                          <InfoField label="CPF" value={maskCPF(selected.cpf)} icon={IdCard} />
                          <InfoField label="Telefone" value={maskPhone(selected.phone)} icon={Phone} />
                          <InfoField label="E-mail" value={selected.email || '-'} icon={Mail} />
                          <InfoField label="Data de nascimento" value={formatDate(selected.birth_date)} icon={Cake} />
                          <InfoField label="Cliente desde" value={formatDate(selected.created_at)} icon={CalendarDays} />
                          <InfoField label="Endereço" value={selected.address || '-'} icon={MapPin} />
                          <InfoField label="Cidade" value={selected.city || '-'} icon={MapPin} />
                          <InfoField label="UF" value={selected.state || '-'} icon={MapPin} />
                          <InfoField label="CEP" value={maskCEP(selected.zip_code)} icon={MapPin} />
                          <InfoField label="Limite de crédito" value={money(creditLimit)} icon={CreditCard} />
                          <InfoField
                            label="Crédito disponível"
                            value={
                              <span className={availableCredit > 0 ? 'text-success' : 'text-destructive'}>
                                {money(availableCredit)}
                              </span>
                            }
                            icon={CheckCircle2}
                          />
                          <InfoField
                            label="Saldo devedor"
                            value={
                              <span className={totalDebt > 0 ? 'text-destructive' : undefined}>
                                {money(totalDebt)}
                              </span>
                            }
                            icon={Banknote}
                          />
                          <InfoField label="Pontos" value={Number(selected.points || 0).toLocaleString('pt-BR')} icon={Star} />
                          <InfoField label="Cashback" value={money(selected.cashback_balance)} icon={Wallet} />
                          <InfoField label="Total comprado" value={money(totalPurchased)} icon={TrendingUp} />
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* ── Crediário ── */}
                  <TabsContent value="crediario" className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2">
                        <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Saldo devedor</div>
                        <div className="text-lg font-bold text-destructive">{money(totalDebt)}</div>
                      </div>
                      <div className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2">
                        <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Vencido</div>
                        <div className="text-lg font-bold text-warning">{money(overdueDebt)}</div>
                      </div>
                      <div className="rounded-md border bg-muted/40 px-3 py-2">
                        <div className="text-[11px] uppercase tracking-wide text-muted-foreground">A vencer</div>
                        <div className="text-lg font-bold">{money(upcomingDebt)}</div>
                      </div>
                    </div>

                    <Card>
                      <CardHeader className="px-4 py-3 border-b">
                        <CardTitle className="text-sm flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-primary" />
                          Crediário
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-muted text-muted-foreground text-xs">
                                <th className="px-4 py-2 text-left whitespace-nowrap">Vencimento</th>
                                <th className="px-4 py-2 text-left whitespace-nowrap">Parcelas</th>
                                <th className="px-4 py-2 text-right whitespace-nowrap">Total</th>
                                <th className="px-4 py-2 text-right whitespace-nowrap">Pago</th>
                                <th className="px-4 py-2 text-right whitespace-nowrap">Saldo</th>
                                <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {creditSales.length === 0 && (
                                <EmptyRow colSpan={6}>Nenhum crediário registrado para este cliente.</EmptyRow>
                              )}
                              {creditSales.map(c => (
                                <tr key={c.id} className="border-t hover:bg-muted/40 transition-colors">
                                  <td className="px-4 py-2 whitespace-nowrap">
                                    <span className={cn(isOpenStatus(c.status) && isOverdue(c.due_date) && 'text-destructive font-medium')}>
                                      {formatDate(c.due_date)}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">
                                    {c.installments ? `${c.installments}x de ${money(c.installment_amount)}` : '-'}
                                  </td>
                                  <td className="px-4 py-2 text-right whitespace-nowrap">{money(c.total_amount)}</td>
                                  <td className="px-4 py-2 text-right text-success whitespace-nowrap">{money(c.paid_amount)}</td>
                                  <td className="px-4 py-2 text-right font-medium whitespace-nowrap">
                                    <span className={Number(c.remaining_amount) > 0 ? 'text-destructive' : 'text-muted-foreground'}>
                                      {money(c.remaining_amount)}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2 text-center whitespace-nowrap">
                                    <CreditStatusBadge status={c.status} overdue={isOverdue(c.due_date)} />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="px-4 py-3 border-b">
                        <CardTitle className="text-sm flex items-center gap-1.5">
                          <Receipt className="w-4 h-4 text-primary" />
                          Contas a receber em aberto
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-muted text-muted-foreground text-xs">
                                <th className="px-4 py-2 text-left whitespace-nowrap">Descrição</th>
                                <th className="px-4 py-2 text-left whitespace-nowrap">Parcela</th>
                                <th className="px-4 py-2 text-left whitespace-nowrap">Vencimento</th>
                                <th className="px-4 py-2 text-right whitespace-nowrap">Valor</th>
                                <th className="px-4 py-2 text-right whitespace-nowrap">Pago</th>
                                <th className="px-4 py-2 text-right whitespace-nowrap">Saldo</th>
                                <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {receivablesOpen.length === 0 && (
                                <EmptyRow colSpan={7}>Nenhuma conta a receber em aberto.</EmptyRow>
                              )}
                              {receivablesOpen.map(r => {
                                const remaining = Math.max(0, Number(r.amount || 0) - Number(r.amount_paid || 0));
                                return (
                                  <tr key={r.id} className="border-t hover:bg-muted/40 transition-colors">
                                    <td className="px-4 py-2 max-w-[220px] truncate">{r.description || 'Parcela de venda'}</td>
                                    <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">
                                      {r.installment_number && r.total_installments
                                        ? `${r.installment_number}/${r.total_installments}`
                                        : '-'}
                                    </td>
                                    <td className="px-4 py-2 whitespace-nowrap">
                                      <span className={cn(isOverdue(r.due_date) && 'text-destructive font-medium')}>
                                        {formatDate(r.due_date)}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2 text-right whitespace-nowrap">{money(r.amount)}</td>
                                    <td className="px-4 py-2 text-right text-success whitespace-nowrap">{money(r.amount_paid)}</td>
                                    <td className="px-4 py-2 text-right font-medium text-destructive whitespace-nowrap">{money(remaining)}</td>
                                    <td className="px-4 py-2 text-center whitespace-nowrap">
                                      <CreditStatusBadge status={r.status} overdue={isOverdue(r.due_date)} />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* ── Compras ── */}
                  <TabsContent value="compras" className="mt-4">
                    <Card>
                      <CardHeader className="px-4 py-3 border-b">
                        <CardTitle className="text-sm flex items-center gap-1.5">
                          <ShoppingBag className="w-4 h-4 text-primary" />
                          Histórico de compras
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-muted text-muted-foreground text-xs">
                                <th className="px-4 py-2 text-left whitespace-nowrap">Nº</th>
                                <th className="px-4 py-2 text-left whitespace-nowrap">Data</th>
                                <th className="px-4 py-2 text-right whitespace-nowrap">Total</th>
                                <th className="px-4 py-2 text-left whitespace-nowrap">Pagamento</th>
                                <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                                <th className="px-4 py-2 text-right whitespace-nowrap">Itens</th>
                              </tr>
                            </thead>
                            <tbody>
                              {sales.length === 0 && (
                                <EmptyRow colSpan={6}>Nenhuma compra registrada para este cliente.</EmptyRow>
                              )}
                              {sales.map(s => {
                                const expanded = expandedSale === s.id;
                                const items = s.items || [];
                                return (
                                  <Fragment key={s.id}>
                                    <tr className="border-t hover:bg-muted/40 transition-colors">
                                      <td className="px-4 py-2 font-medium whitespace-nowrap">
                                        #{s.sale_number || s.id.slice(0, 8)}
                                      </td>
                                      <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">
                                        {formatDateTime(s.created_at)}
                                      </td>
                                      <td className="px-4 py-2 text-right font-medium whitespace-nowrap">{money(s.total)}</td>
                                      <td className="px-4 py-2 whitespace-nowrap">
                                        {PAYMENT_LABELS[s.payment_method] || s.payment_method || '-'}
                                      </td>
                                      <td className="px-4 py-2 text-center whitespace-nowrap">
                                        <SaleStatusBadge status={s.status} />
                                      </td>
                                      <td className="px-4 py-2 text-right">
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-7 gap-1 text-xs"
                                          onClick={() => setExpandedSale(expanded ? null : s.id)}
                                        >
                                          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                          {expanded ? 'Ocultar' : `${items.length} item(ns)`}
                                        </Button>
                                      </td>
                                    </tr>
                                    {expanded && (
                                      <tr className="bg-muted/30">
                                        <td colSpan={6} className="px-4 py-3">
                                          {items.length === 0 ? (
                                            <p className="text-xs text-muted-foreground">
                                              Nenhum item registrado para esta venda.
                                            </p>
                                          ) : (
                                            <div className="overflow-x-auto rounded-md border bg-card">
                                              <table className="w-full text-xs">
                                                <thead>
                                                  <tr className="bg-muted text-muted-foreground">
                                                    <th className="px-3 py-1.5 text-left whitespace-nowrap">Produto</th>
                                                    <th className="px-3 py-1.5 text-right whitespace-nowrap">Qtd.</th>
                                                    <th className="px-3 py-1.5 text-right whitespace-nowrap">Unitário</th>
                                                    <th className="px-3 py-1.5 text-right whitespace-nowrap">Total</th>
                                                  </tr>
                                                </thead>
                                                <tbody>
                                                  {items.map(it => (
                                                    <tr key={it.id} className="border-t">
                                                      <td className="px-3 py-1.5">{it.product?.name || 'Produto'}</td>
                                                      <td className="px-3 py-1.5 text-right whitespace-nowrap">{it.quantity}</td>
                                                      <td className="px-3 py-1.5 text-right whitespace-nowrap">{money(it.unit_price)}</td>
                                                      <td className="px-3 py-1.5 text-right font-medium whitespace-nowrap">{money(it.total)}</td>
                                                    </tr>
                                                  ))}
                                                </tbody>
                                              </table>
                                            </div>
                                          )}
                                        </td>
                                      </tr>
                                    )}
                                  </Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* ── Observações ── */}
                  <TabsContent value="observacoes" className="mt-4">
                    <Card>
                      <CardHeader className="px-4 py-3 border-b">
                        <CardTitle className="text-sm flex items-center gap-1.5">
                          <StickyNote className="w-4 h-4 text-primary" />
                          Observações do cliente
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 space-y-3">
                        <Textarea
                          rows={8}
                          placeholder="Anote preferências, restrições, histórico de atendimento..."
                          value={notes}
                          onChange={e => setNotes(e.target.value)}
                        />
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <p className="text-xs text-muted-foreground">
                            {notes.length.toLocaleString('pt-BR')} caracteres · visível para toda a equipe
                          </p>
                          <Button
                            onClick={saveNotes}
                            disabled={savingNotes || notes === (selected.notes || '')}
                            className="gap-2"
                          >
                            {savingNotes
                              ? <Loader2 className="w-4 h-4 animate-spin" />
                              : <Save className="w-4 h-4" />}
                            {savingNotes ? 'Salvando...' : 'Salvar observações'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
