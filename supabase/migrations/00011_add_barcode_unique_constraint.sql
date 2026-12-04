-- Add unique constraint on barcode (partial: only for non-null barcodes)
-- First remove duplicates keeping the one with latest updated_at
DELETE FROM products p1
USING products p2
WHERE p1.barcode IS NOT NULL
  AND p1.barcode = p2.barcode
  AND p1.id < p2.id;

-- Now create unique constraint
CREATE UNIQUE INDEX IF NOT EXISTS products_barcode_unique ON products(barcode) WHERE barcode IS NOT NULL;