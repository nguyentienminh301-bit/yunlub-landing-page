begin;

-- 1. products: tồn kho theo size nằm ngay trên dòng sản phẩm, vd {"M": 10, "L": 26}
alter table public.products add column if not exists stock jsonb not null default '{}'::jsonb;

update public.products p
set stock = v.stock
from (
  select product_id, jsonb_object_agg(size, greatest(coalesce(stock, 0), 0)) as stock
  from public.product_variants
  where size is not null
  group by product_id
) v
where v.product_id = p.id and p.stock = '{}'::jsonb;

-- Tương đương CHECK (stock >= 0), áp cho từng size: phải là số nguyên không âm
alter table public.products drop constraint if exists products_stock_check;
alter table public.products add constraint products_stock_check check (
  jsonb_typeof(stock) = 'object'
  and not jsonb_path_exists(stock, 'strict $.* ? (@.type() != "number")', '{}', true)
  and not jsonb_path_exists(stock, 'strict $.* ? (@ < 0 || @.floor() != @)', '{}', true)
);

-- 2. orders: thêm voucher và dấu vết trừ kho (null = đơn cũ, trigger sẽ không đụng tới)
alter table public.orders add column if not exists voucher_code text;
alter table public.orders add column if not exists stock_status text
  check (stock_status in ('deducted', 'restored'));

-- 3. RPC đặt hàng. Cả hàm là một transaction: raise exception ở đâu thì rollback toàn bộ.
create or replace function public.create_order_and_decrement_stock(
  p_items jsonb,            -- [{"product_id": 1, "size": "L", "quantity": 2}]
  p_full_name text,
  p_phone text,
  p_address text,
  p_payment_method text,    -- 'COD' | 'BANK'
  p_note text default '',
  p_voucher_code text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_line record;
  v_product public.products%rowtype;
  v_voucher public.vouchers%rowtype;
  v_code text := nullif(upper(trim(p_voucher_code)), '');
  v_available int;
  v_total bigint := 0;
  v_items jsonb := '[]'::jsonb;
  v_order_id bigint;
begin
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_phone), '') = ''
     or coalesce(trim(p_address), '') = '' then
    raise exception 'Vui lòng nhập đủ họ tên, số điện thoại và địa chỉ';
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
       or i.quantity not between 1 and 100
  ) then
    raise exception 'Sản phẩm hoặc số lượng trong giỏ không hợp lệ';
  end if;

  -- Gộp dòng trùng; luôn khóa theo thứ tự id để hai đơn đồng thời không deadlock
  for v_line in
    select i.product_id, i.size, sum(i.quantity)::int as quantity
    from jsonb_to_recordset(p_items) as i(product_id bigint, size text, quantity int)
    group by i.product_id, i.size
    order by i.product_id, i.size
  loop
    select * into v_product from public.products where id = v_line.product_id for update;
    if not found or v_product.price is null then
      raise exception 'Sản phẩm không còn bán, vui lòng xóa khỏi giỏ hàng';
    end if;

    v_available := coalesce((v_product.stock ->> v_line.size)::int, 0);
    if v_available < v_line.quantity then
      raise exception '% size % %', v_product.description, v_line.size,
        case when v_available = 0 then 'đã hết hàng'
             else format('chỉ còn %s sản phẩm', v_available) end;
    end if;

    update public.products
    set stock = jsonb_set(stock, array[v_line.size], to_jsonb(v_available - v_line.quantity))
    where id = v_product.id;

    v_total := v_total + v_product.price * v_line.quantity;
    -- Giữ nguyên cấu trúc items của các đơn cũ
    v_items := v_items || jsonb_build_object(
      'id', v_product.id::text,
      'name', upper(v_product.description),
      'price', 'VND ' || trim(to_char(v_product.price, '999,999,999,999')),
      'priceNumber', v_product.price,
      'image', v_product.image_url,
      'size', v_line.size,
      'quantity', v_line.quantity
    );
  end loop;

  if v_code is not null then
    select * into v_voucher from public.vouchers where code = v_code for update;
    if not found then raise exception 'Voucher không tồn tại'; end if;
    if v_voucher.is_used then raise exception 'Voucher đã được sử dụng'; end if;
    update public.vouchers set is_used = true where id = v_voucher.id;
    v_total := round(v_total * (100 - v_voucher.discount_percent) / 100.0);
  end if;

  insert into public.orders
    (full_name, phone, address, note, total_amount, payment_method, status,
     items, created_at, voucher_code, stock_status)
  values
    (upper(trim(p_full_name)), trim(p_phone), upper(trim(p_address)),
     upper(trim(coalesce(p_note, ''))), v_total, p_payment_method,
     case p_payment_method when 'COD' then 'PENDING_COD' else 'PENDING_TRANSFER' end,
     v_items, now(), v_code, 'deducted')
  returning id into v_order_id;

  return jsonb_build_object('order_id', v_order_id, 'total_amount', v_total);
end;
$$;

revoke all on function public.create_order_and_decrement_stock(jsonb, text, text, text, text, text, text) from public;
grant execute on function public.create_order_and_decrement_stock(jsonb, text, text, text, text, text, text) to anon, authenticated;

-- 4. Trigger hoàn kho khi status đổi sang cancelled / expired (không phân biệt hoa thường)
create or replace function public.restore_stock_on_cancel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_closed boolean := coalesce(lower(trim(new.status)) in ('cancelled', 'expired'), false);
  v_line record;
begin
  if v_closed and old.stock_status = 'deducted' then
    for v_line in
      select i.id, i.size, i.quantity
      from jsonb_to_recordset(old.items) as i(id bigint, size text, quantity int)
      order by i.id, i.size
    loop
      update public.products
      set stock = jsonb_set(stock, array[v_line.size],
                    to_jsonb(coalesce((stock ->> v_line.size)::int, 0) + v_line.quantity))
      where id = v_line.id;
    end loop;
    new.stock_status := 'restored';
  elsif not v_closed and old.stock_status = 'restored' then
    raise exception 'Đơn % đã hủy và hoàn kho, không thể mở lại. Hãy tạo đơn mới.', old.id;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_restore_stock on public.orders;
create trigger orders_restore_stock
  before update of status on public.orders
  for each row execute function public.restore_stock_on_cancel();

commit;
