-- ĐỢT 1: chạy TRƯỚC khi deploy code mới. Không làm hỏng bản web đang chạy.
begin;

-- 1. Schema riêng: API công khai không nhìn thấy gì trong đây
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 2. Admin. Supabase cho phép ai cũng tự đăng ký tài khoản, nên quyền admin phải theo danh sách này.
create table if not exists private.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.admins where user_id = auth.uid()) $$;
revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;

-- 3. products: mọi thứ trước đây viết cứng trong code
alter table public.products
  add column if not exists name text,
  add column if not exists details text,          -- mỗi dòng là một gạch đầu dòng
  add column if not exists care text,
  add column if not exists images text[] not null default '{}',
  add column if not exists rack_front text,
  add column if not exists rack_side text,
  add column if not exists size_guide jsonb not null default '[]'::jsonb,  -- [{title, head[], rows[][]}]
  add column if not exists is_active boolean not null default true;

alter table public.products drop constraint if exists products_rack_pair_check;
alter table public.products add constraint products_rack_pair_check
  check ((rack_front is null) = (rack_side is null));
alter table public.products drop constraint if exists products_size_guide_check;
alter table public.products add constraint products_size_guide_check
  check (jsonb_typeof(size_guide) = 'array');

comment on column public.products.description is 'Cũ: từng dùng làm tên. Code mới dùng cột name.';
comment on column public.products.stock is 'Nơi DUY NHẤT lưu tồn kho, vd {"M": 10, "L": 26}';

update public.products set name = description where name is null;

update public.products set
  details = E'Vải mesh hai lớp dày dặn\nKết cấu lưới thoáng khí\nTúi hai bên sâu và tiện dụng',
  care = 'Giặt lạnh. Không tẩy. Phơi tự nhiên.',
  rack_front = '/rack/be-different-shorts-front.webp',
  rack_side = '/rack/be-different-shorts-side.webp',
  size_guide = '[
    {"title": "Clothing measurements (cm)",
     "head": ["Size", "Width", "Length", "Bottom"],
     "rows": [["M", "33 - 50", "46", "31"], ["L", "35 - 52", "48", "33"],
              ["XL", "37 - 54", "50", "35"], ["XXL", "39 - 56", "52", "37"]]},
    {"title": "Body recommendations",
     "head": ["Size", "Height (cm)", "Weight (kg)"],
     "rows": [["M", "163 - 169", "55 - 64"], ["L", "170 - 176", "65 - 74"],
              ["XL", "177 - 183", "75 - 84"], ["XXL", "184 - 190", "85 - 95"]]}
  ]'::jsonb
where id = 1 and details is null;

-- Dòng cũ có thể được nhập id bằng tay; đẩy bộ đếm lên để sản phẩm mới không trùng id
do $$
declare
  v_seq text := pg_get_serial_sequence('public.products', 'id');
  v_last bigint;
begin
  execute format('select last_value from %s', v_seq) into v_last;
  perform setval(v_seq, greatest(v_last, (select coalesce(max(id), 1) from public.products)));
end $$;

-- 4. RLS
alter table public.products enable row level security;
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select to anon, authenticated using (is_active);
drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products" on public.products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant insert, update on public.products to authenticated;

alter table public.product_variants enable row level security;
drop policy if exists "Public read variants" on public.product_variants;
create policy "Public read variants" on public.product_variants
  for select to anon, authenticated using (true);

-- orders: khách không có quyền nào; admin đọc và chỉ được đổi cột status
alter table public.orders enable row level security;
drop policy if exists "Allow public insert" on public.orders;
drop policy if exists "Enable insert for anon users" on public.orders;
drop policy if exists "Admin read orders" on public.orders;
create policy "Admin read orders" on public.orders
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "Admin update orders" on public.orders;
create policy "Admin update orders" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, update (status) on public.orders to authenticated;

-- Quyền ghi thừa
revoke insert, update, delete, truncate on public.bank_accounts from anon, authenticated;
revoke update, delete, truncate on public.early_access from anon, authenticated;
revoke all on function public.restore_stock_on_cancel() from public, anon, authenticated;

