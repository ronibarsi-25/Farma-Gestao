import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Barcode,
  Boxes,
  CalendarDays,
  ClipboardList,
  Layers,
  Loader2,
  Package,
  PackageSearch,
  PackageX,
  ScanLine,
  Search,
  Tag,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import type { Product } from '@/types';

const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const CATEGORY_LABELS: Record<string, string> = {
  medicamento: 'Medicamento',
  higiene: 'Higiene',
  cosmetico: 'Cosmético',
  suplemento: 'Suplemento',
  equipamento: 'Equipamento',
  outro: 'Outro',
};

const formatCurrency = (value?: number | null) => currencyFormatter.format(Number(value) || 0);

const formatDate = (value?: string | null) => {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  if (year && month && day) return `${day}/${month}/${year}`;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleDateString('pt-BR');
};

const isExpired = (value?: string | null) => {
  if (!value) return false;
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return value < iso;
};

/** Remove caracteres que quebram a sintaxe de filtros do PostgREST. */
const sanitizeTerm = (value: string) =>
  value
    .replace(/[,()%*"'\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

interface StockStats {
  total: number;
  outOfStock: number;
  lowStock: number;
}

const STAT_TONES = {
  primary: 'bg-primary/10 text-primary',
  destructive: 'bg-destructive/10 text-destructive',
  warning: 'bg-warning/15 text-warning',
} as const;

type StatTone = keyof typeof STAT_TONES;

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  tone: StatTone;
}) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', STAT_TONES[tone])}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground truncate">{label}</p>
          <p className="text-2xl font-bold leading-tight">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function StockBadge({ quantity, minStock }: { quantity: number; minStock: number }) {
  if (quantity <= 0) {
    return (
      <Badge variant="outline" className="shrink-0 gap-1 whitespace-nowrap border-destructive/30 bg-destructive/10 text-destructive">
        <PackageX className="w-3 h-3" />
        Sem estoque
      </Badge>
    );
  }
  if (quantity <= minStock) {
    return (
      <Badge variant="outline" className="shrink-0 gap-1 whitespace-nowrap border-warning/30 bg-warning/15 text-warning">
        <AlertTriangle className="w-3 h-3" />
        Estoque baixo
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="shrink-0 gap-1 whitespace-nowrap border-success/30 bg-success/15 text-success">
      <Package className="w-3 h-3" />
      Em estoque
    </Badge>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  valueClassName,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-muted-foreground flex items-center gap-1">
        <Icon className="w-3 h-3 shrink-0" />
        {label}
      </p>
      <p className={cn('font-medium truncate', valueClassName)} title={value}>
        {value}
      </p>
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  const quantity = Number(product.stock_quantity) || 0;
  const minStock = Number(product.min_stock) || 0;
  const expired = isExpired(product.expiry_date);

  return (
    <Card className="flex flex-col transition-shadow hover:shadow-md">
      <CardContent className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <h3 className="font-semibold leading-snug line-clamp-2">{product.name}</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Barcode className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{product.barcode || 'Sem código de barras'}</span>
            </p>
          </div>
          <StockBadge quantity={quantity} minStock={minStock} />
        </div>

        <div className="rounded-lg bg-muted/50 p-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Preço de venda</p>
            <p className="text-2xl font-bold text-primary leading-tight">{formatCurrency(product.price)}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Custo</p>
            <p className="text-sm font-medium">{formatCurrency(product.cost_price)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          <InfoRow icon={Tag} label="Categoria" value={CATEGORY_LABELS[product.category] ?? product.category} />
          <InfoRow
            icon={Boxes}
            label="Estoque atual"
            value={`${quantity} un.`}
            valueClassName={quantity <= 0 ? 'text-destructive' : quantity <= minStock ? 'text-warning' : undefined}
          />
          <InfoRow icon={AlertTriangle} label="Estoque mínimo" value={`${minStock} un.`} />
          <InfoRow icon={Layers} label="Lote" value={product.batch_number || '—'} />
          <InfoRow
            icon={CalendarDays}
            label="Validade"
            value={formatDate(product.expiry_date)}
            valueClassName={expired ? 'text-destructive' : undefined}
          />
          <InfoRow icon={Truck} label="Fornecedor" value={product.supplier?.name || '—'} />
        </div>
      </CardContent>
    </Card>
  );
}

function InitialState() {
  const tips = [
    { icon: Search, title: 'Busca por nome', description: 'Os resultados aparecem automaticamente enquanto você digita.' },
    { icon: Barcode, title: 'Código de barras', description: 'Use o leitor ou digite o código e pressione Enter.' },
    { icon: Boxes, title: 'Estoque em tempo real', description: 'Confira situação, lote, validade e fornecedor.' },
  ];

  return (
    <Card>
      <CardContent className="py-12 px-6 flex flex-col items-center text-center gap-5">
        <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center">
          <ScanLine className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="font-semibold">Pronto para consultar</h2>
          <p className="text-sm text-muted-foreground max-w-md">
            Digite o nome do produto ou leia o código de barras para ver o preço de venda, o custo e a situação do estoque.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl text-left">
          {tips.map((tip) => (
            <div key={tip.title} className="rounded-lg border bg-muted/40 p-3 space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                <tip.icon className="w-4 h-4 text-primary" />
                {tip.title}
              </div>
              <p className="text-xs text-muted-foreground">{tip.description}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function NoResultsState({
  term,
  onClear,
  onOpenFaltas,
}: {
  term: string;
  onClear: () => void;
  onOpenFaltas: () => void;
}) {
  return (
    <Card>
      <CardContent className="py-12 px-6 flex flex-col items-center text-center gap-4">
        <div className="w-14 h-14 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
          <PackageSearch className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="font-semibold">Nenhum produto encontrado</h2>
          <p className="text-sm text-muted-foreground max-w-md">
            Não encontramos resultados para <span className="font-medium text-foreground">“{term}”</span>. Verifique a
            grafia ou registre a falta para reposição.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={onClear} className="gap-2">
            <X className="w-4 h-4" />
            Limpar busca
          </Button>
          <Button onClick={onOpenFaltas} className="gap-2">
            <ClipboardList className="w-4 h-4" />
            Abrir Caderno de Faltas
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ConsultaPrecoPage() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef(0);
  const barcodeTermRef = useRef<string | null>(null);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [lastTerm, setLastTerm] = useState('');
  const [stats, setStats] = useState<StockStats>({ total: 0, outOfStock: 0, lowStock: 0 });

  const fetchProducts = useCallback(async (term: string, mode: 'search' | 'barcode') => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    try {
      const base = supabase.from('products').select('*, supplier:suppliers(name)').eq('is_active', true);
      const filtered =
        mode === 'barcode'
          ? base.eq('barcode', term)
          : base.or(`name.ilike.%${term}%,barcode.ilike.%${term}%`);
      const { data, error } = await filtered.order('name').limit(20);
      if (requestId !== requestRef.current) return [];

      if (error) {
        toast.error('Não foi possível consultar os produtos');
        setResults([]);
        setSearched(true);
        setLastTerm(term);
        return [];
      }

      const list = (data ?? []) as Product[];
      setResults(list);
      setSearched(true);
      setLastTerm(term);
      return list;
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadStats = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('stock_quantity, min_stock')
        .eq('is_active', true);
      if (cancelled || error) return;

      const rows = data ?? [];
      setStats({
        total: rows.length,
        outOfStock: rows.filter((row) => Number(row.stock_quantity) <= 0).length,
        lowStock: rows.filter(
          (row) => Number(row.stock_quantity) > 0 && Number(row.stock_quantity) <= Number(row.min_stock),
        ).length,
      });
    };

    void loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const term = sanitizeTerm(debouncedSearch);

    if (!term) {
      requestRef.current += 1;
      setResults([]);
      setSearched(false);
      setLastTerm('');
      setLoading(false);
      return;
    }

    // Enter já executou a busca exata por código de barras para este termo.
    if (barcodeTermRef.current === debouncedSearch) {
      barcodeTermRef.current = null;
      return;
    }

    void fetchProducts(term, 'search');
  }, [debouncedSearch, fetchProducts]);

  const clearSearch = () => {
    requestRef.current += 1;
    barcodeTermRef.current = null;
    setSearch('');
    setResults([]);
    setSearched(false);
    setLastTerm('');
    setLoading(false);
    inputRef.current?.focus();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = search.trim();
    if (!term) {
      inputRef.current?.focus();
      return;
    }

    barcodeTermRef.current = term;
    const found = await fetchProducts(term, 'barcode');
    if (found.length > 0) {
      toast.success('Produto localizado pelo código de barras');
      return;
    }

    barcodeTermRef.current = null;
    const safeTerm = sanitizeTerm(term);
    if (safeTerm) {
      toast.info('Código de barras não encontrado — buscando por nome');
      await fetchProducts(safeTerm, 'search');
    }
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-primary" />
            Consulta de Preço
          </h1>
          <p className="text-sm text-muted-foreground">
            Consulte preço de venda, custo, estoque e fornecedor por nome ou código de barras.
          </p>
        </div>

        <Card className="border-primary/20">
          <CardContent className="p-4 md:p-5 space-y-3">
            <form onSubmit={handleSubmit} className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
              <Input
                ref={inputRef}
                value={search}
                onChange={(event) => {
                  barcodeTermRef.current = null;
                  setSearch(event.target.value);
                }}
                placeholder="Digite o nome do produto ou leia o código de barras..."
                className="h-14 pl-12 pr-24 sm:pr-28 text-base md:text-lg"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                aria-label="Buscar produto por nome ou código de barras"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {search && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    onClick={clearSearch}
                    aria-label="Limpar busca"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
                <Button type="submit" size="sm" className="h-9 gap-1.5">
                  <Search className="w-4 h-4" />
                  <span className="hidden sm:inline">Buscar</span>
                </Button>
              </div>
            </form>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-primary" />
                Busca instantânea enquanto você digita
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Barcode className="w-3.5 h-3.5 text-primary" />
                Leitor de código de barras: pressione Enter para busca exata
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard icon={Package} label="Produtos ativos" value={stats.total} tone="primary" />
          <StatCard icon={PackageX} label="Sem estoque" value={stats.outOfStock} tone="destructive" />
          <StatCard icon={AlertTriangle} label="Estoque baixo" value={stats.lowStock} tone="warning" />
        </div>

        {loading && results.length === 0 ? (
          <Card>
            <CardContent className="py-16 flex flex-col items-center gap-2 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <p className="text-sm">Consultando produtos...</p>
            </CardContent>
          </Card>
        ) : !searched ? (
          <InitialState />
        ) : results.length === 0 ? (
          <NoResultsState term={lastTerm} onClear={clearSearch} onOpenFaltas={() => navigate('/faltas')} />
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  <span className="font-semibold text-foreground">{results.length}</span>{' '}
                  {results.length === 1 ? 'produto encontrado' : 'produtos encontrados'}
                </span>
              </p>
              <Button variant="ghost" size="sm" className="gap-1.5" onClick={clearSearch}>
                <X className="w-3.5 h-3.5" />
                Limpar
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
