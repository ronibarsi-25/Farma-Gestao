import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Search, ShoppingCart, BookOpen } from 'lucide-react';
import type { Product } from '@/types';

export default function CatalogoPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});

  const load = async () => {
    const q = supabase.from('products').select('*').eq('is_active', true).gt('stock_quantity', 0).order('name');
    if (search) q.or(`name.ilike.%${search}%,category.ilike.%${search}%`);
    const { data } = await q.limit(100);
    setProducts(data || []);
  };
  useEffect(() => { load(); }, [search]);

  const addCart = (id: string) => setCart(c => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const totalItems = Object.values(cart).reduce((a, b) => a + b, 0);

  const submitOrder = () => {
    if (totalItems === 0) return;
    toast.success('Pedido enviado! Entraremos em contato para confirmar.');
    setCart({});
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><BookOpen className="w-5 h-5 text-primary" />Catálogo Online</h1>
          {totalItems > 0 && (
            <Button onClick={submitOrder} className="gap-2"><ShoppingCart className="w-4 h-4" />Finalizar ({totalItems} itens)</Button>
          )}
        </div>
        <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Buscar produto ou categoria..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.length === 0 && <p className="text-sm text-muted-foreground col-span-4">Nenhum produto disponível</p>}
          {products.map(p => (
            <Card key={p.id} className="h-full flex flex-col">
              <CardContent className="p-3 flex flex-col flex-1">
                <div className="flex-1">
                  <p className="font-medium text-sm text-balance">{p.name}</p>
                  <Badge variant="outline" className="text-xs mt-1 capitalize">{p.category}</Badge>
                </div>
                <div className="mt-3">
                  <p className="text-lg font-bold text-primary">R$ {(Number(p.price) || 0).toFixed(2)}</p>
                  <Button size="sm" className="w-full mt-2 h-8 text-xs gap-1" onClick={() => addCart(p.id)}>
                    <ShoppingCart className="w-3 h-3" />
                    {cart[p.id] ? `+1 (${cart[p.id]})` : 'Adicionar'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}
