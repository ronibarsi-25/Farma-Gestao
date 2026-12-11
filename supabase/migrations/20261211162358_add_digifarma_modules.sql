-- Caderno de faltas
create table if not exists public.stock_shortages (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null default 1,
  priority text not null default 'media',
  client_name text,
  status text not null default 'pendente',
  notes text,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.stock_shortages enable row level security;
drop policy if exists "Authenticated manage stock_shortages" on public.stock_shortages;
create policy "Authenticated manage stock_shortages" on public.stock_shortages
  for all to authenticated using (true) with check (true);

-- Balanço loja aberta
create table if not exists public.stock_counts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'aberto',
  notes text,
  started_at timestamptz not null default now(),
  closed_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table public.stock_counts enable row level security;
drop policy if exists "Authenticated manage stock_counts" on public.stock_counts;
create policy "Authenticated manage stock_counts" on public.stock_counts
  for all to authenticated using (true) with check (true);

create table if not exists public.stock_count_items (
  id uuid primary key default gen_random_uuid(),
  count_id uuid not null references public.stock_counts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  system_qty integer not null default 0,
  counted_qty integer,
  divergence integer,
  unit_cost numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (count_id, product_id)
);
alter table public.stock_count_items enable row level security;
drop policy if exists "Authenticated manage stock_count_items" on public.stock_count_items;
create policy "Authenticated manage stock_count_items" on public.stock_count_items
  for all to authenticated using (true) with check (true);

-- Movimentações de caixa (sangria / suprimento)
create table if not exists public.cash_movements (
  id uuid primary key default gen_random_uuid(),
  cash_register_id uuid not null references public.cash_registers(id) on delete cascade,
  movement_type text not null,
  amount numeric not null default 0,
  reason text,
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table public.cash_movements enable row level security;
drop policy if exists "Authenticated manage cash_movements" on public.cash_movements;
create policy "Authenticated manage cash_movements" on public.cash_movements
  for all to authenticated using (true) with check (true);

-- Observações do fichário
alter table public.clients add column if not exists notes text;
