import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ShoppingBag, Plus, RefreshCw, X, Edit, Trash2,
  CheckCircle, Clock, Ban, User, Search, ShoppingCart,
  PackagePlus, Minus, ArrowRight, MapPin, Home, Truck,
  Keyboard, AlertTriangle,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Product, Client } from '@/types';
import { calcItemTax, loadTaxSettings, summarizeTaxes, DEFAULT_TAX_SETTINGS, type TaxSettings } from '@/lib/tax';

interface PreSaleItem {
  id?: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
  product?: {
    id: string; name: string; price: number; stock_quantity?: number;
    tax_benefit?: string; cclass_trib?: string; cbs_rate?: number; ibs_rate?: number; is_rate?: number;
  } | null;
}

interface ClientAddress {
  id: string;
  label: string;
  street: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  is_default: boolean;
}

function formatAddress(a: ClientAddress): string {
  return [a.street, a.number, a.complement, a.neighborhood, a.city, a.state, a.zip_code]
    .filter(Boolean).join(', ');
}

interface PreSale {
  id: string;
  status: 'em_aberto' | 'enviado_caixa' | 'finalizada' | 'cancelada';
  notes?: string;
  delivery_address?: string | null;
  teleentrega?: boolean;
  created_at: string;
  updated_at: string;
  client?: { id: string; name: string } | null;
  client_id?: string | null;
  pre_sale_items?: PreSaleItem[];
}

const STATUS_BADGE: Record<string, ReactElement> = {
  em_aberto: <Badge className="gap-1 text-xs bg-primary/10 text-primary border-primary/30 border"><Clock className="w-3 h-3" />Em Aberto</Badge>,
  enviado_caixa: <Badge className="gap-1 text-xs bg-warning/10 text-warning border-warning/30 border"><ShoppingCart className="w-3 h-3" />No Caixa</Badge>,
  finalizada: <Badge className="badge-active gap-1 text-xs"><CheckCircle className="w-3 h-3" />Finalizada</Badge>,
  cancelada: <Badge variant="destructive" className="gap-1 text-xs"><Ban className="w-3 h-3" />Cancelada</Badge>,
};

