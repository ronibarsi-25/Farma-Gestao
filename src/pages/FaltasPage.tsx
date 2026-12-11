import { useCallback, useEffect, useMemo, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Check, CheckCircle2, ClipboardList, Clock, Loader2, MoreHorizontal,
  PackageSearch, Pencil, Plus, RefreshCw, Search, ShoppingCart, Trash2,
} from 'lucide-react';

type Priority = 'alta' | 'media' | 'baixa';
type ShortageStatus = 'pendente' | 'em_pedido' | 'atendido' | 'cancelado';

interface StockShortage {
  id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  priority: Priority;
  client_name: string | null;
  status: ShortageStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface ProductOption {
  id: string;
  name: string;
  barcode: string | null;
  stock_quantity: number;
}

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Média' },
  { value: 'baixa', label: 'Baixa' },
];

const STATUS_OPTIONS: { value: ShortageStatus; label: string }[] = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'em_pedido', label: 'Em pedido' },
  { value: 'atendido', label: 'Atendido' },
  { value: 'cancelado', label: 'Cancelado' },
];

const PRIORITY_LABEL: Record<Priority, string> = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
const STATUS_LABEL: Record<ShortageStatus, string> = {
  pendente: 'Pendente',
  em_pedido: 'Em pedido',
  atendido: 'Atendido',
  cancelado: 'Cancelado',
};

const PRIORITY_BADGE: Record<Priority, string> = {
  alta: 'bg-destructive/10 text-destructive border-destructive/25',
  media: 'bg-warning/15 text-warning border-warning/25',
  baixa: 'bg-muted text-muted-foreground border-border',
};

const STATUS_BADGE: Record<ShortageStatus, string> = {
  pendente: 'bg-warning/15 text-warning border-warning/25',
  em_pedido: 'bg-info/15 text-info border-info/25',
  atendido: 'bg-success/15 text-success border-success/25',
  cancelado: 'bg-muted text-muted-foreground border-border',
};

const EMPTY_FORM = {
  product_id: '',
  product_name: '',
  quantity: 1,
  priority: 'media' as Priority,
  client_name: '',
  notes: '',
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit',
  });

