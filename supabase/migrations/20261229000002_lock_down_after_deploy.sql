-- ĐỢT 2: chỉ chạy SAU KHI code mới đã lên production.
-- Chạy sớm hơn thì checkout bản cũ sẽ không đặt hàng được.
begin;

-- Không ai đọc hay sửa trực tiếp voucher nữa, chỉ qua check_voucher / place_order
drop policy if exists "Allow public read vouchers" on public.vouchers;
drop policy if exists "Allow public update used status" on public.vouchers;
revoke all on public.vouchers from anon, authenticated;

-- early_access: khách chỉ được đăng ký, không đọc được danh sách
drop policy if exists "Allow public read access codes" on public.early_access;
revoke select on public.early_access from anon, authenticated;

-- Hàm đặt hàng cũ không có giới hạn chống spam
revoke all on function public.create_order_and_decrement_stock(jsonb, text, text, text, text, text, text)
  from public, anon, authenticated;

-- Bảng kho trùng lặp: cất đi chứ không xóa, products.stock là nguồn duy nhất
drop policy if exists "Public read variants" on public.product_variants;
revoke all on public.product_variants from anon, authenticated;
alter table public.product_variants set schema private;

commit;
