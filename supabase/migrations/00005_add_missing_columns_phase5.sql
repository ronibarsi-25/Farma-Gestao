
-- Add contact_email to health_plans
ALTER TABLE public.health_plans ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE public.health_plans ADD COLUMN IF NOT EXISTS contact_email text;

-- Add delivery_address alias to deliveries (address already exists, add delivery_address for compatibility)
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS delivery_address text;
UPDATE public.deliveries SET delivery_address = address WHERE delivery_address IS NULL;
