import { useEffect, useMemo, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import {
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  ClipboardList,
  Eye,
  Info,
  ListChecks,
  Loader2,
  Lock,
  Plus,
  Save,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type CountStatus = 'aberto' | 'fechado';

interface StockCount {
  id: string;
  name: string;
  status: CountStatus;
  notes?: string | null;
  started_at: string;
  closed_at?: string | null;
  created_by?: string | null;
  created_at: string;
}

interface StockCountItem {
  id: string;
  count_id: string;
  product_id: string;
  system_qty: number;
  counted_qty: number | null;
  divergence: number | null;
  unit_cost: number | null;
}

interface CountRow {
  id: string;
  product_id: string;
  name: string;
  barcode?: string | null;
  system_qty: number;
  counted: string;
  saved: number | null;
  unit_cost: number;
}

interface RawCountItem {
  id: string;
  product_id: string;
  system_qty: number;
  counted_qty: number | null;
  unit_cost: number | null;
  product?: { id: string; name: string; barcode?: string | null } | null;
}

interface Adjustment {
  product_id: string;
  counted: number;
  system_qty: number;
}

const EMPTY_FORM = { name: '', notes: '' };

const brl = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const fmtDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const currentCount = (row: CountRow): number | null => {
  const raw = row.counted.trim();
  if (raw === '') return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.round(parsed));
};

const divergenceOf = (row: CountRow): number | null => {
  const counted = currentCount(row);
  return counted === null ? null : counted - row.system_qty;
};

export default function BalancoPage() {
  const { profile } = useAuth();

  const [counts, setCounts] = useState<StockCount[]>([]);
  const [items, setItems] = useState<StockCountItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [creating, setCreating] = useState(false);

  const [activeCount, setActiveCount] = useState<StockCount | null>(null);
  const [countOpen, setCountOpen] = useState(false);
  const [countRows, setCountRows] = useState<CountRow[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [countSearch, setCountSearch] = useState('');
  const [savingCounts, setSavingCounts] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyConfirm, setApplyConfirm] = useState(false);

  const [closeTarget, setCloseTarget] = useState<StockCount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StockCount | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [countsResult, itemsResult] = await Promise.all([
        supabase.from('stock_counts').select('*').order('created_at', { ascending: false }),
        supabase
          .from('stock_count_items')
          .select('id, count_id, product_id, system_qty, counted_qty, divergence, unit_cost'),
      ]);
      if (countsResult.error) throw countsResult.error;
      if (itemsResult.error) throw itemsResult.error;
      setCounts((countsResult.data || []) as StockCount[]);
      setItems((itemsResult.data || []) as StockCountItem[]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao carregar balanços');
      setCounts([]);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setCreateOpen(true);
  };

  const openCount = async (count: StockCount) => {
    setActiveCount(count);
    setCountOpen(true);
    setCountSearch('');
    setCountRows([]);
    setLoadingItems(true);
    try {
      const { data, error } = await supabase
        .from('stock_count_items')
        .select('*, product:products(id, name, barcode)')
        .eq('count_id', count.id)
        .order('created_at', { ascending: true });
      if (error) throw error;
      const rows = ((data || []) as RawCountItem[]).map(item => ({
        id: item.id,
        product_id: item.product_id,
        name: item.product?.name || 'Produto removido',
        barcode: item.product?.barcode || null,
        system_qty: Number(item.system_qty) || 0,
        counted:
          item.counted_qty === null || item.counted_qty === undefined
            ? ''
            : String(item.counted_qty),
        saved:
          item.counted_qty === null || item.counted_qty === undefined
            ? null
            : Number(item.counted_qty),
        unit_cost: Number(item.unit_cost) || 0,
      }));
      setCountRows(rows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao carregar itens da contagem');
    } finally {
      setLoadingItems(false);
    }
  };

  const createCount = async () => {
    if (!form.name.trim()) {
      toast.error('Informe um nome para o balanço');
      return;
    }
    setCreating(true);
    let createdId: string | null = null;
    try {
      const { data: products, error: productsError } = await supabase
        .from('products')
        .select('id, stock_quantity, cost_price')
        .eq('is_active', true)
        .order('name');
      if (productsError) throw productsError;
      if (!products || products.length === 0) {
        toast.error('Nenhum produto ativo encontrado para contar');
        return;
      }

      const { data: created, error: createError } = await supabase
        .from('stock_counts')
        .insert({
          name: form.name.trim(),
          notes: form.notes.trim() || null,
          status: 'aberto',
          started_at: new Date().toISOString(),
          created_by: profile?.id || null,
        })
        .select()
        .single();
      if (createError) throw createError;
      createdId = created.id;

      const rows = products.map(product => ({
        count_id: created.id,
        product_id: product.id,
        system_qty: Number(product.stock_quantity) || 0,
        counted_qty: null,
        divergence: null,
        unit_cost: Number(product.cost_price) || 0,
      }));

      for (let index = 0; index < rows.length; index += 500) {
        const { error: itemsError } = await supabase
          .from('stock_count_items')
          .insert(rows.slice(index, index + 500));
        if (itemsError) throw itemsError;
      }

      toast.success(`Balanço criado com ${rows.length} produtos`);
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      await load();
      openCount(created as StockCount);
    } catch (error) {
      if (createdId) {
        await supabase.from('stock_counts').delete().eq('id', createdId);
      }
      toast.error(error instanceof Error ? error.message : 'Erro ao criar balanço');
    } finally {
      setCreating(false);
    }
  };

  const updateRow = (id: string, value: string) => {
    setCountRows(prev => prev.map(row => (row.id === id ? { ...row, counted: value } : row)));
  };

  const persistChanges = async () => {
    if (!activeCount) return;
    const changed = countRows.filter(row => currentCount(row) !== row.saved);
    if (changed.length === 0) return;
    const payload = changed.map(row => {
      const counted = currentCount(row);
      return {
        id: row.id,
        count_id: activeCount.id,
        product_id: row.product_id,
        system_qty: row.system_qty,
        counted_qty: counted,
        divergence: counted === null ? null : counted - row.system_qty,
        unit_cost: row.unit_cost,
      };
    });
    const { error } = await supabase
      .from('stock_count_items')
      .upsert(payload, { onConflict: 'id' });
    if (error) throw error;
    setCountRows(prev => prev.map(row => ({ ...row, saved: currentCount(row) })));
  };

  const saveCounts = async () => {
    if (!activeCount) return;
    const changedCount = countRows.filter(row => currentCount(row) !== row.saved).length;
    if (changedCount === 0) {
      toast.info('Nenhuma alteração para salvar');
      return;
    }
    setSavingCounts(true);
    try {
      await persistChanges();
      toast.success(`${changedCount} contagem(ns) salva(s)`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao salvar contagens');
    } finally {
      setSavingCounts(false);
    }
  };

  const applyAdjustments = async (countId: string, adjustments: Adjustment[]) => {
    for (let index = 0; index < adjustments.length; index += 20) {
      const chunk = adjustments.slice(index, index + 20);
      await Promise.all(
        chunk.map(async adjustment => {
          const divergence = adjustment.counted - adjustment.system_qty;
          const { error: productError } = await supabase
            .from('products')
            .update({ stock_quantity: adjustment.counted })
            .eq('id', adjustment.product_id);
          if (productError) throw productError;
          const { error: movementError } = await supabase.from('stock_movements').insert({
            product_id: adjustment.product_id,
            branch_id: profile?.branch_id || null,
            movement_type: 'ajuste',
            quantity: divergence,
            reason: 'Balanço loja aberta',
            reference_id: countId,
            reference_type: 'stock_count',
            created_by: profile?.id || null,
          });
          if (movementError) throw movementError;
        }),
      );
    }
  };

  const applyAndClose = async () => {
    if (!activeCount) return;
    setApplying(true);
    try {
      await persistChanges();
      const adjustments: Adjustment[] = [];
      for (const row of countRows) {
        const counted = currentCount(row);
        if (counted === null) continue;
        if (counted - row.system_qty === 0) continue;
        adjustments.push({
          product_id: row.product_id,
          counted,
          system_qty: row.system_qty,
        });
      }

      await applyAdjustments(activeCount.id, adjustments);

      const { error } = await supabase
        .from('stock_counts')
        .update({ status: 'fechado', closed_at: new Date().toISOString() })
        .eq('id', activeCount.id);
      if (error) throw error;

      toast.success(
        adjustments.length > 0
          ? `Balanço fechado — ${adjustments.length} ajuste(s) aplicado(s)`
          : 'Balanço fechado sem divergências',
      );
      setApplyConfirm(false);
      setCountOpen(false);
      setActiveCount(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao aplicar ajustes');
    } finally {
      setApplying(false);
    }
  };

  const closeFromList = async () => {
    if (!closeTarget) return;
    setBusyId(closeTarget.id);
    try {
      const { data, error } = await supabase
        .from('stock_count_items')
        .select('product_id, system_qty, counted_qty, divergence')
        .eq('count_id', closeTarget.id);
      if (error) throw error;

      const adjustments: Adjustment[] = (
        (data || []) as Array<{
          product_id: string;
          system_qty: number;
          counted_qty: number | null;
          divergence: number | null;
        }>
      )
        .filter(
          item =>
            item.counted_qty !== null &&
            item.counted_qty !== undefined &&
            (Number(item.divergence) || 0) !== 0,
        )
        .map(item => ({
          product_id: item.product_id,
          counted: Number(item.counted_qty),
          system_qty: Number(item.system_qty) || 0,
        }));

      await applyAdjustments(closeTarget.id, adjustments);

      const { error: closeError } = await supabase
        .from('stock_counts')
        .update({ status: 'fechado', closed_at: new Date().toISOString() })
        .eq('id', closeTarget.id);
      if (closeError) throw closeError;

      toast.success(
        adjustments.length > 0
          ? `Balanço fechado — ${adjustments.length} ajuste(s) aplicado(s)`
          : 'Balanço fechado sem divergências',
      );
      setCloseTarget(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao fechar balanço');
    } finally {
      setBusyId(null);
    }
  };

  const deleteCount = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      const { error } = await supabase.from('stock_counts').delete().eq('id', deleteTarget.id);
      if (error) throw error;
      toast.success('Balanço excluído');
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao excluir balanço');
    } finally {
      setBusyId(null);
    }
  };

  const stats = useMemo(() => {
    let open = 0;
    let closed = 0;
    for (const count of counts) {
      if (count.status === 'aberto') open += 1;
      else closed += 1;
    }
    let counted = 0;
    let impact = 0;
    for (const item of items) {
      if (item.counted_qty === null || item.counted_qty === undefined) continue;
      counted += 1;
      impact += (Number(item.divergence) || 0) * (Number(item.unit_cost) || 0);
    }
    return { open, closed, counted, impact };
  }, [counts, items]);

  const sessionStats = useMemo(() => {
    const map = new Map<
      string,
      { total: number; counted: number; divergences: number; impact: number }
    >();
    for (const item of items) {
      const entry = map.get(item.count_id) ?? {
        total: 0,
        counted: 0,
        divergences: 0,
        impact: 0,
      };
      entry.total += 1;
      if (item.counted_qty !== null && item.counted_qty !== undefined) {
        entry.counted += 1;
        const divergence = Number(item.divergence) || 0;
        if (divergence !== 0) {
          entry.divergences += 1;
          entry.impact += divergence * (Number(item.unit_cost) || 0);
        }
      }
      map.set(item.count_id, entry);
    }
    return map;
  }, [items]);

  const countSummary = useMemo(() => {
    let counted = 0;
    let divergences = 0;
    let impact = 0;
    for (const row of countRows) {
      const value = currentCount(row);
      if (value === null) continue;
      counted += 1;
      const divergence = value - row.system_qty;
      if (divergence !== 0) {
        divergences += 1;
        impact += divergence * row.unit_cost;
      }
    }
    return { counted, divergences, impact };
  }, [countRows]);

  const filteredRows = useMemo(() => {
    const query = countSearch.trim().toLowerCase();
    if (!query) return countRows;
    return countRows.filter(
      row =>
        row.name.toLowerCase().includes(query) ||
        (row.barcode || '').toLowerCase().includes(query),
    );
  }, [countRows, countSearch]);

  const readOnly = activeCount?.status === 'fechado';

  const statCards: {
    label: string;
    value: string;
    icon: LucideIcon;
    tone: string;
    valueClass: string;
  }[] = [
    {
      label: 'Sessões abertas',
      value: String(stats.open),
      icon: Unlock,
      tone: 'bg-info/15 text-info',
      valueClass: 'text-xl',
    },
    {
      label: 'Sessões fechadas',
      value: String(stats.closed),
      icon: Lock,
      tone: 'bg-success/15 text-success',
      valueClass: 'text-xl',
    },
    {
      label: 'Itens contados',
      value: String(stats.counted),
      icon: ListChecks,
      tone: 'bg-primary/10 text-primary',
      valueClass: 'text-xl',
    },
    {
      label: 'Divergência financeira',
      value: brl(stats.impact),
      icon: CircleDollarSign,
      tone:
        stats.impact < 0
          ? 'bg-destructive/15 text-destructive'
          : stats.impact > 0
            ? 'bg-warning/15 text-warning'
            : 'bg-muted text-muted-foreground',
      valueClass: 'text-lg',
    },
  ];

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-primary" />
              Balanço Loja Aberta
            </h1>
            <p className="text-sm text-muted-foreground">
              Conte o estoque sem fechar a loja — as vendas do período são compensadas pelo saldo
              teórico capturado no início da sessão.
            </p>
          </div>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="w-4 h-4" />
            Novo Balanço
          </Button>
        </div>

        <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground flex gap-2">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p className="text-pretty">
            <strong className="text-foreground">Como funciona:</strong> ao iniciar um balanço, o
            sistema registra o saldo teórico de cada produto ativo. As vendas realizadas durante a
            contagem são compensadas por esse saldo, então a loja pode continuar aberta. Ao fechar,
            apenas as diferenças reais viram ajuste de estoque.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {statCards.map(card => (
            <Card key={card.label}>
              <CardContent className="p-4 flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.tone}`}
                >
                  <card.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground truncate">{card.label}</p>
                  <p className={`font-bold leading-tight truncate ${card.valueClass}`}>
                    {card.value}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Balanço</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Status</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Início</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Itens</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Divergências</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Impacto</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                        Carregando balanços...
                      </td>
                    </tr>
                  )}
                  {!loading && counts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                          <ClipboardCheck className="w-8 h-8 opacity-50" />
                          <p className="text-sm">Nenhum balanço criado ainda.</p>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={openCreate}
                            className="gap-2"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Criar primeiro balanço
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )}
                  {!loading &&
                    counts.map(count => {
                      const session = sessionStats.get(count.id) ?? {
                        total: 0,
                        counted: 0,
                        divergences: 0,
                        impact: 0,
                      };
                      const isOpen = count.status === 'aberto';
                      return (
                        <tr key={count.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2">
                            <p className="font-medium">{count.name}</p>
                            {count.notes && (
                              <p className="text-xs text-muted-foreground line-clamp-1 max-w-[260px]">
                                {count.notes}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-2">
                            <Badge
                              variant="outline"
                              className={
                                isOpen
                                  ? 'bg-info/15 text-info border-info/30'
                                  : 'bg-success/15 text-success border-success/30'
                              }
                            >
                              {isOpen ? 'Aberto' : 'Fechado'}
                            </Badge>
                          </td>
                          <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                            {fmtDate(count.started_at)}
                          </td>
                          <td className="px-4 py-2 text-right whitespace-nowrap">
                            <span className="font-medium">{session.counted}</span>
                            <span className="text-muted-foreground">/{session.total}</span>
                          </td>
                          <td className="px-4 py-2 text-right whitespace-nowrap">
                            {session.divergences > 0 ? (
                              <span className="text-warning font-medium">
                                {session.divergences}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">0</span>
                            )}
                          </td>
                          <td
                            className={`px-4 py-2 text-right whitespace-nowrap tabular-nums ${
                              session.impact < 0
                                ? 'text-destructive'
                                : session.impact > 0
                                  ? 'text-success'
                                  : 'text-muted-foreground'
                            }`}
                          >
                            {brl(session.impact)}
                          </td>
                          <td className="px-4 py-2">
                            <div className="flex items-center justify-end gap-1 flex-wrap">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs gap-1"
                                onClick={() => openCount(count)}
                              >
                                {isOpen ? (
                                  <ClipboardList className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                                {isOpen ? 'Contar' : 'Detalhes'}
                              </Button>
                              {isOpen && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs gap-1"
                                  onClick={() => setCloseTarget(count)}
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                  Fechar
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive hover:text-destructive"
                                onClick={() => setDeleteTarget(count)}
                                aria-label={`Excluir ${count.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo Balanço</DialogTitle>
            <DialogDescription>
              O saldo atual de todos os produtos ativos será registrado como referência inicial da
              contagem.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Nome do balanço *</Label>
              <Input
                value={form.name}
                onChange={event => setForm(current => ({ ...current, name: event.target.value }))}
                placeholder="Ex.: Balanço geral — dezembro"
              />
            </div>
            <div className="space-y-1">
              <Label>Observações</Label>
              <Textarea
                value={form.notes}
                onChange={event =>
                  setForm(current => ({ ...current, notes: event.target.value }))
                }
                placeholder="Responsável, turno, observações..."
                rows={3}
              />
            </div>
            <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground flex gap-2">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                Você pode continuar vendendo normalmente. O saldo teórico capturado agora será
                usado para compensar as vendas do período.
              </span>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={createCount} disabled={creating} className="gap-2">
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {creating ? 'Criando...' : 'Criar balanço'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={countOpen} onOpenChange={setCountOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-5xl max-h-[92dvh] flex flex-col overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 flex-wrap pr-6">
              <ClipboardList className="w-4 h-4 text-primary" />
              <span className="truncate">{activeCount?.name || 'Contagem'}</span>
              {activeCount && (
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                    activeCount.status === 'aberto'
                      ? 'bg-info/15 text-info border-info/30'
                      : 'bg-success/15 text-success border-success/30'
                  }`}
                >
                  {activeCount.status === 'aberto' ? 'Aberto' : 'Fechado'}
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              {activeCount
                ? `Iniciado em ${fmtDate(activeCount.started_at)} · ${countRows.length} produtos. `
                : ''}
              A divergência é calculada sobre o saldo teórico capturado no início da sessão.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produto ou código de barras..."
                className="pl-9"
                value={countSearch}
                onChange={event => setCountSearch(event.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>
                <b className="text-foreground">{countSummary.counted}</b> de {countRows.length}{' '}
                contados
              </span>
              <span>
                Divergências: <b className="text-foreground">{countSummary.divergences}</b>
              </span>
              <span>
                Impacto:{' '}
                <b
                  className={
                    countSummary.impact < 0
                      ? 'text-destructive'
                      : countSummary.impact > 0
                        ? 'text-success'
                        : 'text-foreground'
                  }
                >
                  {brl(countSummary.impact)}
                </b>
              </span>
            </div>
          </div>

          <div className="rounded-md border overflow-auto max-h-[38dvh] sm:max-h-[45dvh]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="bg-muted text-muted-foreground text-xs">
                  <th className="px-3 py-2 text-left whitespace-nowrap">Produto</th>
                  <th className="px-3 py-2 text-right whitespace-nowrap">Estoque sistema</th>
                  <th className="px-3 py-2 text-right whitespace-nowrap">Contado</th>
                  <th className="px-3 py-2 text-right whitespace-nowrap">Divergência</th>
                  <th className="px-3 py-2 text-right whitespace-nowrap">Impacto</th>
                </tr>
              </thead>
              <tbody>
                {loadingItems && (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                      Carregando itens...
                    </td>
                  </tr>
                )}
                {!loadingItems && countRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                      Nenhum item nesta sessão.
                    </td>
                  </tr>
                )}
                {!loadingItems && countRows.length > 0 && filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                      Nenhum produto encontrado para "{countSearch}".
                    </td>
                  </tr>
                )}
                {!loadingItems &&
                  filteredRows.map(row => {
                    const divergence = divergenceOf(row);
                    const tone =
                      divergence === null || divergence === 0
                        ? 'text-muted-foreground'
                        : divergence > 0
                          ? 'text-success'
                          : 'text-destructive';
                    return (
                      <tr key={row.id} className="border-t hover:bg-muted/50">
                        <td className="px-3 py-2">
                          <p className="font-medium leading-tight">{row.name}</p>
                          {row.barcode && (
                            <p className="text-[11px] text-muted-foreground">{row.barcode}</p>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.system_qty}</td>
                        <td className="px-3 py-2">
                          <Input
                            type="number"
                            min={0}
                            step={1}
                            inputMode="numeric"
                            className="h-8 w-24 ml-auto text-right"
                            value={row.counted}
                            disabled={readOnly}
                            onChange={event => updateRow(row.id, event.target.value)}
                            placeholder="—"
                            aria-label={`Quantidade contada de ${row.name}`}
                          />
                        </td>
                        <td className={`px-3 py-2 text-right font-medium tabular-nums ${tone}`}>
                          {divergence === null
                            ? '—'
                            : divergence > 0
                              ? `+${divergence}`
                              : divergence}
                        </td>
                        <td className={`px-3 py-2 text-right tabular-nums ${tone}`}>
                          {divergence === null ? '—' : brl(divergence * row.unit_cost)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <DialogFooter className="gap-2 flex-wrap">
            <Button variant="outline" onClick={() => setCountOpen(false)}>
              Fechar
            </Button>
            {!readOnly && (
              <>
                <Button
                  variant="outline"
                  onClick={saveCounts}
                  disabled={savingCounts || applying}
                  className="gap-2"
                >
                  {savingCounts ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {savingCounts ? 'Salvando...' : 'Salvar contagens'}
                </Button>
                <Button
                  onClick={() => setApplyConfirm(true)}
                  disabled={savingCounts || applying}
                  className="gap-2"
                >
                  {applying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  {applying ? 'Aplicando...' : 'Aplicar Ajustes e Fechar'}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={applyConfirm} onOpenChange={setApplyConfirm}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Aplicar ajustes e fechar?</AlertDialogTitle>
            <AlertDialogDescription>
              {countSummary.divergences > 0
                ? `${countSummary.divergences} produto(s) com divergência terão o estoque ajustado e uma movimentação de ajuste será registrada. `
                : 'Nenhuma divergência foi informada; a sessão será apenas marcada como fechada. '}
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={applying}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={event => {
                event.preventDefault();
                applyAndClose();
              }}
              disabled={applying}
            >
              {applying ? 'Aplicando...' : 'Aplicar e fechar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!closeTarget}
        onOpenChange={open => {
          if (!open && !busyId) setCloseTarget(null);
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Fechar "{closeTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              As contagens já salvas serão aplicadas: produtos com divergência terão o estoque
              ajustado e uma movimentação de ajuste será registrada. A sessão será marcada como
              fechada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!busyId}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={event => {
                event.preventDefault();
                closeFromList();
              }}
              disabled={!!busyId}
            >
              {busyId ? 'Fechando...' : 'Aplicar e fechar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={open => {
          if (!open && !busyId) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              A sessão e todos os itens contados serão removidos. O estoque dos produtos não será
              alterado. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!busyId}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={event => {
                event.preventDefault();
                deleteCount();
              }}
              disabled={!!busyId}
            >
              {busyId ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
