import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Search, Pencil, Loader2, Landmark, Download } from 'lucide-react';
import type { Product, Supplier, ProductCategory, ProductGroup } from '@/types';
import {
  DEFAULT_TAX_SETTINGS, TAX_BENEFITS, effectiveRates, loadTaxSettings,
  type TaxBenefit, type TaxSettings,
} from '@/lib/tax';

const CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: 'medicamento', label: 'Medicamento' },
  { value: 'higiene', label: 'Higiene' },
  { value: 'cosmetico', label: 'Cosmético' },
  { value: 'suplemento', label: 'Suplemento' },
  { value: 'equipamento', label: 'Equipamento' },
  { value: 'outro', label: 'Outro' },
];

const EMPTY_FORM = {
  name: '', barcode: '', category: 'medicamento' as ProductCategory, group_id: '', description: '',
  price: 0, cost_price: 0, stock_quantity: 0, min_stock: 0, supplier_id: '',
  is_controlled: false, is_thermolabile: false, min_temperature: '', max_temperature: '',
  sold_by_weight: false, requires_prescription: false, expiry_date: '', batch_number: '',
  tax_benefit: 'integral' as TaxBenefit, cclass_trib: '', cbs_rate: 0, ibs_rate: 0, is_rate: 0,
};

export default function ProdutosPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [groups, setGroups] = useState<ProductGroup[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [companyTax, setCompanyTax] = useState<TaxSettings>(DEFAULT_TAX_SETTINGS);

  const load = async () => {
    setLoadingList(true);
    try {
      const q = supabase.from('products').select('*, supplier:suppliers(name), group:product_groups(name)').eq('is_active', true).order('name');
      if (search) q.or(`name.ilike.%${search}%,barcode.ilike.%${search}%`);
      const { data } = await q.limit(100);
      setProducts(data || []);
      const { data: sup } = await supabase.from('suppliers').select('id,name').eq('is_active', true).order('name');
      setSuppliers((sup || []) as Supplier[]);
      const { data: grp } = await supabase.from('product_groups').select('*').eq('is_active', true).order('name');
      setGroups((grp || []) as ProductGroup[]);
    } catch {
      setProducts([]);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => { load(); }, [search]);
  useEffect(() => { loadTaxSettings().then(setCompanyTax); }, []);

  const openNew = () => { setEditing(null); setForm(EMPTY_FORM); setOpen(true); };
  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name, barcode: p.barcode || '', category: p.category, group_id: p.group_id || '',
      description: p.description || '', price: p.price, cost_price: p.cost_price || 0,
      stock_quantity: p.stock_quantity, min_stock: p.min_stock, supplier_id: p.supplier_id || '',
      is_controlled: p.is_controlled, is_thermolabile: p.is_thermolabile,
      min_temperature: p.min_temperature?.toString() || '', max_temperature: p.max_temperature?.toString() || '',
      sold_by_weight: p.sold_by_weight, requires_prescription: p.requires_prescription,
      expiry_date: p.expiry_date || '', batch_number: p.batch_number || '',
      tax_benefit: (p.tax_benefit || 'integral') as TaxBenefit,
      cclass_trib: p.cclass_trib || '',
      cbs_rate: Number(p.cbs_rate) || 0,
      ibs_rate: Number(p.ibs_rate) || 0,
      is_rate: Number(p.is_rate) || 0,
    });
    setOpen(true);
  };

  const pullCompanyDefaults = () => {
    setForm(f => ({
      ...f,
      cbs_rate: companyTax.cbsRate,
      ibs_rate: companyTax.ibsRate,
      is_rate: f.tax_benefit === 'seletivo' ? companyTax.isRate : 0,
      cclass_trib: f.cclass_trib || companyTax.ibsClass,
    }));
    toast.success('Padrão da empresa aplicado — ajuste se necessário');
  };

  const save = async () => {
    if (!form.name.trim()) { toast.error('Nome é obrigatório'); return; }
    setLoading(true);
    const payload = {
      ...form,
      barcode: form.barcode || null,
      group_id: form.group_id || null,
      supplier_id: form.supplier_id || null,
      expiry_date: form.expiry_date || null,
      batch_number: form.batch_number || null,
      min_temperature: form.min_temperature ? Number(form.min_temperature) : null,
      max_temperature: form.max_temperature ? Number(form.max_temperature) : null,
      cclass_trib: form.cclass_trib || null,
      cbs_rate: Number(form.cbs_rate) || 0,
      ibs_rate: Number(form.ibs_rate) || 0,
      is_rate: Number(form.is_rate) || 0,
    };
    if (editing) {
      const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
      if (error) { toast.error(error.message); } else { toast.success('Produto atualizado'); setOpen(false); load(); }
    } else {
      const { error } = await supabase.from('products').insert(payload);
      if (error) { toast.error(error.message); } else { toast.success('Produto cadastrado'); setOpen(false); load(); }
    }
    setLoading(false);
  };

  const preview = effectiveRates(
    { tax_benefit: form.tax_benefit, cbs_rate: form.cbs_rate, ibs_rate: form.ibs_rate, is_rate: form.is_rate },
    companyTax,
  );

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold">Produtos</h1>
          <Button onClick={openNew} className="gap-2"><Plus className="w-4 h-4" />Novo Produto</Button>
        </div>
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar nome ou código de barras..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Nome</th><th className="px-4 py-2 text-left whitespace-nowrap">Categoria</th><th className="px-4 py-2 text-left whitespace-nowrap">Grupo</th><th className="px-4 py-2 text-right whitespace-nowrap">Preço</th><th className="px-4 py-2 text-right whitespace-nowrap">Estoque</th><th className="px-4 py-2 text-left whitespace-nowrap">Validade</th><th className="px-4 py-2 text-left whitespace-nowrap">Tributação</th><th className="px-4 py-2 text-left whitespace-nowrap">Flags</th><th className="px-4 py-2 whitespace-nowrap"></th></tr></thead>
          <tbody>{loadingList && <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Carregando...</td></tr>}
            {!loadingList && products.length === 0 && <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">Nenhum produto</td></tr>}
            {products.map(p => (
              <tr key={p.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-2 font-medium">{p.name}</td>
                <td className="px-4 py-2 text-muted-foreground capitalize">{p.category}</td>
                <td className="px-4 py-2 text-muted-foreground text-xs">{p.group?.name || '—'}</td>
                <td className="px-4 py-2 text-right">R$ {(Number(p.price) || 0).toFixed(2)}</td>
                <td className="px-4 py-2 text-right"><span className={p.stock_quantity <= p.min_stock ? 'text-warning font-medium' : ''}>{p.stock_quantity}</span></td>
                <td className="px-4 py-2 text-muted-foreground text-xs">{p.expiry_date ? new Date(p.expiry_date).toLocaleDateString('pt-BR') : '-'}</td>
                <td className="px-4 py-2">
                  <Badge variant="outline" className="text-[10px] whitespace-nowrap">
                    {TAX_BENEFITS.find(b => b.value === (p.tax_benefit || 'integral'))?.label || 'Integral'}
                  </Badge>
                </td>
                <td className="px-4 py-2"><div className="flex gap-1 flex-wrap">{p.is_controlled && <span className="badge-controlled">Ctrl</span>}{p.is_thermolabile && <span className="badge-low-stock">Termo</span>}{p.requires_prescription && <span className="badge-pending">Rx</span>}</div></td>
                <td className="px-4 py-2"><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(p)}><Pencil className="w-3.5 h-3.5" /></Button></td>
              </tr>
            ))}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Editar Produto' : 'Novo Produto'}</DialogTitle></DialogHeader>
          <Tabs defaultValue="geral">
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="geral">Dados Gerais</TabsTrigger>
              <TabsTrigger value="tributacao" className="gap-1"><Landmark className="w-3.5 h-3.5" />Tributação 2027</TabsTrigger>
            </TabsList>

            <TabsContent value="geral" className="mt-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2 space-y-1"><Label>Nome *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="space-y-1"><Label>Código de Barras</Label><Input value={form.barcode} onChange={e => setForm(f => ({ ...f, barcode: e.target.value }))} /></div>
                <div className="space-y-1"><Label>Categoria</Label><Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v as ProductCategory }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-1"><Label>Grupo de Comissão</Label><Select value={form.group_id || 'none'} onValueChange={v => setForm(f => ({ ...f, group_id: v === 'none' ? '' : v }))}><SelectTrigger><SelectValue placeholder="Sem grupo" /></SelectTrigger><SelectContent><SelectItem value="none">Sem grupo</SelectItem>{groups.map(g => <SelectItem key={g.id} value={g.id}>{g.name} ({(Number(g.commission_percent) || 0).toFixed(2)}%)</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-1"><Label>Preço Venda (R$)</Label><Input type="number" step="0.01" value={form.price} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} /></div>
                <div className="space-y-1"><Label>Preço Custo (R$)</Label><Input type="number" step="0.01" value={form.cost_price} onChange={e => setForm(f => ({ ...f, cost_price: Number(e.target.value) }))} /></div>
                <div className="space-y-1"><Label>Estoque Atual</Label><Input type="number" value={form.stock_quantity} onChange={e => setForm(f => ({ ...f, stock_quantity: Number(e.target.value) }))} /></div>
                <div className="space-y-1"><Label>Estoque Mínimo</Label><Input type="number" value={form.min_stock} onChange={e => setForm(f => ({ ...f, min_stock: Number(e.target.value) }))} /></div>
                <div className="space-y-1"><Label>Fornecedor</Label><Select value={form.supplier_id || 'none'} onValueChange={v => setForm(f => ({ ...f, supplier_id: v === 'none' ? '' : v }))}><SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger><SelectContent><SelectItem value="none">Nenhum</SelectItem>{suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-1"><Label>Validade</Label><Input type="date" value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} /></div>
                <div className="space-y-1"><Label>Lote</Label><Input value={form.batch_number} onChange={e => setForm(f => ({ ...f, batch_number: e.target.value }))} /></div>
                <div className="md:col-span-2 flex flex-wrap gap-4">
                  {([['is_controlled', 'Controlado'], ['is_thermolabile', 'Termolábil'], ['sold_by_weight', 'Vendido por Peso'], ['requires_prescription', 'Exige Prescrição']] as [keyof typeof form, string][]).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer text-sm min-h-12">
                      <Checkbox checked={!!form[key]} onCheckedChange={v => setForm(f => ({ ...f, [key]: !!v }))} />
                      {label}
                    </label>
                  ))}
                </div>
                {form.is_thermolabile && (<>
                  <div className="space-y-1"><Label>Temp. Mín. (°C)</Label><Input type="number" value={form.min_temperature} onChange={e => setForm(f => ({ ...f, min_temperature: e.target.value }))} /></div>
                  <div className="space-y-1"><Label>Temp. Máx. (°C)</Label><Input type="number" value={form.max_temperature} onChange={e => setForm(f => ({ ...f, max_temperature: e.target.value }))} /></div>
                </>)}
              </div>
            </TabsContent>

            <TabsContent value="tributacao" className="mt-3 space-y-3">
              <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground flex gap-2">
                <Landmark className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span className="text-pretty">A classificação define o benefício fiscal. O botão abaixo preenche as alíquotas com o padrão da empresa; você pode ajustar item a item.</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2 space-y-1">
                  <Label>Classificação Tributária / Benefício</Label>
                  <Select value={form.tax_benefit} onValueChange={v => setForm(f => ({ ...f, tax_benefit: v as TaxBenefit }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TAX_BENEFITS.map(b => <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>)}</SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">{TAX_BENEFITS.find(b => b.value === form.tax_benefit)?.description}</p>
                </div>
                <div className="space-y-1">
                  <Label>Código de Classificação (cClassTrib)</Label>
                  <Input value={form.cclass_trib} onChange={e => setForm(f => ({ ...f, cclass_trib: e.target.value }))} placeholder={companyTax.ibsClass} />
                </div>
                <div className="space-y-1">
                  <Label>Alíquota CBS (%)</Label>
                  <Input type="number" step="0.01" value={form.cbs_rate} onChange={e => setForm(f => ({ ...f, cbs_rate: Number(e.target.value) }))} />
                </div>
                <div className="space-y-1">
                  <Label>Alíquota IBS (%)</Label>
                  <Input type="number" step="0.01" value={form.ibs_rate} onChange={e => setForm(f => ({ ...f, ibs_rate: Number(e.target.value) }))} />
                </div>
                <div className="space-y-1">
                  <Label>Alíquota IS (%)</Label>
                  <Input type="number" step="0.01" value={form.is_rate} onChange={e => setForm(f => ({ ...f, is_rate: Number(e.target.value) }))} disabled={form.tax_benefit !== 'seletivo'} />
                </div>
              </div>
              <Button type="button" variant="outline" className="gap-2" onClick={pullCompanyDefaults}>
                <Download className="w-4 h-4" />Puxar Padrão da Empresa
              </Button>
              <div className="rounded-lg border p-3 text-xs space-y-1">
                <p className="font-medium text-foreground">Alíquotas efetivas neste produto</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                  <span>CBS: <b className="text-foreground">{preview.cbs.toFixed(2)}%</b></span>
                  <span>IBS: <b className="text-foreground">{preview.ibs.toFixed(2)}%</b></span>
                  <span>IS: <b className="text-foreground">{preview.isRate.toFixed(2)}%</b></span>
                </div>
                <p className="text-muted-foreground">Redução de 60% aplica 40% da alíquota. Alíquota Zero e Isento zeram CBS e IBS.</p>
              </div>
            </TabsContent>
          </Tabs>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
