alter function public.confirm_stock_entry(uuid) set search_path = public;
alter function public.cancel_stock_entry(uuid) set search_path = public;
alter function public.upsert_role_permission(text, text, boolean) set search_path = public;
revoke execute on function public.confirm_stock_entry(uuid) from anon, public;
revoke execute on function public.cancel_stock_entry(uuid) from anon, public;
revoke execute on function public.upsert_role_permission(text, text, boolean) from anon, public;
grant execute on function public.confirm_stock_entry(uuid) to authenticated;
grant execute on function public.cancel_stock_entry(uuid) to authenticated;
grant execute on function public.upsert_role_permission(text, text, boolean) to authenticated;
