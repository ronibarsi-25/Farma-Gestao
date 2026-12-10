// Remover import useCallback não usado
import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { resolveCommissionPercent, commissionValue } from '@/lib/commissions';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Search, Plus, Trash2, ShoppingCart, User, CreditCard,
  Barcode, Minus, Printer, CheckCircle, AlertTriangle,
  Truck, PlusCircle, X, MapPin, Home, ShoppingBag
} from 'lucide-react';
import type { Product, Client, CartItem } from '@/types';
import CupomFiscal from '@/components/pdv/CupomFiscal';
import { calcItemTax, loadTaxSettings, summarizeTaxes, DEFAULT_TAX_SETTINGS, type TaxSettings } from '@/lib/tax';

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

type PaymentMethodType =
  | 'dinheiro' | 'cartao_credito' | 'cartao_debito' | 'pix'
  | 'crediario' | 'convenio' | 'farmacia_popular' | 'epharma'
  | 'cashback' | 'pontos';

const PAYMENT_OPTIONS: { value: PaymentMethodType; label: string }[] = [
  { value: 'dinheiro', label: 'Dinheiro' },
  { value: 'cartao_debito', label: 'Cartão de Débito' },
  { value: 'cartao_credito', label: 'Cartão de Crédito' },
  { value: 'pix', label: 'PIX' },
  { value: 'crediario', label: 'Crediário' },
  { value: 'convenio', label: 'Convênio' },
  { value: 'farmacia_popular', label: 'Farmácia Popular' },
  { value: 'epharma', label: 'Epharma' },
  { value: 'cashback', label: 'Cashback' },
  { value: 'pontos', label: 'Pontos de Fidelidade' },
];

interface PaymentSplit {
  method: PaymentMethodType;
  amount: number;
  installments: number;
}

const needsCrediario = (splits: PaymentSplit[]) =>
  splits.some(s => s.method === 'crediario');

