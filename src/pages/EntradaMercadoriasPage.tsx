import { useEffect, useRef, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  PackagePlus, FileUp, FileText, History, Plus, Trash2,
  Search, RefreshCw, CheckCircle, XCircle, Building2,
  ChevronDown, ChevronUp, AlertTriangle, Save, Ban, Copy
} from 'lucide-react';
import type { Supplier, Product, StockEntry, StockEntryItem } from '@/types';

// ---------------------------------------------------------------------------
// Tipos auxiliares
// ---------------------------------------------------------------------------
interface EntryItemForm {
  _id: string; // chave local
  product_id: string;
  product_name: string;
  barcode: string;
  quantity: string;
  unit_cost: string;
  batch_number: string;
  expiry_date: string;
  matched?: Product | null; // produto encontrado no cadastro
}

const emptyItem = (): EntryItemForm => ({
  _id: crypto.randomUUID(),
  product_id: '',
  product_name: '',
  barcode: '',
  quantity: '1',
  unit_cost: '0',
  batch_number: '',
  expiry_date: '',
  matched: null,
});

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------
export default function EntradaMercadoriasPage() {
  const { profile } = useAuth();

  // Dados compartilhados
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [history, setHistory] = useState<StockEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Modal de detalhe do histórico
  const [detailEntry, setDetailEntry] = useState<StockEntry | null>(null);

  // Cancelamento de entrada
  const [cancelEntry, setCancelEntry] = useState<StockEntry | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Modal de cadastro rápido de fornecedor
  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false);
  const [supplierForm, setSupplierForm] = useState({ name: '', cnpj: '', phone: '', email: '', contact_name: '' });
  const [savingSupplier, setSavingSupplier] = useState(false);

  useEffect(() => {
    loadShared();
    loadHistory();
  }, []);

  const loadShared = async () => {
    const [{ data: sup }, { data: prod }] = await Promise.all([
      supabase.from('suppliers').select('id,name,cnpj,phone,email,contact_name').eq('is_active', true).order('name'),
      supabase.from('products').select('id,name,barcode,cost_price,stock_quantity').eq('is_active', true).order('name').limit(500),
    ]);
    setSuppliers((sup || []) as Supplier[]);
    setProducts((prod || []) as Product[]);
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    const { data } = await supabase
      .from('stock_entries')
      .select('*, supplier:suppliers(name)')
      .order('created_at', { ascending: false })
      .limit(60);
    setHistory((data || []) as StockEntry[]);
    setLoadingHistory(false);
  };

  const handleCancelEntry = async () => {
    if (!cancelEntry) return;
    setCancelling(true);
    const { error } = await supabase.rpc('cancel_stock_entry', { p_entry_id: cancelEntry.id });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`Entrada ${cancelEntry.entry_number} cancelada. Estoque estornado.`);
      setCancelEntry(null);
      loadHistory();
      loadShared();
    }
    setCancelling(false);
  };

  const saveSupplier = async () => {
    if (!supplierForm.name.trim()) { toast.error('Nome obrigatório'); return; }
    setSavingSupplier(true);
    const { data, error } = await supabase.from('suppliers')
      .insert({ ...supplierForm, cnpj: supplierForm.cnpj || null, phone: supplierForm.phone || null, email: supplierForm.email || null, contact_name: supplierForm.contact_name || null })
      .select('id,name,cnpj,phone,email,contact_name').maybeSingle();
    if (error) { toast.error(error.message); }
    else {
      toast.success('Fornecedor cadastrado!');
      setSuppliers(prev => [...prev, data as Supplier].sort((a, b) => a.name.localeCompare(b.name)));
      setSupplierDialogOpen(false);
      setSupplierForm({ name: '', cnpj: '', phone: '', email: '', contact_name: '' });
    }
    setSavingSupplier(false);
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-primary" />
            Entrada de Mercadorias
          </h1>
        </div>

        <Tabs defaultValue="avulsa">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="xml" className="gap-1.5">
              <FileUp className="w-3.5 h-3.5" /> Importar NF-e (XML)
            </TabsTrigger>
            <TabsTrigger value="pdf" className="gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Importar NF-e (PDF)
            </TabsTrigger>
            <TabsTrigger value="avulsa" className="gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Nota Avulsa
            </TabsTrigger>
            <TabsTrigger value="historico" className="gap-1.5">
              <History className="w-3.5 h-3.5" /> Histórico
            </TabsTrigger>
          </TabsList>

          {/* ── ABA XML ── */}
          <TabsContent value="xml" className="mt-4">
            <XmlEntryTab
              suppliers={suppliers}
              products={products}
              profile={profile}
              onSaved={() => { loadHistory(); loadShared(); }}
              onOpenSupplierDialog={() => setSupplierDialogOpen(true)}
            />
          </TabsContent>

          {/* ── ABA PDF ── */}
          <TabsContent value="pdf" className="mt-4">
            <PdfEntryTab
              suppliers={suppliers}
              products={products}
              profile={profile}
              onSaved={() => { loadHistory(); loadShared(); }}
              onOpenSupplierDialog={() => setSupplierDialogOpen(true)}
            />
          </TabsContent>

          {/* ── ABA AVULSA ── */}
          <TabsContent value="avulsa" className="mt-4">
            <AvulsaEntryTab
              suppliers={suppliers}
              products={products}
              profile={profile}
              onSaved={() => { loadHistory(); loadShared(); }}
              onOpenSupplierDialog={() => setSupplierDialogOpen(true)}
            />
          </TabsContent>

          {/* ── ABA HISTÓRICO ── */}
          <TabsContent value="historico" className="mt-4">
            <HistoryTab
              history={history}
              loading={loadingHistory}
              onRefresh={loadHistory}
              onDetail={setDetailEntry}
              onCancel={e => setCancelEntry(e)}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal: cadastro rápido de fornecedor */}
      <Dialog open={supplierDialogOpen} onOpenChange={setSupplierDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Building2 className="w-4 h-4" /> Cadastrar Fornecedor</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2 space-y-1"><Label>Nome *</Label><Input value={supplierForm.name} onChange={e => setSupplierForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>CNPJ</Label><Input value={supplierForm.cnpj} onChange={e => setSupplierForm(f => ({ ...f, cnpj: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Telefone</Label><Input value={supplierForm.phone} onChange={e => setSupplierForm(f => ({ ...f, phone: e.target.value }))} /></div>
            <div className="space-y-1"><Label>E-mail</Label><Input value={supplierForm.email} onChange={e => setSupplierForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Contato</Label><Input value={supplierForm.contact_name} onChange={e => setSupplierForm(f => ({ ...f, contact_name: e.target.value }))} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setSupplierDialogOpen(false)}>Cancelar</Button>
            <Button onClick={saveSupplier} disabled={savingSupplier}>
              {savingSupplier ? <><RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" />Salvando...</> : 'Cadastrar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal: detalhe do histórico */}
      {detailEntry && (
        <EntryDetailDialog entry={detailEntry} onClose={() => setDetailEntry(null)} onCancel={e => { setDetailEntry(null); setCancelEntry(e); }} />
      )}

      {/* AlertDialog: confirmar cancelamento */}
      <AlertDialog open={!!cancelEntry} onOpenChange={o => { if (!o) setCancelEntry(null); }}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Ban className="w-4 h-4" /> Cancelar Entrada
            </AlertDialogTitle>
            <AlertDialogDescription>
              A entrada <strong>{cancelEntry?.entry_number}</strong> será cancelada e as quantidades serão{' '}
              <strong>estornadas do estoque</strong>. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelling}
              onClick={handleCancelEntry}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {cancelling ? <><RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" />Cancelando...</> : 'Confirmar Cancelamento'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}

// ---------------------------------------------------------------------------
// Sub-componente: Cabeçalho da nota (fornecedor + dados NF)
// ---------------------------------------------------------------------------
interface NoteHeaderProps {
  suppliers: Supplier[];
  supplierId: string;
  onChangeSupplier: (v: string) => void;
  onOpenSupplierDialog: () => void;
  nfeNumber: string; nfeSeries: string; nfeKey: string; nfeDate: string;
  onChangeNfe: (field: string, v: string) => void;
  freight: string; discount: string;
  onChangeFreight: (v: string) => void;
  onChangeDiscount: (v: string) => void;
  notes: string; onChangeNotes: (v: string) => void;
  showNfeFields: boolean;
}

function NoteHeader({
  suppliers, supplierId, onChangeSupplier, onOpenSupplierDialog,
  nfeNumber, nfeSeries, nfeKey, nfeDate, onChangeNfe,
  freight, discount, onChangeFreight, onChangeDiscount,
  notes, onChangeNotes, showNfeFields,
}: NoteHeaderProps) {
  return (
    <Card>
      <CardHeader className="py-3 px-4 border-b">
        <CardTitle className="text-sm flex items-center gap-2"><Building2 className="w-3.5 h-3.5" /> Fornecedor e Dados da Nota</CardTitle>
      </CardHeader>
      <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Fornecedor */}
        <div className="md:col-span-2 space-y-1">
          <Label>Fornecedor</Label>
          <div className="flex gap-2">
            <Select value={supplierId} onValueChange={onChangeSupplier}>
              <SelectTrigger className="flex-1"><SelectValue placeholder="Selecione o fornecedor..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="avulso">— Fornecedor avulso (sem cadastro) —</SelectItem>
                {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}{s.cnpj ? ` · ${s.cnpj}` : ''}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button type="button" variant="outline" size="icon" className="shrink-0" onClick={onOpenSupplierDialog} title="Cadastrar novo fornecedor">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Campos NF */}
        {showNfeFields && (
          <>
            <div className="space-y-1"><Label>Número NF</Label><Input value={nfeNumber} onChange={e => onChangeNfe('nfe_number', e.target.value)} /></div>
            <div className="space-y-1"><Label>Série</Label><Input value={nfeSeries} onChange={e => onChangeNfe('nfe_series', e.target.value)} /></div>
            <div className="md:col-span-2 space-y-1"><Label>Chave de Acesso (44 dígitos)</Label><Input value={nfeKey} onChange={e => onChangeNfe('nfe_key', e.target.value)} maxLength={44} /></div>
            <div className="space-y-1"><Label>Data de Emissão</Label><Input type="date" value={nfeDate} onChange={e => onChangeNfe('nfe_date', e.target.value)} /></div>
          </>
        )}

        {/* Frete e Desconto */}
        <div className="space-y-1"><Label>Frete (R$)</Label><Input type="number" min="0" step="0.01" value={freight} onChange={e => onChangeFreight(e.target.value)} /></div>
        <div className="space-y-1"><Label>Desconto (R$)</Label><Input type="number" min="0" step="0.01" value={discount} onChange={e => onChangeDiscount(e.target.value)} /></div>

        {/* Observações */}
        <div className="md:col-span-2 space-y-1">
          <Label>Observações</Label>
          <Textarea rows={2} value={notes} onChange={e => onChangeNotes(e.target.value)} />
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Sub-componente: Linha de item  (com suporte a múltiplos lotes)
// ---------------------------------------------------------------------------
interface ItemRowProps {
  item: EntryItemForm;
  products: Product[];
  index: number;
  onChange: (id: string, field: keyof EntryItemForm, value: string) => void;
  onRemove: (id: string) => void;
  onMatchProduct: (id: string, prod: Product | null) => void;
  onDuplicate: (id: string) => void; // clona linha para novo lote do mesmo produto
}

function ItemRow({ item, products, index, onChange, onRemove, onMatchProduct, onDuplicate }: ItemRowProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(searchQ.toLowerCase()) ||
    (p.barcode && p.barcode.includes(searchQ))
  ).slice(0, 12);

  const selectProduct = (p: Product) => {
    onChange(item._id, 'product_id', p.id);
    onChange(item._id, 'product_name', p.name);
    onChange(item._id, 'barcode', p.barcode || '');
    onChange(item._id, 'unit_cost', String(p.cost_price ?? 0));
    onMatchProduct(item._id, p);
    setSearchOpen(false);
    setSearchQ('');
  };

  const clearProduct = () => {
    onChange(item._id, 'product_id', '');
    onChange(item._id, 'product_name', '');
    onMatchProduct(item._id, null);
  };

  const total = (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_cost) || 0);

  return (
    <Card className="relative border-l-2 border-l-border hover:border-l-primary/40 transition-colors">
      <CardContent className="p-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
          {/* Índice */}
          <div className="hidden md:flex items-center justify-center w-6 h-6 rounded-full bg-muted text-muted-foreground text-xs font-medium mt-6 md:col-span-1 shrink-0">
            {index + 1}
          </div>

          {/* Produto */}
          <div className="md:col-span-3 space-y-1">
            <Label className="text-xs">Produto</Label>
            {item.product_id ? (
              <div className="flex items-center gap-1.5 border rounded px-2 py-1.5 bg-muted/40">
                <span className="text-sm flex-1 min-w-0 truncate">{item.product_name}</span>
                <button onClick={clearProduct} className="shrink-0 text-muted-foreground hover:text-destructive"><XCircle className="w-3.5 h-3.5" /></button>
              </div>
            ) : (
              <div className="relative">
                <div className="flex gap-1">
                  <Input
                    placeholder="Nome (avulso)"
                    value={item.product_name}
                    onChange={e => onChange(item._id, 'product_name', e.target.value)}
                    className="flex-1 text-sm"
                  />
                  <Button type="button" variant="outline" size="icon" className="shrink-0 h-9 w-9" onClick={() => setSearchOpen(o => !o)}>
                    <Search className="w-3.5 h-3.5" />
                  </Button>
                </div>
                {searchOpen && (
                  <div className="absolute z-50 top-10 left-0 right-0 bg-popover border rounded-md shadow-lg">
                    <div className="p-2 border-b">
                      <Input autoFocus placeholder="Buscar produto..." value={searchQ} onChange={e => setSearchQ(e.target.value)} className="h-7 text-xs" />
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      {filtered.length === 0
                        ? <p className="px-3 py-2 text-xs text-muted-foreground">Nenhum resultado</p>
                        : filtered.map(p => (
                          <button key={p.id} className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted flex justify-between gap-2" onClick={() => selectProduct(p)}>
                            <span className="truncate">{p.name}</span>
                            {p.barcode && <span className="text-muted-foreground shrink-0">{p.barcode}</span>}
                          </button>
                        ))
                      }
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cód. Barras */}
          <div className="md:col-span-2 space-y-1">
            <Label className="text-xs">Cód. Barras</Label>
            <Input className="text-sm" value={item.barcode} onChange={e => onChange(item._id, 'barcode', e.target.value)} />
          </div>

          {/* Qtd */}
          <div className="md:col-span-1 space-y-1">
            <Label className="text-xs">Qtd</Label>
            <Input type="number" min="0.001" step="1" className="text-sm" value={item.quantity} onChange={e => onChange(item._id, 'quantity', e.target.value)} />
          </div>

          {/* Custo Unit. */}
          <div className="md:col-span-1 space-y-1">
            <Label className="text-xs">Custo Unit.</Label>
            <Input type="number" min="0" step="0.01" className="text-sm" value={item.unit_cost} onChange={e => onChange(item._id, 'unit_cost', e.target.value)} />
          </div>

          {/* Lote */}
          <div className="md:col-span-1 space-y-1">
            <Label className="text-xs">Lote</Label>
            <Input className="text-sm" placeholder="ex: L001" value={item.batch_number} onChange={e => onChange(item._id, 'batch_number', e.target.value)} />
          </div>

          {/* Validade */}
          <div className="md:col-span-1 space-y-1">
            <Label className="text-xs">Validade</Label>
            <Input type="date" className="text-sm" value={item.expiry_date} onChange={e => onChange(item._id, 'expiry_date', e.target.value)} />
          </div>

          {/* Total + Ações */}
          <div className="md:col-span-2 space-y-1 flex flex-col items-end gap-1">
            <Label className="text-xs">Total</Label>
            <span className="text-sm font-semibold text-primary pt-0.5">
              R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
            <div className="flex gap-1 mt-0.5">
              {/* Duplicar para novo lote do mesmo produto */}
              <button
                title="Duplicar linha (novo lote)"
                onClick={() => onDuplicate(item._id)}
                className="text-muted-foreground hover:text-primary"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                title="Remover item"
                onClick={() => onRemove(item._id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Hook: estado de uma entrada manual
// ---------------------------------------------------------------------------
function useEntryForm() {
  const [supplierId, setSupplierId] = useState('');
  const [nfeNumber, setNfeNumber] = useState('');
  const [nfeSeries, setNfeSeries] = useState('');
  const [nfeKey, setNfeKey] = useState('');
  const [nfeDate, setNfeDate] = useState('');
  const [freight, setFreight] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<EntryItemForm[]>([emptyItem()]);
  const [saving, setSaving] = useState(false);

  const changeItem = (id: string, field: keyof EntryItemForm, value: string) =>
    setItems(prev => prev.map(it => it._id === id ? { ...it, [field]: value } : it));
  const matchProduct = (id: string, prod: Product | null) =>
    setItems(prev => prev.map(it => it._id === id ? { ...it, matched: prod } : it));
  const addItem = () => setItems(prev => [...prev, emptyItem()]);
  const removeItem = (id: string) => setItems(prev => prev.filter(it => it._id !== id));
  // Duplica linha para registrar o mesmo produto com lote/validade diferente
  const duplicateItem = (id: string) =>
    setItems(prev => {
      const idx = prev.findIndex(it => it._id === id);
      if (idx === -1) return prev;
      const src = prev[idx];
      const copy: EntryItemForm = { ...src, _id: crypto.randomUUID(), batch_number: '', expiry_date: '', quantity: '1' };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });

  const handleNfeChange = (field: string, v: string) => {
    if (field === 'nfe_number') setNfeNumber(v);
    else if (field === 'nfe_series') setNfeSeries(v);
    else if (field === 'nfe_key') setNfeKey(v);
    else if (field === 'nfe_date') setNfeDate(v);
  };

  const subtotal = items.reduce((a, it) => a + (parseFloat(it.quantity)||0)*(parseFloat(it.unit_cost)||0), 0);
  const total = subtotal + (parseFloat(freight)||0) - (parseFloat(discount)||0);

  const reset = () => {
    setSupplierId(''); setNfeNumber(''); setNfeSeries(''); setNfeKey(''); setNfeDate('');
    setFreight('0'); setDiscount('0'); setNotes('');
    setItems([emptyItem()]);
  };

  return {
    supplierId, setSupplierId,
    nfeNumber, nfeSeries, nfeKey, nfeDate, handleNfeChange,
    freight, setFreight, discount, setDiscount,
    notes, setNotes,
    items, setItems, changeItem, matchProduct, addItem, removeItem, duplicateItem,
    saving, setSaving,
    subtotal, total,
    reset,
  };
}

// ---------------------------------------------------------------------------
// Aba: Nota Avulsa
// ---------------------------------------------------------------------------
interface AvulsaEntryTabProps {
  suppliers: Supplier[];
  products: Product[];
  profile: { id?: string; branch_id?: string } | null;
  onSaved: () => void;
  onOpenSupplierDialog: () => void;
}

function AvulsaEntryTab({ suppliers, products, profile, onSaved, onOpenSupplierDialog }: AvulsaEntryTabProps) {
  const f = useEntryForm();

  const save = async (confirm: boolean) => {
    const validItems = f.items.filter(it => it.product_name.trim() || it.product_id);
    if (validItems.length === 0) { toast.error('Adicione ao menos um produto'); return; }
    f.setSaving(true);

    const payload = {
      entry_type: 'nota_avulsa' as const,
      supplier_id: f.supplierId && f.supplierId !== 'avulso' ? f.supplierId : null,
      subtotal: validItems.reduce((a, it) => a + (parseFloat(it.quantity)||0)*(parseFloat(it.unit_cost)||0), 0),
      discount: parseFloat(f.discount)||0,
      freight: parseFloat(f.freight)||0,
      total: f.total,
      notes: f.notes || null,
      branch_id: profile?.branch_id || null,
      status: 'rascunho' as const,
    };

    const { data: entry, error } = await supabase.from('stock_entries').insert(payload).select('id,entry_number').maybeSingle();
    if (error || !entry) { toast.error(error?.message || 'Erro ao salvar'); f.setSaving(false); return; }

    const itemsPayload = validItems.map(it => ({
      entry_id: entry.id,
      product_id: it.product_id || null,
      product_name: it.product_name || it.matched?.name || '',
      barcode: it.barcode || null,
      quantity: parseFloat(it.quantity)||1,
      unit_cost: parseFloat(it.unit_cost)||0,
      total: (parseFloat(it.quantity)||0)*(parseFloat(it.unit_cost)||0),
      batch_number: it.batch_number || null,
      expiry_date: it.expiry_date || null,
    }));
    const { error: itemErr } = await supabase.from('stock_entry_items').insert(itemsPayload);
    if (itemErr) { toast.error(itemErr.message); f.setSaving(false); return; }

    if (confirm) {
      const { error: confirmErr } = await supabase.rpc('confirm_stock_entry', { p_entry_id: entry.id });
      if (confirmErr) { toast.error(confirmErr.message); f.setSaving(false); return; }
      toast.success(`Entrada ${entry.entry_number} confirmada! Estoque atualizado.`);
    } else {
      toast.success(`Entrada ${entry.entry_number} salva como rascunho.`);
    }

    f.reset();
    onSaved();
    f.setSaving(false);
  };

  return (
    <div className="space-y-4">
      <NoteHeader
        suppliers={suppliers}
        supplierId={f.supplierId}
        onChangeSupplier={f.setSupplierId}
        onOpenSupplierDialog={onOpenSupplierDialog}
        nfeNumber={f.nfeNumber} nfeSeries={f.nfeSeries} nfeKey={f.nfeKey} nfeDate={f.nfeDate}
        onChangeNfe={f.handleNfeChange}
        freight={f.freight} discount={f.discount}
        onChangeFreight={f.setFreight} onChangeDiscount={f.setDiscount}
        notes={f.notes} onChangeNotes={f.setNotes}
        showNfeFields={true}
      />

      {/* Itens */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Itens da Nota</h3>
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={f.addItem}>
            <Plus className="w-3.5 h-3.5" /> Adicionar Item
          </Button>
        </div>
        {f.items.map((it, idx) => (
          <ItemRow
            key={it._id}
            item={it}
            products={products}
            index={idx}
            onChange={f.changeItem}
            onRemove={f.removeItem}
            onMatchProduct={f.matchProduct}
            onDuplicate={f.duplicateItem}
          />
        ))}
      </div>

      <TotalsFooter subtotal={f.subtotal} freight={parseFloat(f.freight)||0} discount={parseFloat(f.discount)||0} total={f.total} />

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={f.saving} onClick={() => save(false)} className="gap-1.5">
          <Save className="w-3.5 h-3.5" /> Salvar Rascunho
        </Button>
        <Button disabled={f.saving} onClick={() => save(true)} className="gap-1.5">
          {f.saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
          Confirmar e Atualizar Estoque
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Aba: NF-e XML
// ---------------------------------------------------------------------------
interface XmlEntryTabProps {
  suppliers: Supplier[];
  products: Product[];
  profile: { id?: string; branch_id?: string } | null;
  onSaved: () => void;
  onOpenSupplierDialog: () => void;
}

function XmlEntryTab({ suppliers, products, profile, onSaved, onOpenSupplierDialog }: XmlEntryTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [xmlParsed, setXmlParsed] = useState<{ header: Record<string, string>; items: EntryItemForm[] } | null>(null);
  const [parsing, setParsing] = useState(false);
  const f = useEntryForm();

  const parseXml = (xmlStr: string) => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(xmlStr, 'application/xml');
      const get = (tag: string) => doc.querySelector(tag)?.textContent?.trim() || '';

      const header: Record<string, string> = {
        nfe_number: get('nNF'),
        nfe_series: get('serie'),
        nfe_key: doc.querySelector('infNFe')?.getAttribute('Id')?.replace('NFe', '') || '',
        nfe_date: get('dhEmi') ? get('dhEmi').substring(0, 10) : '',
        supplier_cnpj: get('emit CNPJ') || get('CNPJ'),
        supplier_name: get('emit xNome') || get('xNome'),
        freight: get('vFrete') || '0',
        discount: get('vDesc') || '0',
        total: get('vNF') || '0',
      };

      const detItems = Array.from(doc.querySelectorAll('det'));
      const parsedItems: EntryItemForm[] = detItems.map(det => {
        const prod = det.querySelector('prod');
        const qty = prod?.querySelector('qCom')?.textContent || '1';
        const price = prod?.querySelector('vUnCom')?.textContent || '0';
        const name = prod?.querySelector('xProd')?.textContent || '';
        const barcode = prod?.querySelector('cEAN')?.textContent || '';
        const batch = det.querySelector('nLote')?.textContent || '';
        const expiry = det.querySelector('dFab')?.textContent ? det.querySelector('dVal')?.textContent?.substring(0,7) : '';
        return {
          _id: crypto.randomUUID(),
          product_id: '',
          product_name: name,
          barcode: barcode === 'SEM GTIN' ? '' : barcode,
          quantity: qty,
          unit_cost: price,
          batch_number: batch,
          expiry_date: expiry ? `${expiry}-01` : '',
          matched: null,
        };
      });

      return { header, items: parsedItems };
    } catch {
      return null;
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    const reader = new FileReader();
    reader.onload = ev => {
      const xml = ev.target?.result as string;
      const parsed = parseXml(xml);
      if (!parsed) { toast.error('Erro ao processar XML. Verifique o arquivo.'); setParsing(false); return; }
      setXmlParsed(parsed);
      f.handleNfeChange('nfe_number', parsed.header.nfe_number);
      f.handleNfeChange('nfe_series', parsed.header.nfe_series);
      f.handleNfeChange('nfe_key', parsed.header.nfe_key);
      f.handleNfeChange('nfe_date', parsed.header.nfe_date);
      f.setFreight(parsed.header.freight);
      f.setDiscount(parsed.header.discount);
      loadParsedItems(parsed.items);
      setParsing(false);
      toast.success(`XML importado! ${parsed.items.length} itens encontrados.`);
    };
    reader.readAsText(file, 'latin1');
  };

  // Popula itens a partir de array externo (XML ou PDF)
  const loadParsedItems = (parsedItems: EntryItemForm[]) => {
    const linked = parsedItems.map(it => {
      const prod = it.barcode ? products.find(p => p.barcode === it.barcode) : null;
      return prod ? { ...it, product_id: prod.id, matched: prod } : it;
    });
    f.setItems(linked.length > 0 ? linked : [emptyItem()]);
  };

  const save = async (confirm: boolean) => {
    const validItems = f.items.filter(it => it.product_name.trim() || it.product_id);
    if (validItems.length === 0) { toast.error('Adicione ao menos um produto'); return; }
    f.setSaving(true);

    const payload = {
      entry_type: 'nfe_xml' as const,
      supplier_id: f.supplierId && f.supplierId !== 'avulso' ? f.supplierId : null,
      nfe_number: f.nfeNumber || null,
      nfe_series: f.nfeSeries || null,
      nfe_key: f.nfeKey || null,
      nfe_date: f.nfeDate || null,
      subtotal: validItems.reduce((a, it) => a + (parseFloat(it.quantity)||0)*(parseFloat(it.unit_cost)||0), 0),
      discount: parseFloat(f.discount)||0,
      freight: parseFloat(f.freight)||0,
      total: f.total,
      notes: f.notes || null,
      branch_id: profile?.branch_id || null,
      status: 'rascunho' as const,
    };

    const { data: entry, error } = await supabase.from('stock_entries').insert(payload).select('id,entry_number').maybeSingle();
    if (error || !entry) { toast.error(error?.message || 'Erro ao salvar'); f.setSaving(false); return; }

    const itemsPayload = validItems.map(it => ({
      entry_id: entry.id,
      product_id: it.product_id || null,
      product_name: it.product_name || '',
      barcode: it.barcode || null,
      quantity: parseFloat(it.quantity)||1,
      unit_cost: parseFloat(it.unit_cost)||0,
      total: (parseFloat(it.quantity)||0)*(parseFloat(it.unit_cost)||0),
      batch_number: it.batch_number || null,
      expiry_date: it.expiry_date || null,
    }));
    await supabase.from('stock_entry_items').insert(itemsPayload);

    if (confirm) {
      await supabase.rpc('confirm_stock_entry', { p_entry_id: entry.id });
      toast.success(`Entrada ${entry.entry_number} confirmada! Estoque atualizado.`);
    } else {
      toast.success(`Entrada ${entry.entry_number} salva como rascunho.`);
    }

    f.reset();
    setXmlParsed(null);
    if (fileRef.current) fileRef.current.value = '';
    onSaved();
    f.setSaving(false);
  };

  return (
    <div className="space-y-4">
      {/* Upload XML */}
      <Card>
        <CardContent className="p-4">
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
            <FileUp className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground mb-3">Selecione o arquivo XML da NF-e</p>
            <input ref={fileRef} type="file" accept=".xml" onChange={handleFile} className="hidden" id="xml-upload" />
            <label htmlFor="xml-upload">
              <Button type="button" variant="outline" size="sm" className="gap-1.5" asChild>
                <span className="cursor-pointer">
                  {parsing ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Processando...</> : <><FileUp className="w-3.5 h-3.5" /> Selecionar XML</>}
                </span>
              </Button>
            </label>
            {xmlParsed && (
              <p className="text-xs text-primary mt-2 flex items-center justify-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" />
                XML importado — {xmlParsed.items.length} itens · NF {xmlParsed.header.nfe_number}/{xmlParsed.header.nfe_series}
              </p>
            )}
          </div>
          {xmlParsed?.header.supplier_name && (
            <div className="mt-3 p-2 bg-muted/40 rounded text-xs flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0" />
              Emitente no XML: <strong>{xmlParsed.header.supplier_name}</strong> ({xmlParsed.header.supplier_cnpj})
              — vincule ao fornecedor cadastrado abaixo.
            </div>
          )}
        </CardContent>
      </Card>

      <NoteHeader
        suppliers={suppliers}
        supplierId={f.supplierId}
        onChangeSupplier={f.setSupplierId}
        onOpenSupplierDialog={onOpenSupplierDialog}
        nfeNumber={f.nfeNumber} nfeSeries={f.nfeSeries} nfeKey={f.nfeKey} nfeDate={f.nfeDate}
        onChangeNfe={f.handleNfeChange}
        freight={f.freight} discount={f.discount}
        onChangeFreight={f.setFreight} onChangeDiscount={f.setDiscount}
        notes={f.notes} onChangeNotes={f.setNotes}
        showNfeFields={true}
      />

      {/* Itens */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Itens da NF-e</h3>
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={f.addItem}>
            <Plus className="w-3.5 h-3.5" /> Adicionar Item
          </Button>
        </div>
        {f.items.map((it, idx) => (
          <ItemRow key={it._id} item={it} products={products} index={idx}
            onChange={f.changeItem} onRemove={f.removeItem} onMatchProduct={f.matchProduct}
            onDuplicate={f.duplicateItem} />
        ))}
      </div>

      <TotalsFooter subtotal={f.subtotal} freight={parseFloat(f.freight)||0} discount={parseFloat(f.discount)||0} total={f.total} />

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={f.saving} onClick={() => save(false)} className="gap-1.5">
          <Save className="w-3.5 h-3.5" /> Salvar Rascunho
        </Button>
        <Button disabled={f.saving} onClick={() => save(true)} className="gap-1.5">
          {f.saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
          Confirmar e Atualizar Estoque
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Aba: NF-e PDF
// ---------------------------------------------------------------------------
interface PdfEntryTabProps {
  suppliers: Supplier[];
  products: Product[];
  profile: { id?: string; branch_id?: string } | null;
  onSaved: () => void;
  onOpenSupplierDialog: () => void;
}

function PdfEntryTab({ suppliers, products, profile, onSaved, onOpenSupplierDialog }: PdfEntryTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pdfParsed, setPdfParsed] = useState<{ supplier_name?: string; supplier_cnpj?: string } | null>(null);
  const [parsing, setParsing] = useState(false);
  const f = useEntryForm();

  const loadParsedItems = (parsedItems: EntryItemForm[]) => {
    const linked = parsedItems.map(it => {
      const prod = it.barcode ? products.find(p => p.barcode === it.barcode) : null;
      return prod ? { ...it, product_id: prod.id, matched: prod } : it;
    });
    f.setItems(linked.length > 0 ? linked : [emptyItem()]);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) { toast.error('Selecione um arquivo PDF'); return; }
    setParsing(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { data: { session } } = await supabase.auth.getSession();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const res = await fetch(`${supabaseUrl}/functions/v1/parse-nfe-pdf`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.access_token}` },
        body: form,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.error || 'Erro ao processar PDF');
        setParsing(false);
        return;
      }
      const d = json.data;
      setPdfParsed({ supplier_name: d.supplier_name, supplier_cnpj: d.supplier_cnpj });
      if (d.nfe_number) f.handleNfeChange('nfe_number', d.nfe_number);
      if (d.nfe_series) f.handleNfeChange('nfe_series', d.nfe_series);
      if (d.nfe_key)    f.handleNfeChange('nfe_key', d.nfe_key);
      if (d.nfe_date)   f.handleNfeChange('nfe_date', d.nfe_date);
      if (d.freight)    f.setFreight(d.freight);
      if (d.discount)   f.setDiscount(d.discount);
      // Converte itens do PDF para EntryItemForm
      const parsedItems: EntryItemForm[] = (d.items || []).map((it: { product_name: string; barcode: string; quantity: string; unit_cost: string }) => ({
        _id: crypto.randomUUID(),
        product_id: '',
        product_name: it.product_name || '',
        barcode: it.barcode || '',
        quantity: it.quantity || '1',
        unit_cost: it.unit_cost || '0',
        batch_number: '',
        expiry_date: '',
        matched: null,
      }));
      loadParsedItems(parsedItems);
      const itemCount = parsedItems.length;
      if (itemCount > 0) {
        toast.success(`PDF importado! ${itemCount} itens detectados. Verifique os dados antes de confirmar.`);
      } else {
        toast.warning('PDF processado, mas nenhum item detectado automaticamente. Adicione os itens manualmente.');
      }
    } catch (err) {
      toast.error(String(err));
    }
    setParsing(false);
  };

  const save = async (confirm: boolean) => {
    const validItems = f.items.filter(it => it.product_name.trim() || it.product_id);
    if (validItems.length === 0) { toast.error('Adicione ao menos um produto'); return; }
    f.setSaving(true);
    const payload = {
      entry_type: 'nfe_xml' as const, // PDF tratado como entrada NF-e
      supplier_id: f.supplierId && f.supplierId !== 'avulso' ? f.supplierId : null,
      nfe_number: f.nfeNumber || null, nfe_series: f.nfeSeries || null,
      nfe_key: f.nfeKey || null, nfe_date: f.nfeDate || null,
      subtotal: validItems.reduce((a, it) => a + (parseFloat(it.quantity)||0)*(parseFloat(it.unit_cost)||0), 0),
      discount: parseFloat(f.discount)||0, freight: parseFloat(f.freight)||0,
      total: f.total, notes: f.notes || null,
      branch_id: profile?.branch_id || null, status: 'rascunho' as const,
    };
    const { data: entry, error } = await supabase.from('stock_entries').insert(payload).select('id,entry_number').maybeSingle();
    if (error || !entry) { toast.error(error?.message || 'Erro ao salvar'); f.setSaving(false); return; }
    await supabase.from('stock_entry_items').insert(validItems.map(it => ({
      entry_id: entry.id, product_id: it.product_id || null,
      product_name: it.product_name || '', barcode: it.barcode || null,
      quantity: parseFloat(it.quantity)||1, unit_cost: parseFloat(it.unit_cost)||0,
      total: (parseFloat(it.quantity)||0)*(parseFloat(it.unit_cost)||0),
      batch_number: it.batch_number || null, expiry_date: it.expiry_date || null,
    })));
    if (confirm) {
      await supabase.rpc('confirm_stock_entry', { p_entry_id: entry.id });
      toast.success(`Entrada ${entry.entry_number} confirmada! Estoque atualizado.`);
    } else {
      toast.success(`Entrada ${entry.entry_number} salva como rascunho.`);
    }
    f.reset(); setPdfParsed(null);
    if (fileRef.current) fileRef.current.value = '';
    onSaved(); f.setSaving(false);
  };

  return (
    <div className="space-y-4">
      {/* Upload PDF */}
      <Card>
        <CardContent className="p-4">
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
            <FileText className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground mb-1">Selecione o DANFE ou PDF da NF-e</p>
            <p className="text-xs text-muted-foreground mb-3">A extração automática depende da qualidade do PDF. Revise os dados após importar.</p>
            <input ref={fileRef} type="file" accept=".pdf" onChange={handleFile} className="hidden" id="pdf-upload" />
            <label htmlFor="pdf-upload">
              <Button type="button" variant="outline" size="sm" className="gap-1.5" asChild>
                <span className="cursor-pointer">
                  {parsing
                    ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Processando...</>
                    : <><FileUp className="w-3.5 h-3.5" /> Selecionar PDF</>}
                </span>
              </Button>
            </label>
            {pdfParsed && (
              <p className="text-xs text-primary mt-2 flex items-center justify-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> PDF processado
              </p>
            )}
          </div>
          {pdfParsed?.supplier_name && (
            <div className="mt-3 p-2 bg-muted/40 rounded text-xs flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0" />
              Emitente no PDF: <strong>{pdfParsed.supplier_name}</strong>
              {pdfParsed.supplier_cnpj ? ` (${pdfParsed.supplier_cnpj})` : ''}
              — vincule ao fornecedor cadastrado abaixo.
            </div>
          )}
        </CardContent>
      </Card>

      <NoteHeader
        suppliers={suppliers} supplierId={f.supplierId} onChangeSupplier={f.setSupplierId}
        onOpenSupplierDialog={onOpenSupplierDialog}
        nfeNumber={f.nfeNumber} nfeSeries={f.nfeSeries} nfeKey={f.nfeKey} nfeDate={f.nfeDate}
        onChangeNfe={f.handleNfeChange} freight={f.freight} discount={f.discount}
        onChangeFreight={f.setFreight} onChangeDiscount={f.setDiscount}
        notes={f.notes} onChangeNotes={f.setNotes} showNfeFields={true}
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Itens</h3>
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={f.addItem}>
            <Plus className="w-3.5 h-3.5" /> Adicionar Item
          </Button>
        </div>
        {f.items.map((it, idx) => (
          <ItemRow key={it._id} item={it} products={products} index={idx}
            onChange={f.changeItem} onRemove={f.removeItem} onMatchProduct={f.matchProduct}
            onDuplicate={f.duplicateItem} />
        ))}
      </div>

      <TotalsFooter subtotal={f.subtotal} freight={parseFloat(f.freight)||0} discount={parseFloat(f.discount)||0} total={f.total} />

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={f.saving} onClick={() => save(false)} className="gap-1.5">
          <Save className="w-3.5 h-3.5" /> Salvar Rascunho
        </Button>
        <Button disabled={f.saving} onClick={() => save(true)} className="gap-1.5">
          {f.saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
          Confirmar e Atualizar Estoque
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Aba: Histórico
// ---------------------------------------------------------------------------
interface HistoryTabProps {
  history: StockEntry[];
  loading: boolean;
  onRefresh: () => void;
  onDetail: (e: StockEntry) => void;
  onCancel: (e: StockEntry) => void;
}

function HistoryTab({ history, loading, onRefresh, onDetail, onCancel }: HistoryTabProps) {
  const [search, setSearch] = useState('');
  const filtered = history.filter(e =>
    e.entry_number.toLowerCase().includes(search.toLowerCase()) ||
    (e.supplier as unknown as { name: string })?.name?.toLowerCase().includes(search.toLowerCase()) ||
    (e.nfe_number || '').includes(search)
  );

  const statusBadge = (s: string) => ({
    rascunho:   <Badge variant="outline" className="text-xs gap-1"><Save className="w-3 h-3"/>Rascunho</Badge>,
    confirmada: <Badge className="bg-success/10 text-success border-success/30 border text-xs gap-1"><CheckCircle className="w-3 h-3"/>Confirmada</Badge>,
    cancelada:  <Badge variant="destructive" className="text-xs gap-1"><XCircle className="w-3 h-3"/>Cancelada</Badge>,
  }[s] || <Badge variant="outline">{s}</Badge>);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar entrada..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Button variant="outline" size="sm" className="gap-1.5 shrink-0" onClick={onRefresh}>
          <RefreshCw className="w-3.5 h-3.5" /> Atualizar
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted text-muted-foreground text-xs border-b">
                  <th className="px-4 py-2 text-left whitespace-nowrap">Entrada</th>
                  <th className="px-4 py-2 text-left whitespace-nowrap">Tipo</th>
                  <th className="px-4 py-2 text-left whitespace-nowrap">Fornecedor</th>
                  <th className="px-4 py-2 text-left whitespace-nowrap">NF</th>
                  <th className="px-4 py-2 text-right whitespace-nowrap">Total</th>
                  <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                  <th className="px-4 py-2 text-left whitespace-nowrap">Data</th>
                  <th className="px-4 py-2 whitespace-nowrap"></th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                    <RefreshCw className="w-4 h-4 animate-spin inline mr-2"/>Carregando...
                  </td></tr>
                )}
                {!loading && filtered.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">Nenhuma entrada encontrada</td></tr>
                )}
                {!loading && filtered.map(e => (
                  <tr key={e.id} className="border-t hover:bg-muted/40">
                    <td className="px-4 py-2 font-mono text-xs">{e.entry_number}</td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      {e.entry_type === 'nfe_xml'
                        ? <Badge variant="outline" className="text-xs gap-1"><FileUp className="w-3 h-3"/>NF-e XML</Badge>
                        : <Badge variant="outline" className="text-xs gap-1"><FileText className="w-3 h-3"/>Avulsa</Badge>
                      }
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">{(e.supplier as unknown as { name: string })?.name || e.supplier_name_free || '—'}</td>
                    <td className="px-4 py-2 text-muted-foreground text-xs whitespace-nowrap">{e.nfe_number ? `${e.nfe_number}/${e.nfe_series||''}` : '—'}</td>
                    <td className="px-4 py-2 text-right font-medium whitespace-nowrap">R$ {Number(e.total).toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
                    <td className="px-4 py-2 text-center whitespace-nowrap">{statusBadge(e.status)}</td>
                    <td className="px-4 py-2 text-xs text-muted-foreground whitespace-nowrap">{new Date(e.created_at).toLocaleDateString('pt-BR')}</td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onDetail(e)}>Detalhe</Button>
                        {e.status === 'confirmada' && (
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onCancel(e)}>
                            <Ban className="w-3 h-3 mr-1" /> Cancelar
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
    </div>
  );
}

// ---------------------------------------------------------------------------
// Totais
// ---------------------------------------------------------------------------
function TotalsFooter({ subtotal, freight, discount, total }: { subtotal: number; freight: number; discount: number; total: number }) {
  return (
    <Card className="bg-muted/30">
      <CardContent className="p-3">
        <div className="flex flex-wrap justify-end gap-x-6 gap-y-1 text-sm">
          <span className="text-muted-foreground">Subtotal: <strong>R$ {subtotal.toLocaleString('pt-BR',{minimumFractionDigits:2})}</strong></span>
          {freight > 0 && <span className="text-muted-foreground">Frete: <strong>+ R$ {freight.toLocaleString('pt-BR',{minimumFractionDigits:2})}</strong></span>}
          {discount > 0 && <span className="text-muted-foreground">Desconto: <strong>− R$ {discount.toLocaleString('pt-BR',{minimumFractionDigits:2})}</strong></span>}
          <Separator orientation="vertical" className="h-5 hidden md:block" />
          <span className="font-bold text-primary text-base">Total: R$ {total.toLocaleString('pt-BR',{minimumFractionDigits:2})}</span>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Modal detalhe de entrada
// ---------------------------------------------------------------------------
function EntryDetailDialog({ entry, onClose, onCancel }: { entry: StockEntry; onClose: () => void; onCancel: (e: StockEntry) => void }) {
  const [items, setItems] = useState<StockEntryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    setLoading(true);
    supabase
      .from('stock_entry_items')
      .select('*, product:products(name,barcode)')
      .eq('entry_id', entry.id)
      .then(({ data }) => { setItems((data || []) as StockEntryItem[]); setLoading(false); });
  }, [entry.id]);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackagePlus className="w-4 h-4" /> {entry.entry_number}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div><span className="text-muted-foreground block text-xs">Tipo</span>{entry.entry_type === 'nfe_xml' ? 'NF-e' : 'Nota Avulsa'}</div>
            <div><span className="text-muted-foreground block text-xs">Status</span>{entry.status}</div>
            <div><span className="text-muted-foreground block text-xs">Total</span><strong>R$ {Number(entry.total).toLocaleString('pt-BR',{minimumFractionDigits:2})}</strong></div>
            {entry.nfe_number && <div><span className="text-muted-foreground block text-xs">NF</span>{entry.nfe_number}/{entry.nfe_series}</div>}
            {entry.nfe_date && <div><span className="text-muted-foreground block text-xs">Data NF</span>{new Date(entry.nfe_date).toLocaleDateString('pt-BR')}</div>}
            {entry.notes && <div className="col-span-2 md:col-span-3"><span className="text-muted-foreground block text-xs">Obs</span>{entry.notes}</div>}
          </div>

          {/* Botão cancelar entrada confirmada */}
          {entry.status === 'confirmada' && (
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-destructive border-destructive/40 hover:bg-destructive/10"
                onClick={() => onCancel(entry)}
              >
                <Ban className="w-3.5 h-3.5" /> Cancelar Entrada e Estornar Estoque
              </Button>
            </div>
          )}

          <Separator />

          <button className="flex items-center gap-1.5 font-semibold text-sm w-full" onClick={() => setExpanded(e => !e)}>
            {expanded ? <ChevronUp className="w-4 h-4"/> : <ChevronDown className="w-4 h-4"/>}
            Itens ({items.length})
          </button>

          {expanded && (
            loading ? (
              <div className="text-center py-4 text-muted-foreground"><RefreshCw className="w-4 h-4 animate-spin inline mr-2"/>Carregando...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr className="bg-muted text-muted-foreground border-b">
                    <th className="px-3 py-1.5 text-left whitespace-nowrap">Produto</th>
                    <th className="px-3 py-1.5 text-left whitespace-nowrap">Cód.</th>
                    <th className="px-3 py-1.5 text-right whitespace-nowrap">Qtd</th>
                    <th className="px-3 py-1.5 text-right whitespace-nowrap">Custo</th>
                    <th className="px-3 py-1.5 text-right whitespace-nowrap">Total</th>
                    <th className="px-3 py-1.5 text-left whitespace-nowrap">Lote</th>
                    <th className="px-3 py-1.5 text-left whitespace-nowrap">Validade</th>
                  </tr></thead>
                  <tbody>
                    {items.map(it => (
                      <tr key={it.id} className="border-t">
                        <td className="px-3 py-1.5 whitespace-nowrap">{(it.product as unknown as { name: string })?.name || it.product_name}</td>
                        <td className="px-3 py-1.5 text-muted-foreground whitespace-nowrap">{it.barcode || '—'}</td>
                        <td className="px-3 py-1.5 text-right whitespace-nowrap">{Number(it.quantity).toLocaleString('pt-BR')}</td>
                        <td className="px-3 py-1.5 text-right whitespace-nowrap">R$ {(Number(it.unit_cost) || 0).toFixed(2)}</td>
                        <td className="px-3 py-1.5 text-right font-medium whitespace-nowrap">R$ {(Number(it.total) || 0).toFixed(2)}</td>
                        <td className="px-3 py-1.5 text-muted-foreground whitespace-nowrap">{it.batch_number || '—'}</td>
                        <td className="px-3 py-1.5 text-muted-foreground whitespace-nowrap">{it.expiry_date ? new Date(it.expiry_date).toLocaleDateString('pt-BR') : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
