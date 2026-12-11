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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarDays,
  CircleDollarSign,
  Eye,
  Info,
  Loader2,
  Lock,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Unlock,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface CashRegisterRow {
  id: string;
  operator_id: string | null;
  branch_id: string | null;
  opened_at: string;
  closed_at: string | null;
  opening_amount: number;
  expected_cash: number | null;
  expected_card_credit: number | null;
  expected_card_debit: number | null;
  expected_pix: number | null;
  expected_convenio: number | null;
  expected_cashback: number | null;
  informed_cash: number | null;
  informed_card_credit: number | null;
  informed_card_debit: number | null;
  informed_pix: number | null;
  informed_convenio: number | null;
  informed_cashback: number | null;
  difference: number | null;
  notes: string | null;
  status: string;
  conference_status: string | null;
  conference_notes: string | null;
  created_at: string;
}

interface CashMovementRow {
  id: string;
  cash_register_id: string;
  movement_type: string;
  amount: number;
  reason: string | null;
  created_by: string | null;
  created_at: string;
}

interface SaleRow {
  id: string;
  sale_number: string;
  seller_id: string | null;
  payment_method: string;
  total: number;
  status: string;
  created_at: string;
}

interface MethodSummary {
  key: string;
  label: string;
  expected: number;
  informed: number | null;
  difference: number | null;
}

interface SessionReport {
  methods: MethodSummary[];
  sales: SaleRow[];
  movements: CashMovementRow[];
  cashSales: number;
  suprimentos: number;
  sangrias: number;
  expectedCash: number;
  totalSales: number;
  totalExpected: number;
  totalInformed: number | null;
  totalDifference: number | null;
  isClosed: boolean;
}

const PAYMENT_METHODS = [
  { key: 'dinheiro', label: 'Dinheiro', expected: 'expected_cash', informed: 'informed_cash' },
  {
    key: 'cartao_credito',
    label: 'Cartão de Crédito',
    expected: 'expected_card_credit',
    informed: 'informed_card_credit',
  },
  {
    key: 'cartao_debito',
    label: 'Cartão de Débito',
    expected: 'expected_card_debit',
    informed: 'informed_card_debit',
  },
  { key: 'pix', label: 'PIX', expected: 'expected_pix', informed: 'informed_pix' },
  {
    key: 'convenio',
    label: 'Convênio',
    expected: 'expected_convenio',
    informed: 'informed_convenio',
  },
  {
    key: 'cashback',
    label: 'Cashback',
    expected: 'expected_cashback',
    informed: 'informed_cashback',
  },
] as const;

const PAYMENT_LABELS: Record<string, string> = {
  dinheiro: 'Dinheiro',
  cartao_credito: 'Cartão de Crédito',
  cartao_debito: 'Cartão de Débito',
  pix: 'PIX',
  convenio: 'Convênio',
  cashback: 'Cashback',
  crediario: 'Crediário',
  pontos: 'Pontos',
};

const brl = (value: number | null | undefined) =>
  (Number(value) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const num = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const fieldOf = (row: CashRegisterRow, key: string) =>
  num((row as unknown as Record<string, unknown>)[key]);

const fmtDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;

const todayInput = () => toDateInput(new Date());

const monthStartInput = () => {
  const now = new Date();
  return toDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
};

const diffClass = (value: number) =>
  value < 0 ? 'text-destructive' : value > 0 ? 'text-warning' : 'text-success';

const methodLabel = (key: string) => PAYMENT_LABELS[key] || key;

const fetchSales = (fromIso: string, toIso: string) =>
  supabase
    .from('sales')
    .select('id, sale_number, seller_id, payment_method, total, status, created_at')
    .gte('created_at', fromIso)
    .lte('created_at', toIso)
    .neq('status', 'cancelada')
    .order('created_at', { ascending: false });

function computeExpectedCash(
  register: CashRegisterRow,
  sessionSales: SaleRow[],
  sessionMovements: CashMovementRow[],
) {
  const cashSales = sessionSales
    .filter(sale => sale.payment_method === 'dinheiro')
    .reduce((acc, sale) => acc + num(sale.total), 0);
  const suprimentos = sessionMovements
    .filter(movement => movement.movement_type === 'suprimento')
    .reduce((acc, movement) => acc + num(movement.amount), 0);
  const sangrias = sessionMovements
    .filter(movement => movement.movement_type === 'sangria')
    .reduce((acc, movement) => acc + num(movement.amount), 0);
  return num(register.opening_amount) + suprimentos + cashSales - sangrias;
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm font-medium truncate">{value}</p>
    </div>
  );
}