export default function PDVPage() {
  const { profile, user } = useAuth();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [client, setClient] = useState<Client | null>(null);
  const [clientQuery, setClientQuery] = useState('');
  const [clientResults, setClientResults] = useState<Client[]>([]);
  const [discount, setDiscount] = useState(0);
  const [cashbackUse, setCashbackUse] = useState(0);
  const [pointsUse, setPointsUse] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [lastSale, setLastSale] = useState<string | null>(null);
  const [prescriptionId, setPrescriptionId] = useState('');
  const [preSaleId, setPreSaleId] = useState<string | null>(null);
  // Caixa aberto
  const [cashRegisterId, setCashRegisterId] = useState<string | null>(null);
  const [cashRegisterOpen, setCashRegisterOpen] = useState(false);
  // Multiple payment splits
  const [splits, setSplits] = useState<PaymentSplit[]>([
    { method: 'dinheiro', amount: 0, installments: 1 }
  ]);
  const [newSplitMethod, setNewSplitMethod] = useState<PaymentMethodType>('cartao_debito');
  // Crediário fields
  const [crediarioInstallments, setCrediarioInstallments] = useState(3);
  // Tele-entrega
  const [teleentrega, setTeleentrega] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  // Endereços do cliente
  const [clientAddresses, setClientAddresses] = useState<ClientAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: 'Casa', street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zip_code: '' });
  const searchRef = useRef<HTMLInputElement>(null);

  // Cupom fiscal modal
  const [receiptOpen, setReceiptOpen] = useState(false);
  interface ReceiptSnapshot {
    saleNumber: string;
    saleDate: Date;
    items: CartItem[];
    splits: PaymentSplit[];
    subtotal: number;
    discount: number;
    total: number;
    change: number;
    clientName?: string | null;
    clientCpf?: string | null;
    taxes: { cbs: number; ibs: number; is: number };
    taxYear: number;
  }
  const [receipt, setReceipt] = useState<ReceiptSnapshot | null>(null);
  const [taxSettings, setTaxSettings] = useState<TaxSettings>(DEFAULT_TAX_SETTINGS);

  useEffect(() => { searchRef.current?.focus(); }, []);
  useEffect(() => { loadTaxSettings().then(setTaxSettings); }, []);

  // Verificar se caixa está aberto
  useEffect(() => {
    if (!user) return;
    supabase.from('cash_registers')
      .select('id')
      .eq('operator_id', user.id)
      .eq('status', 'open')
      .maybeSingle()
      .then(({ data }) => {
        setCashRegisterId(data?.id || null);
        setCashRegisterOpen(!!data);
      });
  }, [user]);

  // Carregar pré-venda se vier do PreVendasPage
  useEffect(() => {
    const state = location.state as {
      preSaleId?: string;
      preSaleItems?: CartItem[];
      preSaleClientId?: string | null;
    } | null;

    if (state?.preSaleItems && state.preSaleItems.length > 0) {
      // Montar cart a partir dos itens da pré-venda
      const loadedCart: CartItem[] = state.preSaleItems.map(i => ({
        product: i.product as CartItem['product'],
        quantity: i.quantity,
        unit_price: i.unit_price,
        discount: i.discount,
        total: i.total,
      }));
      setCart(loadedCart);
      setPreSaleId(state.preSaleId || null);

      // Carregar cliente se houver
      if (state.preSaleClientId) {
        supabase.from('clients').select('*').eq('id', state.preSaleClientId).maybeSingle()
          .then(({ data }) => {
            if (data) {
              setClient(data as Client);
              setClientQuery((data as Client).name);
            }
          });
      }

      toast.success('Pré-venda carregada no carrinho');
      // Limpar state para evitar reload acidental
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  const subtotal = cart.reduce((a, i) => a + i.total, 0);
  const totalDiscount = discount + cashbackUse + Math.floor(pointsUse / 100) * 5;
  const totalToPay = Math.max(0, subtotal - totalDiscount);

  // Keep first split in sync with totalToPay when only one split
  useEffect(() => {
    setSplits(prev => {
      if (prev.length === 1) return [{ ...prev[0], amount: totalToPay }];
      return prev;
    });
  }, [totalToPay]);

  const splitTotal = splits.reduce((a, s) => a + (s.amount || 0), 0);
  const remaining = Math.max(0, Math.round((totalToPay - splitTotal) * 100) / 100);
  const hasControlled = cart.some(i => i.product.is_controlled);
  const hasCrediario = needsCrediario(splits);

  const [allowOutOfStock, setAllowOutOfStock] = useState(() => localStorage.getItem('allow_out_of_stock_sales') !== 'false');
  const [groupPercents, setGroupPercents] = useState<Record<string, number>>({});

  useEffect(() => {
    supabase.from('product_groups').select('id, commission_percent').eq('is_active', true).then(({ data }) => {
      const map: Record<string, number> = {};
      (data || []).forEach((g: { id: string; commission_percent: number }) => { map[g.id] = Number(g.commission_percent) || 0; });
      setGroupPercents(map);
    });
  }, []);

  const searchProducts = async (q: string) => {
    if (!q.trim()) { setSearchResults([]); return; }
    const { data } = await supabase.from('products')
      .select('*').eq('is_active', true)
      .or(`name.ilike.%${q}%,barcode.ilike.%${q}%`)
      .order('name').limit(10);
    const rows = (data || []) as Product[];
    setSearchResults(allowOutOfStock ? rows : rows.filter(p => (Number(p.stock_quantity) || 0) > 0));
  };

  const searchClients = async (q: string) => {
    if (!q.trim()) { setClientResults([]); return; }
    const { data } = await supabase.from('clients')
      .select('*').eq('is_active', true)
      .or(`name.ilike.%${q}%,cpf.ilike.%${q}%,phone.ilike.%${q}%`).limit(5);
    setClientResults(data || []);
  };

  const loadClientAddresses = async (clientId: string) => {
    const { data } = await supabase.from('client_addresses')
      .select('*').eq('client_id', clientId).order('is_default', { ascending: false });
    const addrs = (data || []) as ClientAddress[];
    setClientAddresses(addrs);
    // Auto-selecionar endereço padrão
    const def = addrs.find(a => a.is_default) || addrs[0];
    if (def) {
      setSelectedAddressId(def.id);
      setDeliveryAddress(formatAddress(def));
    } else {
      setSelectedAddressId('');
      setDeliveryAddress('');
    }
  };

  const saveNewAddress = async () => {
    if (!client || !newAddr.street.trim()) { toast.error('Informe ao menos a rua'); return; }
    const { data, error } = await supabase.from('client_addresses').insert({
      client_id: client.id,
      ...newAddr,
      label: newAddr.label || 'Casa',
      is_default: clientAddresses.length === 0,
    }).select().maybeSingle();
    if (error) { toast.error('Erro ao salvar endereço'); return; }
    toast.success('Endereço salvo!');
    setShowNewAddress(false);
    setNewAddr({ label: 'Casa', street: '', number: '', complement: '', neighborhood: '', city: '', state: '', zip_code: '' });
    if (data) {
      const addr = data as ClientAddress;
      setClientAddresses(prev => [...prev, addr]);
      setSelectedAddressId(addr.id);
      setDeliveryAddress(formatAddress(addr));
    }
  };

  const addToCart = (product: Product) => {
    if (product.expiry_date && new Date(product.expiry_date) < new Date()) {
      toast.error('Produto vencido — não pode ser vendido'); return;
    }
    if (product.requires_prescription && !prescriptionId) {
      toast.warning('Este produto requer prescrição médica');
    }
    if (!allowOutOfStock && (Number(product.stock_quantity) || 0) <= 0) {
      toast.error('Produto sem estoque. Ative "Vender sem estoque" para incluir.');
      return;
    }
    setCart(prev => {
      const ex = prev.find(i => i.product.id === product.id);
      if (ex) {
        if (!allowOutOfStock && ex.quantity >= product.stock_quantity) { toast.error('Estoque insuficiente'); return prev; }
        const qty = ex.quantity + 1;
        return prev.map(i => i.product.id === product.id
          ? { ...i, quantity: qty, total: qty * i.unit_price - i.discount } : i);
      }
      return [...prev, { product, quantity: 1, unit_price: product.price, discount: 0, total: product.price }];
    });
    setQuery(''); setSearchResults([]); searchRef.current?.focus();
  };

  const updateQty = (id: string, delta: number) => {
    setCart(prev => prev.map(i => {
      if (i.product.id !== id) return i;
      const maxQty = allowOutOfStock ? Number.MAX_SAFE_INTEGER : i.product.stock_quantity;
      const qty = Math.max(1, Math.min(i.quantity + delta, maxQty));
      return { ...i, quantity: qty, total: qty * i.unit_price - i.discount };
    }));
  };

  const updateItemDiscount = (id: string, disc: number) => {
    setCart(prev => prev.map(i => {
      if (i.product.id !== id) return i;
      const d = Math.min(disc, i.quantity * i.unit_price);
      return { ...i, discount: d, total: i.quantity * i.unit_price - d };
    }));
  };

  const removeFromCart = (id: string) => setCart(prev => prev.filter(i => i.product.id !== id));

  const addSplit = () => {
    if (splits.some(s => s.method === newSplitMethod)) {
      toast.warning('Forma de pagamento já adicionada'); return;
    }
    setSplits(prev => [...prev, { method: newSplitMethod, amount: remaining, installments: 1 }]);
  };

  const updateSplit = (idx: number, field: keyof PaymentSplit, value: number | string) => {
    setSplits(prev => prev.map((s, i) => i === idx ? { ...s, [field]: value } : s));
  };

  const removeSplit = (idx: number) => {
    if (splits.length === 1) return;
    setSplits(prev => prev.filter((_, i) => i !== idx));
  };

  const formatDate = (d: Date) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

  const finalizeSale = async () => {
    if (!cashRegisterOpen) {
      toast.error('Caixa fechado! Abra o caixa antes de realizar vendas.', { action: { label: 'Ir para Caixa', onClick: () => window.location.href = '/caixa' } });
      return;
    }
    if (cart.length === 0) { toast.error('Carrinho vazio'); return; }
    if (hasControlled && !prescriptionId) { toast.error('Produtos controlados exigem prescrição médica'); return; }
    if (hasCrediario && !client) { toast.error('Crediário requer cliente identificado'); return; }
    if (teleentrega && !deliveryAddress.trim()) { toast.error('Informe o endereço de entrega'); return; }
    if (Math.round(remaining * 100) !== 0 && splits.length > 1) {
      toast.error(`Ainda faltam R$ ${(Number(remaining) || 0).toFixed(2)} a serem cobertos pelos pagamentos`); return;
    }
    setProcessing(true);
    try {
      const saleNumber = `VND-${formatDate(new Date())}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const primaryPayment = splits[0]?.method || 'dinheiro';
      const cashPaid = splits.find(s => s.method === 'dinheiro')?.amount || 0;
      const changeAmt = Math.max(0, cashPaid - totalToPay);

      const itemTaxes = cart.map(i => calcItemTax(i.total, i.product, taxSettings));
      const taxTotals = summarizeTaxes(itemTaxes);

      const { data: saleData, error: saleErr } = await supabase.from('sales').insert({
        sale_number: saleNumber,
        client_id: client?.id || null,
        seller_id: profile?.id || null,
        branch_id: profile?.branch_id || null,
        payment_method: primaryPayment,
        prescription_id: prescriptionId || null,
        subtotal, discount: totalDiscount, total: totalToPay,
        points_earned: client ? Math.floor(totalToPay) : 0,
        cashback_earned: client ? Math.round(totalToPay * 0.025 * 100) / 100 : 0,
        cashback_used: cashbackUse,
        points_used: pointsUse,
        status: 'concluida',
        delivery_requested: teleentrega,
        delivery_address: teleentrega ? deliveryAddress : null,
        change_amount: changeAmt,
        tax_regime_year: taxSettings.regimeYear,
        cbs_total: taxTotals.cbs,
        ibs_total: taxTotals.ibs,
        is_total: taxTotals.is,
      }).select('id, sale_number').maybeSingle();
      if (saleErr) throw saleErr;

      // Payment splits
      if (splits.length > 1 || splits[0]?.method !== 'dinheiro') {
        await supabase.from('payment_splits').insert(
          splits.map(s => ({
            sale_id: saleData!.id,
            method: s.method,
            amount: s.amount,
            installments: s.installments,
          }))
        );
      }

      // Comissões por item (grupo do produto > comissão do vendedor)
      const sellerPct = Number(profile?.commission_percent) || 0;
      const itemCommissions = cart.map(i => {
        const pct = resolveCommissionPercent(groupPercents[i.product.group_id || ''], sellerPct);
        return { pct, value: commissionValue(i.total, pct) };
      });
      const totalCommission = itemCommissions.reduce((a, c) => a + c.value, 0);
      const blendedPct = totalToPay > 0 ? Math.round((totalCommission / totalToPay) * 10000) / 100 : 0;

      // Sale items + stock
      await supabase.from('sale_items').insert(cart.map((i, idx) => ({
        sale_id: saleData!.id, product_id: i.product.id,
        quantity: i.quantity, unit_price: i.unit_price, discount: i.discount, total: i.total,
        is_controlled: i.product.is_controlled,
        commission_percent: itemCommissions[idx].pct,
        commission_value: itemCommissions[idx].value,
        tax_benefit: i.product.tax_benefit || 'integral',
        cclass_trib: i.product.cclass_trib || null,
        cbs_rate: itemTaxes[idx].cbsRate,
        cbs_value: itemTaxes[idx].cbsValue,
        ibs_rate: itemTaxes[idx].ibsRate,
        ibs_value: itemTaxes[idx].ibsValue,
        is_rate: itemTaxes[idx].isRate,
        is_value: itemTaxes[idx].isValue,
      })));

      if (profile?.id) {
        const now = new Date();
        await supabase.from('commissions').insert({
          seller_id: profile.id,
          sale_id: saleData!.id,
          sale_total: totalToPay,
          commission_percent: blendedPct,
          commission_value: totalCommission,
          period_month: now.getMonth() + 1,
          period_year: now.getFullYear(),
          branch_id: profile.branch_id || null,
        });
      }

      for (const item of cart) {
        await supabase.from('products')
          .update({ stock_quantity: item.product.stock_quantity - item.quantity })
          .eq('id', item.product.id);
        await supabase.from('stock_movements').insert({
          product_id: item.product.id, branch_id: profile?.branch_id || null,
          movement_type: 'saida', quantity: -item.quantity,
          reason: 'Venda PDV', reference_id: saleData!.id,
          reference_type: 'sale', created_by: profile?.id || null,
        });
      }

      // Crediário
      if (hasCrediario && client) {
        const crediarioAmt = splits.find(s => s.method === 'crediario')?.amount || totalToPay;
        const installmentVal = Math.round(crediarioAmt / crediarioInstallments * 100) / 100;
        const firstDue = new Date(); firstDue.setMonth(firstDue.getMonth() + 1);
        await supabase.from('credit_sales').insert({
          client_id: client.id, sale_id: saleData!.id,
          total_amount: crediarioAmt,
          installments: crediarioInstallments,
          installment_amount: installmentVal,
          paid_amount: 0,
          remaining_amount: crediarioAmt,
          due_date: firstDue.toISOString().split('T')[0],
          status: 'pendente',
          branch_id: profile?.branch_id || null,
        });
      }

      // Tele-entrega
      if (teleentrega) {
        await supabase.from('deliveries').insert({
          sale_id: saleData!.id, client_id: client?.id || null,
          address: deliveryAddress, status: 'pendente',
          branch_id: profile?.branch_id || null,
        });
      }

      // Client points/cashback update
      if (client) {
        const newPoints = client.points + Math.floor(totalToPay) - pointsUse;
        const newCashback = Math.max(0, client.cashback_balance - cashbackUse) + Math.round(totalToPay * 0.025 * 100) / 100;
        await supabase.from('clients').update({ points: newPoints, cashback_balance: newCashback }).eq('id', client.id);
      }

      // SNGPC
      const controlled = cart.filter(i => i.product.is_controlled);
      if (controlled.length > 0) {
        await supabase.from('sngpc_entries').insert(controlled.map(i => ({
          sale_id: saleData!.id, product_id: i.product.id,
          client_id: client?.id || null, prescription_id: prescriptionId || null,
          quantity: i.quantity, status: 'pendente', entry_type: 'saida',
          branch_id: profile?.branch_id || null,
        })));
      }

      // Invoice
      await supabase.from('invoices').insert({
        sale_id: saleData!.id, status: 'emitida',
        issued_at: new Date().toISOString(), branch_id: profile?.branch_id || null,
      });

      setLastSale(saleData!.sale_number);

      // Marcar pré-venda como finalizada (se veio de pré-venda)
      if (preSaleId) {
        await supabase.from('pre_sales').update({
          status: 'finalizada',
          finalized_sale_id: saleData!.id,
        }).eq('id', preSaleId);
        setPreSaleId(null);
      }

      // Snapshot for receipt BEFORE clearing state
      setReceipt({
        saleNumber: saleData!.sale_number,
        saleDate: new Date(),
        items: [...cart],
        splits: [...splits],
        subtotal,
        discount: totalDiscount,
        total: totalToPay,
        change: changeAmt,
        clientName: client?.name || null,
        clientCpf: client?.cpf || null,
        taxes: taxTotals,
        taxYear: taxSettings.regimeYear,
      });
      setReceiptOpen(true);
      setCart([]); setClient(null); setClientQuery('');
      setDiscount(0); setCashbackUse(0); setPointsUse(0);
      setPrescriptionId(''); setTeleentrega(false); setDeliveryAddress('');
      setClientAddresses([]); setSelectedAddressId(''); setShowNewAddress(false);
      setSplits([{ method: 'dinheiro', amount: 0, installments: 1 }]);
      toast.success(`Venda ${saleData!.sale_number} finalizada!${changeAmt > 0 ? ` Troco: R$ ${(Number(changeAmt) || 0).toFixed(2)}` : ''}`);
    } catch (e: unknown) {
      toast.error(`Erro ao finalizar: ${(e as Error).message}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold">PDV / Caixa</h1>
          {hasControlled && (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="w-3 h-3" /> Controlado
            </Badge>
          )}
        </div>

        {!cashRegisterOpen && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-destructive text-sm font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Caixa fechado — abra o caixa para realizar vendas.
            </div>
            <a href="/caixa" className="text-xs font-semibold text-destructive underline underline-offset-2 shrink-0">
              Abrir Caixa
            </a>
          </div>
        )}

        {lastSale && (
          <div className="bg-success/10 border border-success/30 rounded-lg p-3 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-success" />
            <span className="text-sm text-success">Última venda: <strong>{lastSale}</strong></span>
            <Button variant="ghost" size="sm" className="ml-auto h-7 gap-1 text-success hover:text-success/80" onClick={() => setReceiptOpen(true)}>
              <Printer className="w-3 h-3" /> Ver Cupom
            </Button>
          </div>
        )}

        {preSaleId && cart.length > 0 && (
          <div className="bg-primary/10 border border-primary/30 rounded-lg p-3 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-primary shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="text-sm text-primary font-medium">Pré-venda carregada</span>
              <span className="text-xs text-muted-foreground ml-2">
                {cart.length} produto{cart.length !== 1 ? 's' : ''} no carrinho
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 text-xs text-muted-foreground hover:text-destructive"
              onClick={() => { setCart([]); setPreSaleId(null); }}
            >
              <X className="w-3 h-3" /> Limpar
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* LEFT: Search + Cart */}
          <div className="col-span-1 md:col-span-2 space-y-4 min-w-0">
            {/* Product Search */}
            <Card>
              <CardContent className="p-3">
                <div className="relative">
                  <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    ref={searchRef}
                    placeholder="Código de barras ou nome do produto..."
                    className="pl-9"
                    value={query}
                    onChange={e => { setQuery(e.target.value); searchProducts(e.target.value); }}
                    onKeyDown={e => { if (e.key === 'Enter' && searchResults.length === 1) addToCart(searchResults[0]); }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 mt-2">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-3.5 w-3.5 accent-primary"
                      checked={allowOutOfStock}
                      onChange={e => {
                        setAllowOutOfStock(e.target.checked);
                        localStorage.setItem('allow_out_of_stock_sales', String(e.target.checked));
                      }}
                    />
                    Vender produtos sem estoque
                  </label>
                  {allowOutOfStock && <Badge variant="outline" className="text-xs text-warning border-warning">Modo sem estoque</Badge>}
                </div>
                {searchResults.length > 0 && (
                  <div className="mt-2 border rounded-md overflow-hidden">
                    {searchResults.map(p => (
                      <button key={p.id} onMouseDown={e => { e.preventDefault(); addToCart(p); }}
                        className="w-full flex items-center justify-between px-3 py-2.5 text-sm hover:bg-muted transition-colors border-b last:border-0 text-left">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium truncate">{p.name}</span>
                            {p.is_controlled && <Badge variant="destructive" className="text-xs px-1 py-0">Ctrl</Badge>}
                            {p.stock_quantity <= 0 && <Badge variant="destructive" className="text-xs px-1 py-0">Sem estoque</Badge>}
                            {p.stock_quantity > 0 && p.stock_quantity <= p.min_stock && <Badge variant="outline" className="text-xs px-1 py-0 text-warning border-warning">Baixo</Badge>}
                          </div>
                          <span className="text-xs text-muted-foreground">Estoque: {p.stock_quantity}</span>
                        </div>
                        <span className="font-bold text-primary ml-3 shrink-0">R$ {(Number(p.price) || 0).toFixed(2)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cart */}
            <Card>
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm">Carrinho ({cart.length} item{cart.length !== 1 ? 's' : ''})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {cart.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Nenhum produto adicionado</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted text-muted-foreground text-xs">
                          <th className="px-4 py-2 text-left whitespace-nowrap">Produto</th>
                          <th className="px-4 py-2 text-center whitespace-nowrap">Qtd.</th>
                          <th className="px-3 py-2 text-right whitespace-nowrap">Preço</th>
                          <th className="px-3 py-2 text-right whitespace-nowrap">Desc. R$</th>
                          <th className="px-3 py-2 text-right whitespace-nowrap">Total</th>
                          <th className="px-2 py-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {cart.map(item => (
                          <tr key={item.product.id} className="border-t hover:bg-muted/50">
                            <td className="px-4 py-2">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span className="font-medium">{item.product.name}</span>
                                {item.product.is_controlled && <Badge variant="destructive" className="text-xs px-1 py-0">Ctrl</Badge>}
                                {item.product.stock_quantity <= 0 && <Badge variant="destructive" className="text-xs px-1 py-0">Sem Estoque</Badge>}
                              </div>
                            </td>
                            <td className="px-4 py-2">
                              <div className="flex items-center justify-center gap-1">
                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateQty(item.product.id, -1)}><Minus className="w-3 h-3" /></Button>
                                <span className="w-6 text-center font-medium tabular-nums">{item.quantity}</span>
                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateQty(item.product.id, 1)}><Plus className="w-3 h-3" /></Button>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">R$ {(Number(item.unit_price) || 0).toFixed(2)}</td>
                            <td className="px-3 py-2">
                              <Input type="number" min={0} value={item.discount}
                                onChange={e => updateItemDiscount(item.product.id, Number(e.target.value))}
                                className="h-7 w-20 text-xs text-right ml-auto" />
                            </td>
                            <td className="px-3 py-2 text-right font-medium tabular-nums">R$ {(Number(item.total) || 0).toFixed(2)}</td>
                            <td className="px-2 py-2">
                              <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => removeFromCart(item.product.id)}>
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT: Client + Payment + Totals */}
          <div className="col-span-1 space-y-3 min-w-0">
            {/* Client */}
            <Card>
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <User className="w-4 h-4 text-primary" />
                  <span>Cliente</span>
                </div>
                {client ? (
                  <div className="bg-muted rounded p-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{client.name}</span>
                      <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => { setClient(null); setCashbackUse(0); setPointsUse(0); setClientAddresses([]); setSelectedAddressId(''); setDeliveryAddress(''); }}>
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                    <div className="text-muted-foreground mt-0.5 space-y-0.5">
                      <div>Pontos: <strong>{client.points}</strong> · Cashback: <strong>R$ {(Number(client.cashback_balance) || 0).toFixed(2)}</strong></div>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input placeholder="Nome, CPF ou telefone" className="pl-8 h-8 text-xs"
                      value={clientQuery}
                      onChange={e => { setClientQuery(e.target.value); searchClients(e.target.value); }} />
                  </div>
                )}
                {clientResults.length > 0 && !client && (
                  <div className="border rounded text-xs overflow-hidden">
                    {clientResults.map(c => (
                      <button key={c.id} onMouseDown={e => { e.preventDefault(); setClient(c); setClientResults([]); setClientQuery(''); loadClientAddresses(c.id); }}
                        className="w-full px-2 py-1.5 text-left hover:bg-muted border-b last:border-0">
                        <span className="font-medium">{c.name}</span>
                        <span className="text-muted-foreground ml-2">{c.cpf}</span>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Prescription for controlled */}
            {hasControlled && (
              <Card className="border-destructive/40">
                <CardContent className="p-3 space-y-1.5">
                  <Label className="text-xs text-destructive flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> ID da Prescrição *
                  </Label>
                  <Input placeholder="ID da prescrição" className="h-8 text-xs"
                    value={prescriptionId} onChange={e => setPrescriptionId(e.target.value)} />
                </CardContent>
              </Card>
            )}

            {/* Discounts */}
            <Card>
              <CardContent className="p-3 space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Descontos</p>
                <div className="space-y-1">
                  <Label className="text-xs">Desconto geral (R$)</Label>
                  <Input type="number" min={0} className="h-8 text-xs" value={discount}
                    onChange={e => setDiscount(Number(e.target.value))} />
                </div>
                {client && client.cashback_balance > 0 && (
                  <div className="space-y-1">
                    <Label className="text-xs">Usar Cashback (disponível: R$ {(Number(client.cashback_balance) || 0).toFixed(2)})</Label>
                    <Input type="number" min={0} max={client.cashback_balance} className="h-8 text-xs" value={cashbackUse}
                      onChange={e => setCashbackUse(Math.min(Number(e.target.value), client!.cashback_balance))} />
                  </div>
                )}
                {client && client.points > 0 && (
                  <div className="space-y-1">
                    <Label className="text-xs">Usar Pontos (100pts = R$5, disponível: {client.points})</Label>
                    <Input type="number" min={0} max={client.points} step={100} className="h-8 text-xs" value={pointsUse}
                      onChange={e => setPointsUse(Math.min(Number(e.target.value), client!.points))} />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Splits */}
            <Card>
              <CardContent className="p-3 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <CreditCard className="w-4 h-4 text-primary" />
                  <span>Formas de Pagamento</span>
                </div>

                {splits.map((s, idx) => (
                  <div key={idx} className="border rounded p-2 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <Select value={s.method} onValueChange={v => updateSplit(idx, 'method', v)}>
                        <SelectTrigger className="h-7 text-xs flex-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PAYMENT_OPTIONS.map(o => (
                            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {splits.length > 1 && (
                        <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-destructive"
                          onClick={() => removeSplit(idx)}>
                          <X className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1 space-y-0.5">
                        <Label className="text-xs">Valor (R$)</Label>
                        <Input type="number" min={0} value={s.amount} className="h-7 text-xs"
                          onChange={e => updateSplit(idx, 'amount', Number(e.target.value))} />
                      </div>
                      {s.method === 'cartao_credito' && (
                        <div className="w-20 space-y-0.5">
                          <Label className="text-xs">Parcelas</Label>
                          <Input type="number" min={1} max={12} value={s.installments} className="h-7 text-xs"
                            onChange={e => updateSplit(idx, 'installments', Number(e.target.value))} />
                        </div>
                      )}
                    </div>
                    {s.method === 'dinheiro' && s.amount > totalToPay && (
                      <p className="text-success font-medium">Troco: R$ {(Number(s.amount - totalToPay) || 0).toFixed(2)}</p>
                    )}
                  </div>
                ))}

                {/* Crediário config */}
                {hasCrediario && (
                  <div className="border border-primary/30 rounded p-2 space-y-1.5 text-xs bg-primary/5">
                    <p className="font-medium text-primary">Configuração do Crediário</p>
                    <div className="space-y-0.5">
                      <Label className="text-xs">Nº de parcelas</Label>
                      <Input type="number" min={1} max={24} value={crediarioInstallments} className="h-7 text-xs"
                        onChange={e => setCrediarioInstallments(Number(e.target.value))} />
                    </div>
                    {client && (
                      <p className="text-muted-foreground">
                        {crediarioInstallments}x de R$ {(Number((splits.find(s => s.method === 'crediario')?.amount || totalToPay) / crediarioInstallments) || 0).toFixed(2)}
                      </p>
                    )}
                  </div>
                )}

                {/* Add more payment */}
                {splits.length < PAYMENT_OPTIONS.length && (
                  <div className="flex gap-2">
                    <Select value={newSplitMethod} onValueChange={v => setNewSplitMethod(v as PaymentMethodType)}>
                      <SelectTrigger className="h-7 text-xs flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_OPTIONS.filter(o => !splits.find(s => s.method === o.value)).map(o => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="icon" className="h-7 w-7 shrink-0" onClick={addSplit}>
                      <PlusCircle className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}

                {splits.length > 1 && remaining > 0 && (
                  <p className="text-xs text-warning font-medium">⚠ Faltam R$ {(Number(remaining) || 0).toFixed(2)} a cobrir</p>
                )}
              </CardContent>
            </Card>

            {/* Endereço de entrega */}
            <Card>
              <CardContent className="p-3 space-y-2">
                {/* Cabeçalho */}
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Truck className="w-4 h-4 text-primary" />
                  <span>Tele-entrega</span>
                  <Checkbox id="teleentrega" checked={teleentrega} onCheckedChange={v => {
                    setTeleentrega(!!v);
                    if (!v) { setShowNewAddress(false); setDeliveryAddress(''); setSelectedAddressId(''); }
                    else if (client) { loadClientAddresses(client.id); }
                  }} className="ml-auto" />
                </div>

                {/* Endereços cadastrados do cliente — SEMPRE visíveis quando há cliente */}
                {client && clientAddresses.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Endereços do cliente:
                    </p>
                    {clientAddresses.map(addr => (
                      <button
                        key={addr.id}
                        onClick={() => {
                          setSelectedAddressId(addr.id);
                          setDeliveryAddress(formatAddress(addr));
                          setShowNewAddress(false);
                          setTeleentrega(true);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-md border text-xs flex items-start gap-2 transition-colors ${
                          selectedAddressId === addr.id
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

                {/* Campo manual quando não tem cliente ou não há endereços cadastrados */}
                {(!client || clientAddresses.length === 0) && !showNewAddress && (
                  <Textarea
                    placeholder="Endereço completo de entrega (opcional)..."
                    className="text-xs min-h-[56px] resize-none"
                    value={deliveryAddress}
                    onChange={e => {
                      setDeliveryAddress(e.target.value);
                      if (e.target.value && !teleentrega) setTeleentrega(true);
                    }}
                  />
                )}

                {/* Botão novo endereço */}
                {!showNewAddress && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-8 text-xs gap-1"
                    onClick={() => setShowNewAddress(true)}
                  >
                    <Home className="w-3.5 h-3.5" />
                    {client ? 'Novo cadastro de endereço' : 'Inserir endereço manualmente'}
                  </Button>
                )}

                {/* Formulário de novo endereço inline */}
                {showNewAddress && (
                  <div className="border rounded-md p-2.5 space-y-2 bg-muted/30">
                    <p className="text-xs font-medium flex items-center gap-1">
                      <Home className="w-3.5 h-3.5 text-primary" />
                      {client ? 'Novo endereço para o cliente' : 'Endereço de entrega'}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="col-span-2">
                        <Select value={newAddr.label} onValueChange={v => setNewAddr(p => ({ ...p, label: v }))}>
                          <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Casa">Casa</SelectItem>
                            <SelectItem value="Trabalho">Trabalho</SelectItem>
                            <SelectItem value="Outro">Outro</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2">
                        <Input
                          placeholder="Rua / Av. *"
                          className="h-7 text-xs"
                          value={newAddr.street}
                          onChange={e => setNewAddr(p => ({ ...p, street: e.target.value }))}
                        />
                      </div>
                      <Input placeholder="Número" className="h-7 text-xs" value={newAddr.number}
                        onChange={e => setNewAddr(p => ({ ...p, number: e.target.value }))} />
                      <Input placeholder="Complemento" className="h-7 text-xs" value={newAddr.complement}
                        onChange={e => setNewAddr(p => ({ ...p, complement: e.target.value }))} />
                      <Input placeholder="Bairro" className="h-7 text-xs" value={newAddr.neighborhood}
                        onChange={e => setNewAddr(p => ({ ...p, neighborhood: e.target.value }))} />
                      <Input placeholder="CEP" className="h-7 text-xs" value={newAddr.zip_code}
                        onChange={e => setNewAddr(p => ({ ...p, zip_code: e.target.value }))} />
                      <Input placeholder="Cidade" className="h-7 text-xs" value={newAddr.city}
                        onChange={e => setNewAddr(p => ({ ...p, city: e.target.value }))} />
                      <Input placeholder="Estado (UF)" className="h-7 text-xs" value={newAddr.state}
                        onChange={e => setNewAddr(p => ({ ...p, state: e.target.value }))} />
                    </div>
                    <div className="flex gap-1.5 pt-0.5">
                      {client ? (
                        <Button size="sm" className="h-7 text-xs flex-1" onClick={saveNewAddress}>
                          Salvar endereço
                        </Button>
                      ) : (
                        <Button size="sm" className="h-7 text-xs flex-1" onClick={() => {
                          const addr = [newAddr.street, newAddr.number, newAddr.complement, newAddr.neighborhood, newAddr.city, newAddr.state, newAddr.zip_code].filter(Boolean).join(', ');
                          setDeliveryAddress(addr);
                          if (addr) setTeleentrega(true);
                          setShowNewAddress(false);
                        }}>
                          Usar endereço
                        </Button>
                      )}
                      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setShowNewAddress(false)}>
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}

                {/* Resumo do endereço selecionado */}
                {deliveryAddress && !showNewAddress && (
                  <div className="flex items-start gap-1.5 bg-primary/5 border border-primary/20 rounded px-2 py-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                    <p className="text-xs text-foreground flex-1 text-pretty">{deliveryAddress}</p>
                    <button onClick={() => { setDeliveryAddress(''); setSelectedAddressId(''); setTeleentrega(false); }}>
                      <X className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Totals */}
            <Card>
              <CardContent className="p-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span><span className="tabular-nums">R$ {(Number(subtotal) || 0).toFixed(2)}</span>
                </div>
                {totalDiscount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Desconto</span><span className="tabular-nums">- R$ {(Number(totalDiscount) || 0).toFixed(2)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-bold text-base">
                  <span>Total</span><span className="tabular-nums text-primary">R$ {(Number(totalToPay) || 0).toFixed(2)}</span>
                </div>
                {splitTotal > 0 && Math.abs(splitTotal - totalToPay) > 0.01 && (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Pago</span><span className="tabular-nums">R$ {(Number(splitTotal) || 0).toFixed(2)}</span>
                  </div>
                )}
                <Button className="w-full mt-2 h-12 text-base"
                  disabled={processing || cart.length === 0}
                  onClick={finalizeSale}>
                  {processing ? 'Processando...' : `Finalizar Venda · R$ ${(Number(totalToPay) || 0).toFixed(2)}`}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Cupom Fiscal Modal */}
      {receipt && (
        <CupomFiscal
          open={receiptOpen}
          onClose={() => setReceiptOpen(false)}
          saleNumber={receipt.saleNumber}
          saleDate={receipt.saleDate}
          items={receipt.items.map(i => ({
            name: i.product.name,
            quantity: i.quantity,
            unit_price: i.unit_price,
            discount: i.discount,
            total: i.total,
          }))}
          splits={receipt.splits}
          subtotal={receipt.subtotal}
          discount={receipt.discount}
          total={receipt.total}
          change={receipt.change}
          clientName={receipt.clientName}
          clientCpf={receipt.clientCpf}
          taxes={receipt.taxes}
          taxYear={receipt.taxYear}
        />
      )}
    </MainLayout>
  );
}
