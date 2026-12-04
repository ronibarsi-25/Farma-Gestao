
-- Tabela de endereços múltiplos por cliente
CREATE TABLE public.client_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  label text DEFAULT 'Casa',
  street text NOT NULL,
  number text,
  complement text,
  neighborhood text,
  city text,
  state text,
  zip_code text,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.client_addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all_client_addresses" ON public.client_addresses
  FOR ALL USING (true) WITH CHECK (true);

-- Migrate existing client address data to the new table as default addresses
INSERT INTO public.client_addresses (client_id, label, street, city, state, zip_code, is_default)
SELECT id, 'Principal',
  COALESCE(address, 'Endereço não informado'),
  COALESCE(city, ''),
  COALESCE(state, ''),
  COALESCE(zip_code, ''),
  true
FROM public.clients
WHERE address IS NOT NULL AND address != '';
