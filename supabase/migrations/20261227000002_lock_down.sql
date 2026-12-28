begin;
revoke all on public.orders from anon, authenticated;
revoke insert, update, delete, truncate on public.products, public.product_variants, public.vouchers
  from anon, authenticated;
commit;