export default function FaltasPage() {
  const { user } = useAuth();

  const [shortages, setShortages] = useState<StockShortage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ShortageStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | Priority>('all');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<StockShortage | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [productSearch, setProductSearch] = useState('');
  const [productOptions, setProductOptions] = useState<ProductOption[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ProductOption | null>(null);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [deleting, setDeleting] = useState<StockShortage | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadingList(true);
    try {
      const { data, error } = await supabase
        .from('stock_shortages')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        toast.error(`Erro ao carregar faltas: ${error.message}`);
        setShortages([]);
      } else {
        setShortages((data || []) as StockShortage[]);
      }
    } catch {
      setShortages([]);
      toast.error('Erro ao carregar o caderno de faltas');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Busca de produtos cadastrados dentro do dialog (com debounce)
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingProducts(true);
      const term = productSearch.trim().replace(/[,()]/g, '');
      let query = supabase
        .from('products')
        .select('id,name,barcode,stock_quantity')
        .eq('is_active', true)
        .order('name')
        .limit(20);
      if (term) query = query.or(`name.ilike.%${term}%,barcode.ilike.%${term}%`);
      const { data } = await query;
      if (cancelled) return;
      setProductOptions((data || []) as ProductOption[]);
      setLoadingProducts(false);
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [productSearch, open]);

  const stats = useMemo(() => ({
    pendente: shortages.filter(s => s.status === 'pendente').length,
    em_pedido: shortages.filter(s => s.status === 'em_pedido').length,
    atendido: shortages.filter(s => s.status === 'atendido').length,
    total: shortages.length,
  }), [shortages]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return shortages.filter(s => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && s.priority !== priorityFilter) return false;
      if (!term) return true;
      return s.product_name.toLowerCase().includes(term)
        || (s.client_name || '').toLowerCase().includes(term);
    });
  }, [shortages, search, statusFilter, priorityFilter]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
  };

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setSelectedProduct(null);
    setProductSearch('');
    setProductOptions([]);
    setOpen(true);
  };

  const openEdit = (item: StockShortage) => {
    setEditing(item);
    setForm({
      product_id: item.product_id || '',
      product_name: item.product_name,
      quantity: item.quantity,
      priority: item.priority,
      client_name: item.client_name || '',
      notes: item.notes || '',
    });
    setSelectedProduct(null);
    setProductSearch('');
    setProductOptions([]);
    setOpen(true);
    if (item.product_id) {
      supabase
        .from('products')
        .select('id,name,barcode,stock_quantity')
        .eq('id', item.product_id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setSelectedProduct(data as ProductOption);
        });
    }
  };

  const handleProductSelect = (value: string) => {
    if (value === 'none') {
      setSelectedProduct(null);
      setForm(f => ({ ...f, product_id: '', product_name: '' }));
      return;
    }
    const product = productOptions.find(p => p.id === value)
      ?? (selectedProduct?.id === value ? selectedProduct : null);
    if (!product) return;
    setSelectedProduct(product);
    setForm(f => ({ ...f, product_id: product.id, product_name: product.name }));
  };

  const save = async () => {
    const name = form.product_name.trim();
    if (!name) { toast.error('Informe o produto em falta'); return; }
    if (!form.quantity || form.quantity < 1) { toast.error('A quantidade deve ser pelo menos 1'); return; }

    setSaving(true);
    const payload = {
      product_id: form.product_id || null,
      product_name: name,
      quantity: form.quantity,
      priority: form.priority,
      client_name: form.client_name.trim() || null,
      notes: form.notes.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const { error } = editing
      ? await supabase.from('stock_shortages').update(payload).eq('id', editing.id)
      : await supabase.from('stock_shortages').insert({
          ...payload,
          status: 'pendente',
          created_by: user?.id || null,
        });

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(editing ? 'Falta atualizada' : 'Falta registrada');
      setOpen(false);
      load();
    }
    setSaving(false);
  };

  const updateStatus = async (item: StockShortage, status: ShortageStatus) => {
    if (item.status === status) return;
    setStatusBusyId(item.id);
    const { error } = await supabase
      .from('stock_shortages')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', item.id);
    setStatusBusyId(null);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`Status alterado para ${STATUS_LABEL[status]}`);
      load();
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    const { error } = await supabase.from('stock_shortages').delete().eq('id', deleting.id);
    setDeletingBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Falta excluída');
      setDeleting(null);
      load();
    }
  };

  const statCards = [
    { label: 'Pendentes', value: stats.pendente, icon: Clock, tone: 'bg-warning/15 text-warning' },
    { label: 'Em pedido', value: stats.em_pedido, icon: ShoppingCart, tone: 'bg-info/15 text-info' },
    { label: 'Atendidas', value: stats.atendido, icon: CheckCircle2, tone: 'bg-success/15 text-success' },
    { label: 'Total', value: stats.total, icon: ClipboardList, tone: 'bg-primary/10 text-primary' },
  ];

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-primary" />
              Caderno de Faltas
            </h1>
            <p className="text-sm text-muted-foreground">
              Registre produtos em falta, acompanhe pedidos de reposição e avise o cliente quando chegar.
            </p>
          </div>
          <Button onClick={openNew} className="gap-2">
            <Plus className="w-4 h-4" />Nova Falta
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {statCards.map(card => (
            <Card key={card.label}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.tone}`}>
                  <card.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground truncate">{card.label}</p>
                  <p className="text-xl font-bold leading-tight">{card.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por produto ou cliente..."
              className="pl-9"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={v => setStatusFilter(v as 'all' | ShortageStatus)}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              {STATUS_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={v => setPriorityFilter(v as 'all' | Priority)}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Prioridade" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as prioridades</SelectItem>
              {PRIORITY_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Produto</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Qtd.</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Prioridade</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Status</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Data</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingList && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando faltas...
                      </td>
                    </tr>
                  )}
                  {!loadingList && filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <PackageSearch className="w-8 h-8 mx-auto text-muted-foreground/60 mb-2" />
                        <p className="text-sm font-medium">
                          {shortages.length === 0 ? 'Nenhuma falta registrada' : 'Nenhuma falta encontrada'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {shortages.length === 0
                            ? 'Registre a primeira falta para acompanhar a reposição.'
                            : 'Ajuste a busca ou os filtros para ver outros registros.'}
                        </p>
                        {shortages.length === 0 ? (
                          <Button size="sm" className="mt-3 gap-2" onClick={openNew}>
                            <Plus className="w-4 h-4" />Nova Falta
                          </Button>
                        ) : (
                          <Button size="sm" variant="outline" className="mt-3" onClick={clearFilters}>
                            Limpar filtros
                          </Button>
                        )}
                      </td>
                    </tr>
                  )}
                  {!loadingList && filtered.map(s => (
                    <tr key={s.id} className="border-t hover:bg-muted/50">
                      <td className="px-4 py-2">
                        <div className="font-medium">{s.product_name}</div>
                        {s.notes && (
                          <div className="text-xs text-muted-foreground line-clamp-1 max-w-[260px]">{s.notes}</div>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{s.quantity}</td>
                      <td className="px-4 py-2">
                        <Badge variant="outline" className={PRIORITY_BADGE[s.priority] || ''}>
                          {PRIORITY_LABEL[s.priority] || s.priority}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">{s.client_name || '—'}</td>
                      <td className="px-4 py-2">
                        <Badge variant="outline" className={STATUS_BADGE[s.status] || ''}>
                          {STATUS_LABEL[s.status] || s.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(s.created_at)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Ações da falta">
                              {statusBusyId === s.id
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <MoreHorizontal className="w-4 h-4" />}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => openEdit(s)}>
                              <Pencil className="w-3.5 h-3.5 mr-2" />Editar
                            </DropdownMenuItem>
                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger>
                                <RefreshCw className="w-3.5 h-3.5 mr-2" />Alterar status
                              </DropdownMenuSubTrigger>
                              <DropdownMenuSubContent>
                                {STATUS_OPTIONS.map(o => (
                                  <DropdownMenuItem
                                    key={o.value}
                                    disabled={s.status === o.value}
                                    onClick={() => updateStatus(s, o.value)}
                                  >
                                    <span className="w-3.5 mr-2 inline-flex justify-center">
                                      {s.status === o.value && <Check className="w-3.5 h-3.5" />}
                                    </span>
                                    {o.label}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => setDeleting(s)}
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-2" />Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Falta' : 'Nova Falta'}</DialogTitle>
            <DialogDescription>
              Vincule um produto cadastrado ou descreva a falta manualmente.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Produto cadastrado</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Buscar por nome ou código de barras..."
                  value={productSearch}
                  onChange={e => setProductSearch(e.target.value)}
                />
              </div>
              <Select value={form.product_id || 'none'} onValueChange={handleProductSelect}>
                <SelectTrigger><SelectValue placeholder="Selecione um produto (opcional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum — descrever manualmente</SelectItem>
                  {selectedProduct && !productOptions.some(p => p.id === selectedProduct.id) && (
                    <SelectItem value={selectedProduct.id}>{selectedProduct.name}</SelectItem>
                  )}
                  {productOptions.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}{p.barcode ? ` · ${p.barcode}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {loadingProducts && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />Buscando produtos...
                </p>
              )}
              {!loadingProducts && productSearch.trim() && productOptions.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Nenhum produto encontrado — descreva a falta no campo abaixo.
                </p>
              )}
              {selectedProduct && (
                <p className="text-xs text-muted-foreground">
                  Estoque atual: <strong className="text-foreground">{selectedProduct.stock_quantity}</strong>
                </p>
              )}
            </div>

            <div className="space-y-1">
              <Label>Descrição do produto *</Label>
              <Input
                value={form.product_name}
                onChange={e => setForm(f => ({ ...f, product_name: e.target.value }))}
                placeholder="Ex.: Dipirona 500mg — caixa com 20 comprimidos"
                disabled={!!form.product_id}
              />
              <p className="text-xs text-muted-foreground">
                {form.product_id
                  ? 'Produto vinculado ao cadastro. Selecione "Nenhum" para descrever manualmente.'
                  : 'Descreva o produto que o cliente procura.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Quantidade *</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.quantity}
                  onChange={e => setForm(f => ({ ...f, quantity: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-1">
                <Label>Prioridade</Label>
                <Select
                  value={form.priority}
                  onValueChange={v => setForm(f => ({ ...f, priority: v as Priority }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITY_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Cliente interessado</Label>
              <Input
                value={form.client_name}
                onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))}
                placeholder="Nome ou telefone do cliente (opcional)"
              />
            </div>

            <div className="space-y-1">
              <Label>Observações</Label>
              <Textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Detalhes, fornecedor sugerido, prazo de entrega..."
                rows={3}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>
              {saving
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Salvando...</>
                : editing ? 'Salvar alterações' : 'Registrar falta'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={v => { if (!v) setDeleting(null); }}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir falta?</AlertDialogTitle>
            <AlertDialogDescription>
              A falta de <strong className="text-foreground">{deleting?.product_name}</strong> será removida
              permanentemente. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingBusy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingBusy}
              onClick={e => { e.preventDefault(); confirmDelete(); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingBusy ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
