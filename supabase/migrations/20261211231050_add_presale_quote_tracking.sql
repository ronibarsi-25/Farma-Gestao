alter table public.pre_sales add column if not exists quote_sent_at timestamptz;
alter table public.pre_sales add column if not exists quote_sent_to text;
