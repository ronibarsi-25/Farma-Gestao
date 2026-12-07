-- Função de saneamento de dados por tabela.
-- Corrige campos numéricos nulos/NaN, status vazios, is_active nulo e created_at nulo.
-- Retorna a quantidade de registros corrigidos por campo.

CREATE OR REPLACE FUNCTION public.repair_table(p_table text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_details jsonb := '{}'::jsonb;
  v_total integer := 0;
  v_n integer;
BEGIN
  IF p_table = 'clients' THEN
    UPDATE public.clients SET points = 0 WHERE points IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('points', v_n); v_total := v_total + v_n;

    UPDATE public.clients SET cashback_balance = 0 WHERE cashback_balance IS NULL OR cashback_balance = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('cashback_balance', v_n); v_total := v_total + v_n;

    UPDATE public.clients SET credit_limit = 0 WHERE credit_limit IS NULL OR credit_limit = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('credit_limit', v_n); v_total := v_total + v_n;

    UPDATE public.clients SET is_active = true WHERE is_active IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('is_active', v_n); v_total := v_total + v_n;

    UPDATE public.clients SET created_at = now() WHERE created_at IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('created_at', v_n); v_total := v_total + v_n;

    SELECT count(*) INTO v_n FROM public.clients WHERE id IS NULL;
    v_details := v_details || jsonb_build_object('ids_ausentes', v_n); v_total := v_total + v_n;

  ELSIF p_table = 'products' THEN
    UPDATE public.products SET price = 0 WHERE price IS NULL OR price = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('price', v_n); v_total := v_total + v_n;

    UPDATE public.products SET cost_price = 0 WHERE cost_price IS NULL OR cost_price = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('cost_price', v_n); v_total := v_total + v_n;

    UPDATE public.products SET stock_quantity = 0 WHERE stock_quantity IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_quantity', v_n); v_total := v_total + v_n;

    UPDATE public.products SET min_stock = 0 WHERE min_stock IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('min_stock', v_n); v_total := v_total + v_n;

    UPDATE public.products SET is_active = true WHERE is_active IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('is_active', v_n); v_total := v_total + v_n;

    UPDATE public.products SET created_at = now() WHERE created_at IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('created_at', v_n); v_total := v_total + v_n;

    SELECT count(*) INTO v_n FROM public.products WHERE id IS NULL;
    v_details := v_details || jsonb_build_object('ids_ausentes', v_n); v_total := v_total + v_n;

  ELSIF p_table = 'sales' THEN
    UPDATE public.sales SET subtotal = 0 WHERE subtotal IS NULL OR subtotal = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('subtotal', v_n); v_total := v_total + v_n;

    UPDATE public.sales SET discount = 0 WHERE discount IS NULL OR discount = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('discount', v_n); v_total := v_total + v_n;

    UPDATE public.sales SET total = 0 WHERE total IS NULL OR total = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('total', v_n); v_total := v_total + v_n;

    UPDATE public.sales SET status = 'concluida' WHERE status IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('status', v_n); v_total := v_total + v_n;

    UPDATE public.sales SET created_at = now() WHERE created_at IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('created_at', v_n); v_total := v_total + v_n;

    SELECT count(*) INTO v_n FROM public.sales WHERE id IS NULL;
    v_details := v_details || jsonb_build_object('ids_ausentes', v_n); v_total := v_total + v_n;

  ELSIF p_table = 'pre_sales' THEN
    UPDATE public.pre_sales SET status = 'pendente' WHERE status IS NULL OR btrim(status) = '';
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('status', v_n); v_total := v_total + v_n;

    UPDATE public.pre_sales SET created_at = now() WHERE created_at IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('created_at', v_n); v_total := v_total + v_n;

    SELECT count(*) INTO v_n FROM public.pre_sales WHERE id IS NULL;
    v_details := v_details || jsonb_build_object('ids_ausentes', v_n); v_total := v_total + v_n;

  ELSIF p_table = 'cash_registers' THEN
    UPDATE public.cash_registers SET opening_amount = 0 WHERE opening_amount IS NULL OR opening_amount = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('opening_amount', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET expected_cash = 0 WHERE expected_cash IS NULL OR expected_cash = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('expected_cash', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET expected_card_credit = 0 WHERE expected_card_credit IS NULL OR expected_card_credit = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('expected_card_credit', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET expected_card_debit = 0 WHERE expected_card_debit IS NULL OR expected_card_debit = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('expected_card_debit', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET expected_pix = 0 WHERE expected_pix IS NULL OR expected_pix = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('expected_pix', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET expected_convenio = 0 WHERE expected_convenio IS NULL OR expected_convenio = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('expected_convenio', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET expected_cashback = 0 WHERE expected_cashback IS NULL OR expected_cashback = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('expected_cashback', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET informed_cash = 0 WHERE informed_cash IS NULL OR informed_cash = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('informed_cash', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET informed_card_credit = 0 WHERE informed_card_credit IS NULL OR informed_card_credit = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('informed_card_credit', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET informed_card_debit = 0 WHERE informed_card_debit IS NULL OR informed_card_debit = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('informed_card_debit', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET informed_pix = 0 WHERE informed_pix IS NULL OR informed_pix = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('informed_pix', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET informed_convenio = 0 WHERE informed_convenio IS NULL OR informed_convenio = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('informed_convenio', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET informed_cashback = 0 WHERE informed_cashback IS NULL OR informed_cashback = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('informed_cashback', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET difference = 0 WHERE difference IS NULL OR difference = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('difference', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET status = 'open' WHERE status IS NULL OR btrim(status) = '';
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('status', v_n); v_total := v_total + v_n;

    UPDATE public.cash_registers SET created_at = now() WHERE created_at IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('created_at', v_n); v_total := v_total + v_n;

    SELECT count(*) INTO v_n FROM public.cash_registers WHERE id IS NULL;
    v_details := v_details || jsonb_build_object('ids_ausentes', v_n); v_total := v_total + v_n;

  ELSIF p_table = 'stock' THEN
    UPDATE public.stock_entries SET subtotal = 0 WHERE subtotal IS NULL OR subtotal = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_entries.subtotal', v_n); v_total := v_total + v_n;

    UPDATE public.stock_entries SET discount = 0 WHERE discount IS NULL OR discount = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_entries.discount', v_n); v_total := v_total + v_n;

    UPDATE public.stock_entries SET freight = 0 WHERE freight IS NULL OR freight = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_entries.freight', v_n); v_total := v_total + v_n;

    UPDATE public.stock_entries SET total = 0 WHERE total IS NULL OR total = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_entries.total', v_n); v_total := v_total + v_n;

    UPDATE public.stock_entries SET status = 'rascunho' WHERE status IS NULL OR btrim(status) = '';
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_entries.status', v_n); v_total := v_total + v_n;

    UPDATE public.stock_entries SET created_at = now() WHERE created_at IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_entries.created_at', v_n); v_total := v_total + v_n;

    UPDATE public.stock_movements SET quantity = 0 WHERE quantity IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_movements.quantity', v_n); v_total := v_total + v_n;

    UPDATE public.stock_movements SET created_at = now() WHERE created_at IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('stock_movements.created_at', v_n); v_total := v_total + v_n;

    SELECT count(*) INTO v_n FROM public.stock_entries WHERE id IS NULL;
    v_details := v_details || jsonb_build_object('ids_ausentes', v_n); v_total := v_total + v_n;

  ELSIF p_table = 'profiles' THEN
    UPDATE public.profiles SET commission_percent = 0 WHERE commission_percent IS NULL OR commission_percent = 'NaN'::numeric;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('commission_percent', v_n); v_total := v_total + v_n;

    UPDATE public.profiles SET is_active = true WHERE is_active IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('is_active', v_n); v_total := v_total + v_n;

    UPDATE public.profiles SET role = 'cashier' WHERE role IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('role', v_n); v_total := v_total + v_n;

    UPDATE public.profiles SET created_at = now() WHERE created_at IS NULL;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_details := v_details || jsonb_build_object('created_at', v_n); v_total := v_total + v_n;

    SELECT count(*) INTO v_n FROM public.profiles WHERE id IS NULL;
    v_details := v_details || jsonb_build_object('ids_ausentes', v_n); v_total := v_total + v_n;

  ELSE
    RAISE EXCEPTION 'Tabela não suportada: %', p_table;
  END IF;

  RETURN jsonb_build_object('table', p_table, 'total', v_total, 'details', v_details);
END;
$$;

REVOKE ALL ON FUNCTION public.repair_table(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.repair_table(text) FROM anon;
REVOKE ALL ON FUNCTION public.repair_table(text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.repair_table(text) TO service_role;
