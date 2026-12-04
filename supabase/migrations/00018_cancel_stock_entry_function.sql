
-- Função para cancelar entrada: estorna stock_quantity dos produtos
CREATE OR REPLACE FUNCTION cancel_stock_entry(p_entry_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  item RECORD;
BEGIN
  -- Só pode cancelar entradas confirmadas
  IF NOT EXISTS (
    SELECT 1 FROM stock_entries WHERE id = p_entry_id AND status = 'confirmada'
  ) THEN
    RAISE EXCEPTION 'Entrada não encontrada ou não está confirmada';
  END IF;

  -- Estorna estoque: subtrai a quantidade de cada item
  FOR item IN
    SELECT * FROM stock_entry_items WHERE entry_id = p_entry_id AND product_id IS NOT NULL
  LOOP
    UPDATE products
    SET stock_quantity = GREATEST(0, stock_quantity - item.quantity),
        updated_at     = now()
    WHERE id = item.product_id;
  END LOOP;

  -- Marca como cancelada
  UPDATE stock_entries
  SET status = 'cancelada', updated_at = now()
  WHERE id = p_entry_id;
END;
$$;