function TotalTile({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border bg-muted/40 p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={`text-sm font-bold tabular-nums ${tone || ''}`}>{value}</p>
    </div>
  );
}

function ReportContent({
  register,
  operatorName,
  report,
  onNewMovement,
  canAddMovement,
}: {
  register: CashRegisterRow;
  operatorName: string;
  report: SessionReport;
  onNewMovement?: () => void;
  canAddMovement?: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <InfoTile label="Operador" value={operatorName} />
        <InfoTile label="Abertura" value={fmtDateTime(register.opened_at)} />
        <InfoTile
          label="Fechamento"
          value={register.closed_at ? fmtDateTime(register.closed_at) : 'Em aberto'}
        />
        <InfoTile label="Fundo inicial" value={brl(register.opening_amount)} />
      </div>

      {register.notes && (
        <div className="rounded-lg border bg-muted/40 p-3 space-y-1">
          <p className="text-xs font-semibold">Observações do fechamento</p>
          <p className="text-xs text-muted-foreground text-pretty">{register.notes}</p>
        </div>
      )}

      <div className="rounded-lg border bg-muted/40 p-3 space-y-1">
        <p className="text-xs font-semibold flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-primary" />
          Saldo esperado em dinheiro
        </p>
        <p className="text-xs text-muted-foreground">
          Fundo inicial + Suprimentos + Vendas em dinheiro − Sangrias
        </p>
        <p className="text-sm tabular-nums">
          {brl(register.opening_amount)} + {brl(report.suprimentos)} + {brl(report.cashSales)} −{' '}
          {brl(report.sangrias)} ={' '}
          <strong className="text-primary">{brl(report.expectedCash)}</strong>
        </p>
      </div>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold flex items-center gap-1.5">
          <CircleDollarSign className="w-4 h-4 text-primary" />
          Resumo por forma de pagamento
        </h3>
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted text-muted-foreground text-xs">
                <th className="px-3 py-2 text-left whitespace-nowrap">Forma</th>
                <th className="px-3 py-2 text-right whitespace-nowrap">Esperado</th>
                <th className="px-3 py-2 text-right whitespace-nowrap">Informado</th>
                <th className="px-3 py-2 text-right whitespace-nowrap">Diferença</th>
              </tr>
            </thead>
            <tbody>
              {report.methods.map(method => (
                <tr key={method.key} className="border-t">
                  <td className="px-3 py-2 whitespace-nowrap">{method.label}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{brl(method.expected)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {method.informed === null ? '—' : brl(method.informed)}
                  </td>
                  <td
                    className={`px-3 py-2 text-right tabular-nums font-medium ${
                      method.difference === null
                        ? 'text-muted-foreground'
                        : diffClass(method.difference)
                    }`}
                  >
                    {method.difference === null ? '—' : brl(method.difference)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t bg-muted/50 font-semibold">
                <td className="px-3 py-2">Total</td>
                <td className="px-3 py-2 text-right tabular-nums">{brl(report.totalExpected)}</td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {report.totalInformed === null ? '—' : brl(report.totalInformed)}
                </td>
                <td
                  className={`px-3 py-2 text-right tabular-nums ${
                    report.totalDifference === null
                      ? 'text-muted-foreground'
                      : diffClass(report.totalDifference)
                  }`}
                >
                  {report.totalDifference === null ? '—' : brl(report.totalDifference)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Crediário e pagamentos com pontos não entram na conferência de caixa.
        </p>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <ArrowUpCircle className="w-4 h-4 text-primary" />
            Sangrias e suprimentos
          </h3>
          {onNewMovement && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={onNewMovement}
              disabled={!canAddMovement}
            >
              <Plus className="w-3.5 h-3.5" />
              Nova movimentação
            </Button>
          )}
        </div>
        {report.movements.length === 0 ? (
          <p className="text-xs text-muted-foreground rounded-md border border-dashed p-3 text-center">
            Nenhuma movimentação registrada nesta sessão.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted text-muted-foreground text-xs">
                  <th className="px-3 py-2 text-left whitespace-nowrap">Tipo</th>
                  <th className="px-3 py-2 text-left whitespace-nowrap">Data</th>
                  <th className="px-3 py-2 text-left whitespace-nowrap">Motivo</th>
                  <th className="px-3 py-2 text-right whitespace-nowrap">Valor</th>
                </tr>
              </thead>
              <tbody>
                {report.movements.map(movement => {
                  const isSangria = movement.movement_type === 'sangria';
                  return (
                    <tr key={movement.id} className="border-t">
                      <td className="px-3 py-2">
                        <Badge
                          variant="outline"
                          className={
                            isSangria
                              ? 'bg-destructive/10 text-destructive border-destructive/30 gap-1'
                              : 'bg-success/15 text-success border-success/30 gap-1'
                          }
                        >
                          {isSangria ? (
                            <ArrowUpCircle className="w-3 h-3" />
                          ) : (
                            <ArrowDownCircle className="w-3 h-3" />
                          )}
                          {isSangria ? 'Sangria' : 'Suprimento'}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">
                        {fmtDateTime(movement.created_at)}
                      </td>
                      <td className="px-3 py-2 text-xs">{movement.reason || '—'}</td>
                      <td
                        className={`px-3 py-2 text-right tabular-nums font-medium whitespace-nowrap ${
                          isSangria ? 'text-destructive' : 'text-success'
                        }`}
                      >
                        {isSangria ? '−' : '+'} {brl(movement.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {onNewMovement && !canAddMovement && (
          <p className="text-[11px] text-muted-foreground">
            Sessão fechada: não é possível registrar novas movimentações.
          </p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold flex items-center gap-1.5">
          <Receipt className="w-4 h-4 text-primary" />
          Vendas da sessão ({report.sales.length})
        </h3>
        {report.sales.length === 0 ? (
          <p className="text-xs text-muted-foreground rounded-md border border-dashed p-3 text-center">
            Nenhuma venda registrada no período desta sessão.
          </p>
        ) : (
          <div className="overflow-x-auto overflow-y-auto max-h-64 rounded-md border print:max-h-none print:overflow-visible">
            <table className="w-full text-sm">
              <thead className="sticky top-0">
                <tr className="bg-muted text-muted-foreground text-xs">
                  <th className="px-3 py-2 text-left whitespace-nowrap">Nº</th>
                  <th className="px-3 py-2 text-left whitespace-nowrap">Horário</th>
                  <th className="px-3 py-2 text-left whitespace-nowrap">Pagamento</th>
                  <th className="px-3 py-2 text-right whitespace-nowrap">Total</th>
                </tr>
              </thead>
              <tbody>
                {report.sales.map(sale => (
                  <tr key={sale.id} className="border-t">
                    <td className="px-3 py-2 whitespace-nowrap font-medium">{sale.sale_number}</td>
                    <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">
                      {fmtDateTime(sale.created_at)}
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">
                      {methodLabel(sale.payment_method)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                      {brl(sale.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <TotalTile label="Total de vendas" value={brl(report.totalSales)} />
        <TotalTile label="Total esperado" value={brl(report.totalExpected)} />
        <TotalTile
          label="Total informado"
          value={report.totalInformed === null ? '—' : brl(report.totalInformed)}
        />
        <TotalTile
          label="Diferença"
          value={report.totalDifference === null ? '—' : brl(report.totalDifference)}
          tone={
            report.totalDifference === null ? 'text-muted-foreground' : diffClass(report.totalDifference)
          }
        />
      </section>
    </div>
  );
}

export default function RelatorioCaixaPage() {
  const { profile } = useAuth();

  const [startDate, setStartDate] = useState(monthStartInput);
  const [endDate, setEndDate] = useState(todayInput);
  const [statusFilter, setStatusFilter] = useState<'todos' | 'open' | 'closed'>('todos');

  const [registers, setRegisters] = useState<CashRegisterRow[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [movements, setMovements] = useState<CashMovementRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const [detailId, setDetailId] = useState<string | null>(null);

  const [movOpen, setMovOpen] = useState(false);
  const [movType, setMovType] = useState<'sangria' | 'suprimento'>('sangria');
  const [movAmount, setMovAmount] = useState('');
  const [movReason, setMovReason] = useState('');
  const [movSaving, setMovSaving] = useState(false);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      if (!startDate || !endDate) {
        toast.error('Informe a data inicial e a data final.');
        setRegisters([]);
        setSales([]);
        setMovements([]);
        return;
      }

      const startIso = new Date(`${startDate}T00:00:00`).toISOString();
      const endIso = new Date(`${endDate}T23:59:59.999`).toISOString();

      if (startIso > endIso) {
        toast.error('A data inicial não pode ser maior que a data final.');
        setRegisters([]);
        setSales([]);
        setMovements([]);
        return;
      }

      const baseQuery = supabase
        .from('cash_registers')
        .select('*')
        .gte('opened_at', startIso)
        .lte('opened_at', endIso);
      const filteredQuery =
        statusFilter === 'todos' ? baseQuery : baseQuery.eq('status', statusFilter);

      const [regRes, profRes] = await Promise.all([
        filteredQuery.order('opened_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name'),
      ]);

      if (regRes.error) {
        toast.error(regRes.error.message);
        setRegisters([]);
        setSales([]);
        setMovements([]);
        return;
      }

      const rows = (regRes.data || []) as unknown as CashRegisterRow[];
      setRegisters(rows);

      const nameMap: Record<string, string> = {};
      ((profRes.data || []) as { id: string; full_name: string | null }[]).forEach(person => {
        nameMap[person.id] = person.full_name || '—';
      });
      setNames(nameMap);

      if (rows.length === 0) {
        const salesRes = await fetchSales(startIso, endIso);
        if (salesRes.error) toast.error(salesRes.error.message);
        setSales((salesRes.data || []) as unknown as SaleRow[]);
        setMovements([]);
        return;
      }

      const nowIso = new Date().toISOString();
      const windowEnd = rows.reduce((max, row) => {
        const end = row.closed_at || nowIso;
        return end > max ? end : max;
      }, rows[0].closed_at || nowIso);
      const fetchEnd = windowEnd > endIso ? windowEnd : endIso;

      const [salesRes, movRes] = await Promise.all([
        fetchSales(startIso, fetchEnd),
        supabase
          .from('cash_movements')
          .select('*')
          .in(
            'cash_register_id',
            rows.map(row => row.id),
          )
          .order('created_at', { ascending: false }),
      ]);

      if (salesRes.error) toast.error(salesRes.error.message);
      if (movRes.error) toast.error(movRes.error.message);

      setSales((salesRes.data || []) as unknown as SaleRow[]);
      setMovements((movRes.data || []) as unknown as CashMovementRow[]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao carregar o relatório.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, statusFilter]);

  const salesByRegister = useMemo(() => {
    const map: Record<string, SaleRow[]> = {};
    const now = Date.now();
    registers.forEach(register => {
      const start = new Date(register.opened_at).getTime();
      const end = register.closed_at ? new Date(register.closed_at).getTime() : now;
      map[register.id] = sales.filter(sale => {
        const time = new Date(sale.created_at).getTime();
        return time >= start && time <= end;
      });
    });
    return map;
  }, [registers, sales]);

  const movementsByRegister = useMemo(() => {
    const map: Record<string, CashMovementRow[]> = {};
    movements.forEach(movement => {
      if (!map[movement.cash_register_id]) map[movement.cash_register_id] = [];
      map[movement.cash_register_id].push(movement);
    });
    return map;
  }, [movements]);

  const openCount = registers.filter(register => register.status === 'open').length;
  const closedCount = registers.filter(register => register.status === 'closed').length;

  const periodSalesTotal = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const start = new Date(`${startDate}T00:00:00`).getTime();
    const end = new Date(`${endDate}T23:59:59.999`).getTime();
    return sales
      .filter(sale => {
        const time = new Date(sale.created_at).getTime();
        return time >= start && time <= end;
      })
      .reduce((acc, sale) => acc + num(sale.total), 0);
  }, [sales, startDate, endDate]);

  const accumulatedDifference = registers.reduce(
    (acc, register) => acc + (register.status === 'closed' ? num(register.difference) : 0),
    0,
  );

  const detail = useMemo(
    () => registers.find(register => register.id === detailId) || null,
    [registers, detailId],
  );

  const report = useMemo<SessionReport | null>(() => {
    if (!detail) return null;
    const sessionSales = salesByRegister[detail.id] || [];
    const sessionMovements = movementsByRegister[detail.id] || [];
    const isClosed = detail.status === 'closed';

    const methods: MethodSummary[] = PAYMENT_METHODS.map(method => {
      const expected = isClosed
        ? fieldOf(detail, method.expected)
        : sessionSales
            .filter(sale => sale.payment_method === method.key)
            .reduce((acc, sale) => acc + num(sale.total), 0);
      const rawInformed = (detail as unknown as Record<string, unknown>)[method.informed];
      const informed =
        rawInformed === null || rawInformed === undefined ? null : num(rawInformed);
      return {
        key: method.key,
        label: method.label,
        expected,
        informed,
        difference: informed === null ? null : informed - expected,
      };
    });

    const cashSales = sessionSales
      .filter(sale => sale.payment_method === 'dinheiro')
      .reduce((acc, sale) => acc + num(sale.total), 0);
    const suprimentos = sessionMovements
      .filter(movement => movement.movement_type === 'suprimento')
      .reduce((acc, movement) => acc + num(movement.amount), 0);
    const sangrias = sessionMovements
      .filter(movement => movement.movement_type === 'sangria')
      .reduce((acc, movement) => acc + num(movement.amount), 0);

    const totalExpected = methods.reduce((acc, method) => acc + method.expected, 0);
    const hasInformed = methods.some(method => method.informed !== null);
    const totalInformed = hasInformed
      ? methods.reduce((acc, method) => acc + (method.informed ?? 0), 0)
      : null;

    return {
      methods,
      sales: sessionSales,
      movements: sessionMovements,
      cashSales,
      suprimentos,
      sangrias,
      expectedCash: computeExpectedCash(detail, sessionSales, sessionMovements),
      totalSales: sessionSales.reduce((acc, sale) => acc + num(sale.total), 0),
      totalExpected,
      totalInformed,
      totalDifference: totalInformed === null ? null : totalInformed - totalExpected,
      isClosed,
    };
  }, [detail, salesByRegister, movementsByRegister]);

  const statusBadge = (status: string) =>
    status === 'open' ? (
      <Badge variant="outline" className="bg-info/15 text-info border-info/30 gap-1">
        <Unlock className="w-3 h-3" />
        Aberto
      </Badge>
    ) : (
      <Badge variant="outline" className="bg-success/15 text-success border-success/30 gap-1">
        <Lock className="w-3 h-3" />
        Fechado
      </Badge>
    );

  const conferenceBadge = (status: string | null) => {
    if (status === 'aprovado') {
      return (
        <Badge variant="outline" className="bg-success/15 text-success border-success/30">
          Conferência aprovada
        </Badge>
      );
    }
    if (status === 'divergencia') {
      return <Badge variant="destructive">Divergência na conferência</Badge>;
    }
    return <Badge variant="secondary">Conferência pendente</Badge>;
  };

  const openMovement = (type: 'sangria' | 'suprimento') => {
    setMovType(type);
    setMovAmount('');
    setMovReason('');
    setMovOpen(true);
  };

  const saveMovement = async () => {
    if (!detail) return;
    const amount = Number(movAmount.replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Informe um valor válido para a movimentação.');
      return;
    }
    if (!movReason.trim()) {
      toast.error('Informe o motivo da movimentação.');
      return;
    }

    setMovSaving(true);
    try {
      const { error } = await supabase.from('cash_movements').insert({
        cash_register_id: detail.id,
        movement_type: movType,
        amount,
        reason: movReason.trim(),
        created_by: profile?.id || null,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(movType === 'sangria' ? 'Sangria registrada.' : 'Suprimento registrado.');
      setMovOpen(false);
      await load(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao registrar movimentação.');
    } finally {
      setMovSaving(false);
    }
  };

  const statCards: {
    label: string;
    value: string;
    icon: LucideIcon;
    tone: string;
    valueTone?: string;
  }[] = [
    {
      label: 'Caixas abertos',
      value: String(openCount),
      icon: Unlock,
      tone: 'bg-info/15 text-info',
    },
    {
      label: 'Caixas fechados',
      value: String(closedCount),
      icon: Lock,
      tone: 'bg-success/15 text-success',
    },
    {
      label: 'Vendas no período',
      value: brl(periodSalesTotal),
      icon: Receipt,
      tone: 'bg-primary/10 text-primary',
    },
    {
      label: 'Diferença acumulada',
      value: brl(accumulatedDifference),
      icon: CircleDollarSign,
      tone:
        accumulatedDifference < 0
          ? 'bg-destructive/15 text-destructive'
          : accumulatedDifference > 0
            ? 'bg-warning/15 text-warning'
            : 'bg-muted text-muted-foreground',
      valueTone:
        accumulatedDifference < 0
          ? 'text-destructive'
          : accumulatedDifference > 0
            ? 'text-warning'
            : undefined,
    },
  ];

  return (
    <MainLayout>
      <style>{`
        @media print {
          @page { margin: 12mm; }
          body * { visibility: hidden !important; }
          #cash-report-print, #cash-report-print * { visibility: visible !important; }
          #cash-report-print { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Wallet className="w-5 h-5 text-primary" />
              Relatório de Caixa
            </h1>
            <p className="text-sm text-muted-foreground text-pretty">
              Sessões de caixa, conferência por forma de pagamento e movimentações de sangria e
              suprimento.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => void load()}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div className="space-y-1">
                <Label htmlFor="cash-start-date">Data inicial</Label>
                <Input
                  id="cash-start-date"
                  type="date"
                  value={startDate}
                  onChange={event => setStartDate(event.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cash-end-date">Data final</Label>
                <Input
                  id="cash-end-date"
                  type="date"
                  value={endDate}
                  onChange={event => setEndDate(event.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select
                  value={statusFilter}
                  onValueChange={value =>
                    setStatusFilter(value as 'todos' | 'open' | 'closed')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="open">Aberto</SelectItem>
                    <SelectItem value="closed">Fechado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="text-xs text-muted-foreground flex items-center gap-1.5 pb-2">
                <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                {registers.length} {registers.length === 1 ? 'sessão' : 'sessões'} no período
              </div>
            </div>
          </CardContent>
        </Card>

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
                  <p
                    className={`text-lg font-bold leading-tight truncate tabular-nums ${
                      card.valueTone || ''
                    }`}
                  >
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
                    <th className="px-4 py-2 text-left whitespace-nowrap">Operador</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Abertura</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Fechamento</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Valor inicial</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Vendas</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">
                      Esperado (dinheiro)
                    </th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">
                      Informado (dinheiro)
                    </th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Diferença</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={10} className="px-4 py-8 text-center text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                        Carregando sessões de caixa...
                      </td>
                    </tr>
                  )}
                  {!loading && registers.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-4 py-10 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                          <Wallet className="w-8 h-8 opacity-50" />
                          <p className="text-sm">Nenhuma sessão de caixa encontrada no período.</p>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => {
                              setStartDate(monthStartInput());
                              setEndDate(todayInput());
                              setStatusFilter('todos');
                            }}
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Limpar filtros
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )}
                  {!loading &&
                    registers.map(register => {
                      const sessionSales = salesByRegister[register.id] || [];
                      const sessionMovements = movementsByRegister[register.id] || [];
                      const salesTotal = sessionSales.reduce(
                        (acc, sale) => acc + num(sale.total),
                        0,
                      );
                      const expectedCash = computeExpectedCash(
                        register,
                        sessionSales,
                        sessionMovements,
                      );
                      const isClosed = register.status === 'closed';
                      const informedCash = isClosed ? num(register.informed_cash) : null;
                      const difference = isClosed ? num(register.difference) : null;

                      return (
                        <tr key={register.id} className="border-t hover:bg-muted/50">
                          <td className="px-4 py-2 whitespace-nowrap">
                            {names[register.operator_id || ''] || '—'}
                          </td>
                          <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                            {fmtDateTime(register.opened_at)}
                          </td>
                          <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                            {register.closed_at ? fmtDateTime(register.closed_at) : 'Em aberto'}
                          </td>
                          <td className="px-4 py-2 text-right tabular-nums whitespace-nowrap">
                            {brl(register.opening_amount)}
                          </td>
                          <td className="px-4 py-2 text-right whitespace-nowrap">
                            <span className="tabular-nums">{brl(salesTotal)}</span>
                            <span className="block text-[11px] text-muted-foreground">
                              {sessionSales.length} venda(s)
                            </span>
                          </td>
                          <td className="px-4 py-2 text-right tabular-nums whitespace-nowrap">
                            {brl(expectedCash)}
                          </td>
                          <td className="px-4 py-2 text-right tabular-nums whitespace-nowrap">
                            {informedCash === null ? '—' : brl(informedCash)}
                          </td>
                          <td
                            className={`px-4 py-2 text-right tabular-nums font-semibold whitespace-nowrap ${
                              difference === null
                                ? 'text-muted-foreground'
                                : diffClass(difference)
                            }`}
                          >
                            {difference === null ? '—' : brl(difference)}
                          </td>
                          <td className="px-4 py-2 text-center whitespace-nowrap">
                            {statusBadge(register.status)}
                          </td>
                          <td className="px-4 py-2 text-right whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1.5"
                              onClick={() => setDetailId(register.id)}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Detalhes
                            </Button>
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

      <Dialog
        open={!!detail}
        onOpenChange={open => {
          if (!open) setDetailId(null);
        }}
      >
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-4xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-primary" />
              Relatório da Sessão de Caixa
            </DialogTitle>
            <DialogDescription>
              {detail
                ? `${names[detail.operator_id || ''] || 'Operador não identificado'} · ${fmtDateTime(
                    detail.opened_at,
                  )}`
                : 'Detalhes da sessão de caixa.'}
            </DialogDescription>
          </DialogHeader>

          {detail && report && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {statusBadge(detail.status)}
                {detail.status === 'closed' && conferenceBadge(detail.conference_status)}
              </div>
              <ReportContent
                register={detail}
                operatorName={names[detail.operator_id || ''] || '—'}
                report={report}
                onNewMovement={() => openMovement('sangria')}
                canAddMovement={detail.status === 'open'}
              />
            </>
          )}

          <DialogFooter className="gap-2 flex-wrap">
            <Button variant="outline" onClick={() => window.print()} className="gap-2">
              <Printer className="w-4 h-4" />
              Imprimir
            </Button>
            <Button onClick={() => setDetailId(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={movOpen} onOpenChange={setMovOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {movType === 'sangria' ? (
                <ArrowUpCircle className="w-4 h-4 text-destructive" />
              ) : (
                <ArrowDownCircle className="w-4 h-4 text-success" />
              )}
              Nova movimentação
            </DialogTitle>
            <DialogDescription>
              Registre uma sangria (retirada) ou suprimento (entrada) de dinheiro nesta sessão de
              caixa.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Tipo</Label>
              <Select
                value={movType}
                onValueChange={value => setMovType(value as 'sangria' | 'suprimento')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sangria">Sangria (retirada)</SelectItem>
                  <SelectItem value="suprimento">Suprimento (entrada)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="movement-amount">Valor (R$)</Label>
              <Input
                id="movement-amount"
                type="number"
                min="0"
                step="0.01"
                value={movAmount}
                onChange={event => setMovAmount(event.target.value)}
                placeholder="0,00"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="movement-reason">Motivo</Label>
              <Textarea
                id="movement-reason"
                value={movReason}
                onChange={event => setMovReason(event.target.value)}
                placeholder="Ex.: retirada para depósito bancário"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setMovOpen(false)} disabled={movSaving}>
              Cancelar
            </Button>
            <Button onClick={() => void saveMovement()} disabled={movSaving} className="gap-2">
              {movSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Registrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {detail && report && (
        <div id="cash-report-print" className="hidden print:block">
          <div className="mb-4 border-b pb-2">
            <h1 className="text-lg font-bold">Relatório de Caixa — Sessão</h1>
            <p className="text-xs text-muted-foreground">
              Operador: {names[detail.operator_id || ''] || '—'} · Abertura:{' '}
              {fmtDateTime(detail.opened_at)} · Fechamento:{' '}
              {detail.closed_at ? fmtDateTime(detail.closed_at) : 'Em aberto'}
            </p>
            <p className="text-xs text-muted-foreground">
              Status: {detail.status === 'open' ? 'Aberto' : 'Fechado'} · Emitido em{' '}
              {fmtDateTime(new Date().toISOString())}
            </p>
          </div>
          <ReportContent
            register={detail}
            operatorName={names[detail.operator_id || ''] || '—'}
            report={report}
          />
        </div>
      )}
    </MainLayout>
  );
}