-- 5. Ảnh sản phẩm: chỉ admin được tải lên
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg']
where id = 'product-images';
drop policy if exists "Admin upload product images" on storage.objects;
create policy "Admin upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "Admin read product images" on storage.objects;
create policy "Admin read product images" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- 6. Giới hạn tần suất. Chỉ lưu mã băm của IP/SĐT.
create table if not exists private.request_log (
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists request_log_key_idx on private.request_log (key, created_at);

create or replace function private.client_ip() returns text
language sql stable set search_path = ''
as $$
  select nullif(trim(coalesce(
    h ->> 'cf-connecting-ip',
    split_part(h ->> 'x-forwarded-for', ',', 1)
  )), '')
  from (select nullif(current_setting('request.headers', true), '')::jsonb as h) s
$$;

-- true = còn lượt (và ghi nhận một lượt), false = đã vượt giới hạn
create or replace function private.take_slot(p_kind text, p_value text, p_max int, p_window interval)
returns boolean
language plpgsql set search_path = ''
as $$
declare
  v_key text := p_kind || ':' || encode(sha256(convert_to(p_value, 'UTF8')), 'hex');
begin
  if p_value is null then return true; end if;
  -- Nhiều request song song cùng một nguồn phải xếp hàng, không lách được bộ đếm
  perform pg_advisory_xact_lock(hashtext(p_kind), hashtext(p_value));
  if (select count(*) from private.request_log
      where key = v_key and created_at > now() - p_window) >= p_max then
    return false;
  end if;
  insert into private.request_log (key) values (v_key);
  return true;
end $$;

-- 7. Kiểm tra voucher: chỉ trả lời về đúng mã được hỏi, không cho liệt kê
create or replace function public.check_voucher(p_code text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_voucher public.vouchers%rowtype;
begin
  if not private.take_slot('voucher_ip', private.client_ip(), 20, interval '10 minutes') then
    return jsonb_build_object('status', 'limited');
  end if;
  select * into v_voucher from public.vouchers where code = upper(trim(p_code));
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if v_voucher.is_used then return jsonb_build_object('status', 'used'); end if;
  return jsonb_build_object('status', 'ok', 'discount_percent', coalesce(v_voucher.discount_percent, 0));
end $$;
revoke all on function public.check_voucher(text) from public;
grant execute on function public.check_voucher(text) to anon, authenticated;

-- 8. Đặt hàng, thay cho create_order_and_decrement_stock.
-- Lỗi voucher được TRẢ VỀ thay vì raise: raise sẽ rollback cả lượt đếm, cho phép dò mã vô hạn.
create or replace function public.place_order(
  p_items jsonb,            -- [{"product_id": 1, "size": "L", "quantity": 2}]
  p_full_name text,
  p_phone text,
  p_address text,
  p_payment_method text,    -- 'COD' | 'BANK'
  p_note text default '',
  p_voucher_code text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c_max_items constant int := 10;       -- số món tối đa mỗi đơn
  c_max_per_ip constant int := 10;      -- số đơn mỗi giờ từ một IP (4G dùng chung IP nên không để quá thấp)
  c_max_per_phone constant int := 3;    -- số đơn mỗi 24 giờ từ một SĐT
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_code text := nullif(upper(trim(p_voucher_code)), '');
  v_line record;
  v_product public.products%rowtype;
  v_voucher public.vouchers%rowtype;
  v_name text;
  v_available int;
  v_total bigint := 0;
  v_items jsonb := '[]'::jsonb;
  v_order_id bigint;
begin
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_address), '') = '' then
    raise exception 'Vui lòng nhập đủ họ tên, số điện thoại và địa chỉ';
  end if;
  if length(p_full_name) > 100 or length(p_address) > 300 or length(coalesce(p_note, '')) > 500 then
    raise exception 'Thông tin nhập quá dài';
  end if;
  v_phone := regexp_replace(v_phone, '^84', '0');
  if v_phone !~ '^0[0-9]{9,10}$' then
    raise exception 'Số điện thoại không hợp lệ';
  end if;
  if p_payment_method is null or p_payment_method not in ('COD', 'BANK') then
    raise exception 'Phương thức thanh toán không hợp lệ';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Giỏ hàng đang trống';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_items) as i(product_id bigint, size text, quantity int)
    where i.product_id is null or i.size is null or i.quantity is null
       or i.quantity not between 1 and c_max_items
  ) or (
    select sum(i.quantity) from jsonb_to_recordset(p_items) as i(quantity int)
  ) > c_max_items then
    raise exception 'Mỗi đơn tối đa % sản phẩm. Cần mua nhiều hơn, vui lòng nhắn Instagram', c_max_items;
  end if;

  if v_code is not null then
    if not private.take_slot('voucher_ip', private.client_ip(), 20, interval '10 minutes') then
      return jsonb_build_object('ok', false, 'message', 'Bạn thử voucher quá nhiều lần, vui lòng đợi ít phút');
    end if;
    select * into v_voucher from public.vouchers where code = v_code for update;
    if not found then
      return jsonb_build_object('ok', false, 'message', 'Voucher không tồn tại');
    end if;
    if v_voucher.is_used then
      return jsonb_build_object('ok', false, 'message', 'Voucher đã được sử dụng');
    end if;
  end if;

  -- Đếm sau bước voucher để khách gõ sai mã không bị mất lượt đặt hàng
  if not private.take_slot('order_ip', private.client_ip(), c_max_per_ip, interval '1 hour')
     or not private.take_slot('order_phone', v_phone, c_max_per_phone, interval '24 hours') then
    raise exception 'Bạn đã đặt nhiều đơn liên tiếp. Vui lòng thử lại sau hoặc nhắn Instagram';
  end if;

  -- Gộp dòng trùng; luôn khóa theo thứ tự id để hai đơn đồng thời không deadlock
  for v_line in
    select i.product_id, i.size, sum(i.quantity)::int as quantity
    from jsonb_to_recordset(p_items) as i(product_id bigint, size text, quantity int)
    group by i.product_id, i.size
    order by i.product_id, i.size
  loop
    select * into v_product from public.products
    where id = v_line.product_id and is_active for update;
    if not found or v_product.price is null then
      raise exception 'Sản phẩm không còn bán, vui lòng xóa khỏi giỏ hàng';
    end if;
    v_name := coalesce(v_product.name, v_product.description, 'Sản phẩm');

    v_available := coalesce((v_product.stock ->> v_line.size)::int, 0);
    if v_available < v_line.quantity then
      raise exception '% size % %', v_name, v_line.size,
        case when v_available = 0 then 'đã hết hàng'
             else format('chỉ còn %s sản phẩm', v_available) end;
    end if;

    update public.products
    set stock = jsonb_set(stock, array[v_line.size], to_jsonb(v_available - v_line.quantity))
    where id = v_product.id;

    v_total := v_total + v_product.price * v_line.quantity;
    v_items := v_items || jsonb_build_object(
      'id', v_product.id::text,
      'name', upper(v_name),
      'price', 'VND ' || trim(to_char(v_product.price, '999,999,999,999')),
      'priceNumber', v_product.price,
      'image', v_product.image_url,
      'size', v_line.size,
      'quantity', v_line.quantity
    );
  end loop;

  if v_code is not null then
    update public.vouchers set is_used = true where id = v_voucher.id;
    v_total := round(v_total * (100 - coalesce(v_voucher.discount_percent, 0)) / 100.0);
  end if;

  insert into public.orders
    (full_name, phone, address, note, total_amount, payment_method, status,
     items, created_at, voucher_code, stock_status)
  values
    (upper(trim(p_full_name)), v_phone, upper(trim(p_address)),
     upper(trim(coalesce(p_note, ''))), v_total, p_payment_method,
     case p_payment_method when 'COD' then 'PENDING_COD' else 'PENDING_TRANSFER' end,
     v_items, now(), v_code, 'deducted')
  returning id into v_order_id;

  return jsonb_build_object('ok', true, 'order_id', v_order_id, 'total_amount', v_total);
end $$;
revoke all on function public.place_order(jsonb, text, text, text, text, text, text) from public;
grant execute on function public.place_order(jsonb, text, text, text, text, text, text) to anon, authenticated;

commit;