export default function PreVendasPage() {
  const navigate = useNavigate();
  const [preSales, setPreSales] = useState<PreSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [allowOutOfStock, setAllowOutOfStock] = useState(() => localStorage.getItem('allow_out_of_stock_sales') !== 'false');
  const [quickQuery, setQuickQuery] = useState('');
  const [quickResults, setQuickResults] = useState<Product[]>([]);
  const quickRef = useRef<HTMLInputElement>(null);
  const productSearchRef = useRef<HTMLInputElement>(null);
  const saveRef = useRef<() => void>(() => {});

  useEffect(() => { loadTaxSettings().then(setTaxSettings); }, []);

  // Form dialog
  const [showFormDialog, setShowFormDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formNotes, setFormNotes] = useState('');
  const [formItems, setFormItems] = useState<PreSaleItem[]>([]);
  const [taxSettings, setTaxSettings] = useState<TaxSettings>(DEFAULT_TAX_SETTINGS);
  const [formClient, setFormClient] = useState<Client | null>(null);
  const [clientQuery, setClientQuery] = useState('');
  const [clientResults, setClientResults] = useState<Client[]>([]);
  const [productQuery, setProductQuery] = useState('');
  const [productResults, setProductResults] = useState<Product[]>([]);
  // Endereço de entrega
  const [formTeleentrega, setFormTeleentrega] = useState(false);
  const [formDeliveryAddress, setFormDeliveryAddress] = useState('');
  const [formClientAddresses, setFormClientAddresses] = useState<ClientAddress[]>([]);
  const [formSelectedAddressId, setFormSelectedAddressId] = useState('');
  const [formShowNewAddress, setFormShowNewAddress] = useState(false);
  const [formNewAddr, setFormNewAddr] = useState({ street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zip_code: '' });

  useEffect(() => { loadPreSales(); }, []);

  const loadPreSales = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('pre_sales')
      .select('*, client:clients(id, name), pre_sale_items(*, product:products(id, name, price, tax_benefit, cclass_trib, cbs_rate, ibs_rate, is_rate))')
      .order('created_at', { ascending: false })
      .limit(200);
    setPreSales((data || []) as PreSale[]);
    setLoading(false);
  };

  const loadFormClientAddresses = async (clientId: string) => {
    const { data } = await supabase.from('client_addresses')
      .select('*').eq('client_id', clientId).order('is_default', { ascending: false });
    const addrs = (data || []) as ClientAddress[];
    setFormClientAddresses(addrs);
    const def = addrs.find(a => a.is_default) || addrs[0];
    if (def) {
      setFormSelectedAddressId(def.id);
      setFormDeliveryAddress(formatAddress(def));
    } else {
      setFormSelectedAddressId('');
    }
  };

  const saveFormNewAddress = async () => {
    if (!formClient || !formNewAddr.street.trim()) { toast.error('Informe ao menos a rua'); return; }
    const { data, error } = await supabase.from('client_addresses').insert({
      client_id: formClient.id,
      label: 'Novo endereço',
      ...formNewAddr,
      is_default: formClientAddresses.length === 0,
    }).select().maybeSingle();
    if (error) { toast.error('Erro ao salvar endereço'); return; }
    toast.success('Endereço salvo!');
    setFormShowNewAddress(false);
    setFormNewAddr({ street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zip_code: '' });
    if (data) {
      const addr = data as ClientAddress;
      setFormClientAddresses(prev => [...prev, addr]);
      setFormSelectedAddressId(addr.id);
      setFormDeliveryAddress(formatAddress(addr));
    }
  };

  const searchClients = async (q: string) => {
    if (!q.trim()) { setClientResults([]); return; }
    const { data } = await supabase
      .from('clients')
      .select('id, name, cpf, phone')
      .or(`name.ilike.%${q}%,cpf.ilike.%${q}%`)
      .limit(6);
    setClientResults((data || []) as Client[]);
  };

  const searchProducts = async (q: string) => {
    if (!q.trim()) { setProductResults([]); return; }
    const { data, error } = await supabase
      .from('products')
      .select('id, name, price, barcode, stock_quantity, tax_benefit, cclass_trib, cbs_rate, ibs_rate, is_rate')
      .or(`name.ilike.%${q}%,barcode.ilike.%${q}%`)
      .eq('is_active', true)
      .limit(8);
    if (error) { console.error('Erro ao buscar produtos:', error); return; }
    const rows = (data || []) as unknown as Product[];
    setProductResults(allowOutOfStock ? rows : rows.filter(p => (Number(p.stock_quantity) || 0) > 0));
  };

  const quickSearch = async (q: string) => {
    setQuickQuery(q);
    if (!q.trim()) { setQuickResults([]); return; }
    const { data } = await supabase
      .from('products')
      .select('id, name, price, barcode, stock_quantity, tax_benefit, cclass_trib, cbs_rate, ibs_rate, is_rate')
      .or(`name.ilike.%${q}%,barcode.ilike.%${q}%`)
      .eq('is_active', true)
      .limit(8);
    const rows = (data || []) as unknown as Product[];
    setQuickResults(allowOutOfStock ? rows : rows.filter(p => (Number(p.stock_quantity) || 0) > 0));
  };

  const addItem = (product: Product) => {
    if (!allowOutOfStock && (Number(product.stock_quantity) || 0) <= 0) {
      toast.error('Produto sem estoque. Ative "Permitir sem estoque" para incluir.');
      return;
    }
    setFormItems(prev => {
      const exists = prev.find(i => i.product_id === product.id);
      if (exists) {
        return prev.map(i => i.product_id === product.id
          ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.unit_price - i.discount }
          : i
        );
      }
      return [...prev, {
        product_id: product.id,
        quantity: 1,
        unit_price: product.price,
        discount: 0,
        total: product.price,
        product: { id: product.id, name: product.name, price: product.price, stock_quantity: product.stock_quantity },
      }];
    });
    setProductQuery('');
    setProductResults([]);
    productSearchRef.current?.focus();
  };

  const changeQty = (productId: string, delta: number) => {
    setFormItems(prev =>
      prev.map(i => {
        if (i.product_id !== productId) return i;
        const newQty = Math.max(1, i.quantity + delta);
        return { ...i, quantity: newQty, total: newQty * i.unit_price - i.discount };
      })
    );
  };

  const removeItem = (productId: string) => {
    setFormItems(prev => prev.filter(i => i.product_id !== productId));
  };

  const openNew = (product?: Product) => {
    setEditingId(null);
    setFormNotes('');
    setFormItems(product ? [{
      product_id: product.id,
      quantity: 1,
      unit_price: product.price,
      discount: 0,
      total: product.price,
      product: { id: product.id, name: product.name, price: product.price, stock_quantity: product.stock_quantity },
    }] : []);
    setFormClient(null);
    setClientQuery('');
    setFormTeleentrega(false);
    setFormDeliveryAddress('');
    setFormClientAddresses([]);
    setFormSelectedAddressId('');
    setFormShowNewAddress(false);
    setFormNewAddr({ street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zip_code: '' });
    setShowFormDialog(true);
  };

  const startWithProduct = (p: Product) => {
    setQuickQuery('');
    setQuickResults([]);
    openNew(p);
  };

  const openEdit = async (ps: PreSale) => {
    setEditingId(ps.id);
    setFormNotes(ps.notes || '');
    setFormClient(ps.client ? { id: ps.client.id, name: ps.client.name } as Client : null);
    setClientQuery(ps.client?.name || '');
    setFormTeleentrega(ps.teleentrega ?? false);
    setFormDeliveryAddress(ps.delivery_address || '');
    setFormSelectedAddressId('');
    setFormShowNewAddress(false);
    setFormNewAddr({ street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zip_code: '' });
    if (ps.client?.id) {
      const { data } = await supabase.from('client_addresses')
        .select('*').eq('client_id', ps.client.id).order('is_default', { ascending: false });
      setFormClientAddresses((data || []) as ClientAddress[]);
    } else {
      setFormClientAddresses([]);
    }
    const items: PreSaleItem[] = (ps.pre_sale_items || []).map(i => ({
      id: i.id,
      product_id: i.product_id,
      quantity: i.quantity,
      unit_price: i.unit_price,
      discount: i.discount,
      total: i.total,
      product: i.product,
    }));
    setFormItems(items);
    setShowFormDialog(true);
  };

  const savePreSale = async () => {
    if (formItems.length === 0) { toast.error('Adicione pelo menos um produto'); return; }
    setSaving(true);
    try {
      let preSaleId = editingId;

      if (editingId) {
        const { error } = await supabase
          .from('pre_sales')
          .update({
            client_id: formClient?.id || null,
            notes: formNotes || null,
            teleentrega: formTeleentrega,
            delivery_address: formTeleentrega && formDeliveryAddress.trim() ? formDeliveryAddress.trim() : null,
          })
          .eq('id', editingId);
        if (error) throw error;
        await supabase.from('pre_sale_items').delete().eq('pre_sale_id', editingId);
      } else {
        const { data, error } = await supabase
          .from('pre_sales')
          .insert({
            client_id: formClient?.id || null,
            notes: formNotes || null,
            status: 'em_aberto',
            teleentrega: formTeleentrega,
            delivery_address: formTeleentrega && formDeliveryAddress.trim() ? formDeliveryAddress.trim() : null,
          })
          .select('id')
          .maybeSingle();
        if (error || !data) throw error || new Error('Falha ao criar pré-venda');
        preSaleId = data.id;
      }

      const itemsToInsert = formItems.map(i => {
        const t = calcItemTax(i.total, i.product || {}, taxSettings);
        return {
          pre_sale_id: preSaleId!,
          product_id: i.product_id,
          quantity: i.quantity,
          unit_price: i.unit_price,
          discount: i.discount,
          total: i.total,
          tax_benefit: i.product?.tax_benefit || 'integral',
          cclass_trib: i.product?.cclass_trib || null,
          cbs_rate: t.cbsRate,
          cbs_value: t.cbsValue,
          ibs_rate: t.ibsRate,
          ibs_value: t.ibsValue,
          is_rate: t.isRate,
          is_value: t.isValue,
        };
      });
      const { error: itemsErr } = await supabase.from('pre_sale_items').insert(itemsToInsert);
      if (itemsErr) throw itemsErr;

      toast.success(editingId ? 'Pré-venda atualizada' : 'Pré-venda criada');
      setShowFormDialog(false);
      await loadPreSales();
    } catch (err) {
      toast.error('Erro ao salvar pré-venda');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => { saveRef.current = savePreSale; });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'F1') { e.preventDefault(); openNew(); }
      else if (e.key === 'F2') { e.preventDefault(); if (showFormDialog) setFormTeleentrega(v => !v); }
      else if (e.key === 'F3') { e.preventDefault(); if (showFormDialog && !saving) saveRef.current(); }
      else if (e.key === 'Escape') { if (showFormDialog) setShowFormDialog(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [showFormDialog, saving]);

  useEffect(() => {
    if (showFormDialog) {
      const t = setTimeout(() => productSearchRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [showFormDialog]);

  const cancelPreSale = async (id: string) => {
    await supabase.from('pre_sales').update({ status: 'cancelada' }).eq('id', id);
    toast.success('Pré-venda cancelada');
    loadPreSales();
  };

  // Finalizar no PDV: navegar passando os itens via state
  const finalizarNoPDV = async (ps: PreSale) => {
    if (!ps.pre_sale_items || ps.pre_sale_items.length === 0) {
      toast.error('Pré-venda sem itens');
      return;
    }
    await supabase.from('pre_sales').update({ status: 'enviado_caixa' }).eq('id', ps.id);
    toast.success('Pré-venda encaminhada ao caixa');
    navigate('/pdv', {
      state: {
        preSaleId: ps.id,
        preSaleItems: ps.pre_sale_items.map(i => ({
          product: {
            id: i.product_id,
            name: i.product?.name || '',
            price: i.unit_price,
          },
          quantity: i.quantity,
          unit_price: i.unit_price,
          discount: i.discount,
          total: i.total,
        })),
        preSaleClientId: ps.client_id || null,
      },
    });
  };

  const totalItems = (ps: PreSale) =>
    (ps.pre_sale_items || []).reduce((a, i) => a + i.quantity, 0);
  const totalValue = (ps: PreSale) =>
    (ps.pre_sale_items || []).reduce((a, i) => a + Number(i.total), 0);

  const filtered = preSales.filter(ps => {
    const statusOk = statusFilter === 'todos' || ps.status === statusFilter;
    const q = search.toLowerCase();
    const searchOk = !q
      || ps.client?.name?.toLowerCase().includes(q)
      || ps.id.slice(0, 8).toLowerCase().includes(q)
      || ps.notes?.toLowerCase().includes(q);
    return statusOk && searchOk;
  });

  const hasFilters = statusFilter !== 'todos' || search !== '';
  const counts = {
    em_aberto: preSales.filter(p => p.status === 'em_aberto').length,
    finalizada: preSales.filter(p => p.status === 'finalizada').length,
    cancelada: preSales.filter(p => p.status === 'cancelada').length,
  };
  const formTotal = formItems.reduce((a, i) => a + i.total, 0);
  const formTaxTotals = summarizeTaxes(formItems.map(i => calcItemTax(i.total, i.product || {}, taxSettings)));

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-primary shrink-0" />
            <h1 className="text-xl font-bold text-balance">Pré-Vendas</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={loadPreSales}>
              <RefreshCw className="w-3 h-3" /> Atualizar
            </Button>
            <Button size="sm" className="h-8 gap-1 text-xs" onClick={() => openNew()}>
              <Plus className="w-3 h-3" /> Nova Pré-Venda
            </Button>
          </div>
        </div>

        {/* Busca rápida de produtos */}
        <Card>
          <CardContent className="p-3 space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                ref={quickRef}
                autoFocus
                className="pl-9 h-10"
                placeholder="Buscar produto por nome ou código de barras para iniciar uma pré-venda..."
                value={quickQuery}
                onChange={e => quickSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && quickResults.length === 1) startWithProduct(quickResults[0]); }}
              />
            </div>
            {quickResults.length > 0 && (
              <div className="border rounded-md overflow-hidden">
                {quickResults.map(p => (
                  <button key={p.id} onMouseDown={e => { e.preventDefault(); startWithProduct(p); }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-muted border-b last:border-0 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="font-medium truncate block">{p.name}</span>
                      <span className="text-xs text-muted-foreground">Estoque: {p.stock_quantity}</span>
                    </span>
                    <span className="font-bold text-primary shrink-0">R$ {(Number(p.price) || 0).toFixed(2)}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Keyboard className="w-3.5 h-3.5" />Atalhos:</span>
              <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono">F1</kbd> Nova
              <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono">F2</kbd> Tele-entrega
              <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono">F3</kbd> Salvar
              <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono">Esc</kbd> Fechar
              <label className="flex items-center gap-1.5 ml-auto cursor-pointer">
                <input type="checkbox" className="h-3.5 w-3.5 accent-primary" checked={allowOutOfStock}
                  onChange={e => { setAllowOutOfStock(e.target.checked); localStorage.setItem('allow_out_of_stock_sales', String(e.target.checked)); }} />
                Permitir sem estoque
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Em Aberto', value: counts.em_aberto, icon: <Clock className="w-4 h-4 text-primary" /> },
            { label: 'Finalizadas', value: counts.finalizada, icon: <CheckCircle className="w-4 h-4 text-success" /> },
            { label: 'Canceladas', value: counts.cancelada, icon: <Ban className="w-4 h-4 text-destructive" /> },
          ].map(card => (
            <Card key={card.label} className="h-full">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center shrink-0">
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xl font-bold leading-none">{card.value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{card.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters + Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
              <CardTitle className="text-base">Lista de Pré-Vendas</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  placeholder="Buscar cliente, obs..."
                  className="h-8 w-full md:w-44 text-xs"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-8 w-full md:w-36 text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="em_aberto">Em Aberto</SelectItem>
                    <SelectItem value="enviado_caixa">No Caixa</SelectItem>
                    <SelectItem value="finalizada">Finalizadas</SelectItem>
                    <SelectItem value="cancelada">Canceladas</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" className="h-8 gap-1 text-xs"
                  onClick={() => { setStatusFilter('todos'); setSearch(''); }}
                  disabled={!hasFilters}>
                  <X className="w-3 h-3" /> Limpar Filtros
                </Button>
                <span className="text-xs text-muted-foreground">
                  {filtered.length} registro{filtered.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground text-xs">
                    <th className="px-4 py-2 text-left whitespace-nowrap">Código</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Cliente</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Itens</th>
                    <th className="px-4 py-2 text-right whitespace-nowrap">Total</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Criado em</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Endereço</th>
                    <th className="px-4 py-2 text-left whitespace-nowrap">Observações</th>
                    <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                    <th className="px-4 py-2 whitespace-nowrap"></th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                        <RefreshCw className="w-4 h-4 animate-spin inline mr-2" />Carregando...
                      </td>
                    </tr>
                  )}
                  {!loading && filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                        {hasFilters ? 'Nenhum resultado para os filtros' : 'Nenhuma pré-venda criada'}
                      </td>
                    </tr>
                  )}
                  {filtered.map(ps => (
                    <tr key={ps.id} className="border-t hover:bg-muted/40 transition-colors">
                      <td className="px-4 py-2 font-mono text-xs">
                        {ps.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="px-4 py-2 text-xs max-w-[130px] truncate">
                        {ps.client?.name || <span className="text-muted-foreground">Sem cliente</span>}
                      </td>
                      <td className="px-4 py-2 text-center text-xs">{totalItems(ps)}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-xs font-medium">
                        R$ {(Number(totalValue(ps)) || 0).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">
                        {format(new Date(ps.created_at), 'dd/MM/yy HH:mm', { locale: ptBR })}
                      </td>
                      <td className="px-4 py-2 text-xs max-w-[140px] truncate">
                        {ps.teleentrega && ps.delivery_address
                          ? <span className="flex items-center gap-1"><Truck className="w-3 h-3 text-primary shrink-0" />{ps.delivery_address}</span>
                          : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-2 text-xs text-muted-foreground max-w-[160px] truncate">
                        {ps.notes || '—'}
                      </td>
                      <td className="px-4 py-2 text-center">{STATUS_BADGE[ps.status]}</td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-1">
                          {ps.status === 'em_aberto' && (
                            <>
                              <Button
                                size="sm"
                                className="h-7 gap-1 text-xs"
                                onClick={() => finalizarNoPDV(ps)}
                                title="Encaminhar ao Caixa"
                              >
                                <ShoppingCart className="w-3 h-3" />
                                <span className="hidden md:inline">Encaminhar ao Caixa</span>
                                <ArrowRight className="w-3 h-3 md:hidden" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" title="Editar"
                                onClick={() => openEdit(ps)}>
                                <Edit className="w-3.5 h-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                                title="Cancelar" onClick={() => cancelPreSale(ps.id)}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </>
                          )}
                          {ps.status === 'cancelada' && (
                            <Button variant="ghost" size="icon" className="h-7 w-7" title="Ver detalhes"
                              onClick={() => openEdit(ps)}>
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* ── Form Dialog ── */}
        <Dialog open={showFormDialog} onOpenChange={v => { if (!v) setShowFormDialog(false); }}>
          <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-sm">
                <PackagePlus className="w-4 h-4 text-primary" />
                {editingId ? 'Editar Pré-Venda' : 'Nova Pré-Venda'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-1">
              {/* Cliente */}
              <div className="space-y-1.5">
                <label className="text-sm font-normal text-muted-foreground flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> Cliente (opcional)
                </label>
                <div className="relative">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                      <Input
                        className="h-9 pl-8 text-sm"
                        placeholder="Buscar por nome ou CPF..."
                        value={clientQuery}
                        onChange={e => { setClientQuery(e.target.value); searchClients(e.target.value); }}
                      />
                    </div>
                    {formClient && (
                      <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0"
                        onClick={() => { setFormClient(null); setClientQuery(''); setFormClientAddresses([]); setFormSelectedAddressId(''); setFormDeliveryAddress(''); }}>
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  {clientResults.length > 0 && (
                    <div className="absolute z-20 top-full left-0 right-0 bg-popover border rounded-md shadow-md mt-1 max-h-44 overflow-y-auto">
                      {clientResults.map(c => (
                        <button key={c.id}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
                          onMouseDown={e => { e.preventDefault(); setFormClient(c); setClientQuery(c.name); setClientResults([]); loadFormClientAddresses(c.id); }}>
                          <p className="font-medium">{c.name}</p>
                          {c.cpf && <p className="text-xs text-muted-foreground">{c.cpf}</p>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {formClient && (
                  <p className="text-xs text-success flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Cliente: {formClient.name}
                  </p>
                )}
              </div>

              {/* Produtos */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-normal text-muted-foreground flex items-center gap-1">
                    <PackagePlus className="w-3.5 h-3.5" /> Adicionar Produto
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                    <input type="checkbox" className="h-3.5 w-3.5 accent-primary" checked={allowOutOfStock}
                      onChange={e => { setAllowOutOfStock(e.target.checked); localStorage.setItem('allow_out_of_stock_sales', String(e.target.checked)); }} />
                    Permitir sem estoque
                  </label>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <Input
                    ref={productSearchRef}
                    className="h-9 pl-8 text-sm"
                    placeholder="Buscar por nome ou código de barras..."
                    value={productQuery}
                    onChange={e => { setProductQuery(e.target.value); searchProducts(e.target.value); }}
                  />
                  {productResults.length > 0 && (
                    <div className="absolute z-20 top-full left-0 right-0 bg-popover border rounded-md shadow-md mt-1 max-h-48 overflow-y-auto">
                      {productResults.map(p => (
                        <button key={p.id}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors flex justify-between items-center gap-2"
                          onMouseDown={e => { e.preventDefault(); addItem(p); }}>
                          <span className="min-w-0 flex-1">
                            <span className="font-medium truncate block">{p.name}</span>
                            <span className="text-xs text-muted-foreground">Estoque: {p.stock_quantity}</span>
                          </span>
                          <span className="flex items-center gap-2 shrink-0">
                            {p.stock_quantity <= 0 && <span className="text-xs text-destructive font-medium">Sem estoque</span>}
                            <span className="text-xs text-muted-foreground">R$ {(Number(p.price) || 0).toFixed(2)}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Cart Items */}
              {formItems.length > 0 && (
                <div className="border rounded-md overflow-hidden">
                  <div className="bg-muted/50 px-3 py-1.5 text-xs font-medium text-muted-foreground flex justify-between">
                    <span>{formItems.length} produto{formItems.length !== 1 ? 's' : ''}</span>
                    <span>Total: R$ {(Number(formTotal) || 0).toFixed(2)}</span>
                  </div>
                  <div className="divide-y max-h-52 overflow-y-auto">
                    {formItems.map(item => (
                      <div key={item.product_id} className="px-3 py-2 flex items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{item.product?.name}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                            R$ {(Number(item.unit_price) || 0).toFixed(2)} / un
                            {item.product?.stock_quantity !== undefined && item.product.stock_quantity <= 0 && (
                              <Badge variant="destructive" className="text-xs px-1 py-0 gap-0.5"><AlertTriangle className="w-2.5 h-2.5" />Sem Estoque</Badge>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button variant="ghost" size="icon" className="h-6 w-6"
                            onClick={() => changeQty(item.product_id, -1)}>
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="text-sm w-6 text-center tabular-nums">{item.quantity}</span>
                          <Button variant="ghost" size="icon" className="h-6 w-6"
                            onClick={() => changeQty(item.product_id, 1)}>
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                        <span className="text-sm font-medium tabular-nums w-16 text-right shrink-0">
                          R$ {(Number(item.total) || 0).toFixed(2)}
                        </span>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive shrink-0"
                          onClick={() => removeItem(item.product_id)}>
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Observações */}
              <div className="space-y-1.5">
                <label className="text-sm font-normal text-muted-foreground">Observações</label>
                <Textarea
                  className="text-sm resize-none"
                  rows={2}
                  placeholder="Ex: Cliente solicitou separar para retirada amanhã..."
                  value={formNotes}
                  onChange={e => setFormNotes(e.target.value)}
                />
              </div>

              {/* Endereço de entrega */}
              <div className="space-y-2 border rounded-md p-3 bg-muted/20">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="ps-teleentrega"
                    className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
                    checked={formTeleentrega}
                    onChange={e => {
                      setFormTeleentrega(e.target.checked);
                      if (!e.target.checked) { setFormShowNewAddress(false); setFormDeliveryAddress(''); setFormSelectedAddressId(''); }
                    }}
                  />
                  <label htmlFor="ps-teleentrega" className="text-sm font-medium flex items-center gap-1.5 cursor-pointer">
                    <Truck className="w-4 h-4 text-primary" /> Tele-entrega
                  </label>
                </div>

                {/* Endereços cadastrados do cliente */}
                {formClient && formClientAddresses.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Endereços cadastrados:
                    </p>
                    {formClientAddresses.map(addr => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setFormSelectedAddressId(addr.id);
                          setFormDeliveryAddress(formatAddress(addr));
                          setFormShowNewAddress(false);
                          if (!formTeleentrega) setFormTeleentrega(true);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-md border text-xs flex items-start gap-2 transition-colors ${
                          formSelectedAddressId === addr.id
                            ? 'border-primary bg-primary/5 text-foreground'
                            : 'border-border hover:bg-muted'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" />
                        <span className="flex-1 text-pretty">
                          <span className="font-medium">{addr.label}</span>
                          {addr.is_default && <span className="ml-1 text-muted-foreground">(padrão)</span>}
                          <br />{formatAddress(addr)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Campo manual quando não tem cliente ou não tem endereços */}
                {(!formClient || formClientAddresses.length === 0) && !formShowNewAddress && (
                  <Textarea
                    placeholder="Endereço completo de entrega (opcional)..."
                    className="text-xs min-h-[56px] resize-none"
                    value={formDeliveryAddress}
                    onChange={e => {
                      setFormDeliveryAddress(e.target.value);
                      if (e.target.value && !formTeleentrega) setFormTeleentrega(true);
                    }}
                  />
                )}

                {/* Botão novo endereço */}
                {!formShowNewAddress && (
                  <button
                    type="button"
                    onClick={() => setFormShowNewAddress(true)}
                    className="w-full flex items-center justify-center gap-1.5 text-xs border border-dashed rounded-md px-3 py-1.5 text-muted-foreground hover:bg-muted transition-colors"
                  >
                    <Home className="w-3.5 h-3.5" />
                    {formClient ? 'Novo cadastro de endereço' : 'Inserir endereço manualmente'}
                  </button>
                )}

                {/* Formulário de novo endereço inline */}
                {formShowNewAddress && (
                  <div className="border rounded-md p-2.5 space-y-2 bg-background">
                    <p className="text-xs font-medium flex items-center gap-1">
                      <Home className="w-3.5 h-3.5 text-primary" />
                      {formClient ? 'Novo endereço para o cliente' : 'Endereço de entrega'}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="col-span-2">
                        <Input placeholder="Rua / Av. *" className="h-7 text-xs"
                          value={formNewAddr.street}
                          onChange={e => setFormNewAddr(p => ({ ...p, street: e.target.value }))} />
                      </div>
                      <Input placeholder="Número" className="h-7 text-xs"
                        value={formNewAddr.number}
                        onChange={e => setFormNewAddr(p => ({ ...p, number: e.target.value }))} />
                      <Input placeholder="Complemento" className="h-7 text-xs"
                        value={formNewAddr.complement}
                        onChange={e => setFormNewAddr(p => ({ ...p, complement: e.target.value }))} />
                      <Input placeholder="Bairro" className="h-7 text-xs"
                        value={formNewAddr.neighborhood}
                        onChange={e => setFormNewAddr(p => ({ ...p, neighborhood: e.target.value }))} />
                      <Input placeholder="CEP" className="h-7 text-xs"
                        value={formNewAddr.zip_code}
                        onChange={e => setFormNewAddr(p => ({ ...p, zip_code: e.target.value }))} />
                      <Input placeholder="Cidade" className="h-7 text-xs"
                        value={formNewAddr.city}
                        onChange={e => setFormNewAddr(p => ({ ...p, city: e.target.value }))} />
                      <Input placeholder="Estado (UF)" className="h-7 text-xs"
                        value={formNewAddr.state}
                        onChange={e => setFormNewAddr(p => ({ ...p, state: e.target.value }))} />
                    </div>
                    <div className="flex gap-1.5">
                      {formClient ? (
                        <Button size="sm" className="h-7 text-xs flex-1" onClick={saveFormNewAddress}>
                          Salvar endereço
                        </Button>
                      ) : (
                        <Button size="sm" className="h-7 text-xs flex-1" onClick={() => {
                          const addr = [formNewAddr.street, formNewAddr.number, formNewAddr.complement, formNewAddr.neighborhood, formNewAddr.city, formNewAddr.state, formNewAddr.zip_code].filter(Boolean).join(', ');
                          setFormDeliveryAddress(addr);
                          if (addr && !formTeleentrega) setFormTeleentrega(true);
                          setFormShowNewAddress(false);
                        }}>
                          Usar endereço
                        </Button>
                      )}
                      <Button variant="outline" size="sm" className="h-7 text-xs"
                        onClick={() => setFormShowNewAddress(false)}>
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}

                {/* Resumo do endereço selecionado */}
                {formDeliveryAddress && !formShowNewAddress && (
                  <div className="flex items-start gap-1.5 bg-primary/5 border border-primary/20 rounded px-2 py-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                    <p className="text-xs text-foreground flex-1 text-pretty">{formDeliveryAddress}</p>
                    <button type="button" onClick={() => { setFormDeliveryAddress(''); setFormSelectedAddressId(''); }}>
                      <X className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                )}
              </div>

              {formItems.length > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-sm font-semibold bg-muted/40 rounded-md px-3 py-2">
                    <span>Total da pré-venda</span>
                    <span>R$ {(Number(formTotal) || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground px-3">
                    <span>Tributos estimados (CBS {formTaxTotals.cbs.toFixed(2)} · IBS {formTaxTotals.ibs.toFixed(2)} · IS {formTaxTotals.is.toFixed(2)})</span>
                    <span>R$ {(formTaxTotals.cbs + formTaxTotals.ibs + formTaxTotals.is).toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowFormDialog(false)}>Cancelar</Button>
              <Button className="gap-1" disabled={saving || formItems.length === 0} onClick={savePreSale}>
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {editingId ? 'Salvar Alterações' : 'Criar Pré-Venda'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
