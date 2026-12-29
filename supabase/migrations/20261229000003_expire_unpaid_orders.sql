-- ĐỢT 3: chạy sau khi đã đăng nhập được /admin, vì từ lúc này
-- đơn chuyển khoản không được bấm "Đã nhận tiền" trong 24 giờ sẽ tự hủy và trả kho.
create extension if not exists pg_cron;

begin;

create or replace function private.expire_unpaid_orders() returns int
language plpgsql set search_path = ''
as $$
declare
  v_count int;
begin
  -- Khóa sản phẩm theo thứ tự id trước, giống place_order, để không deadlock với khách đang đặt
  perform 1 from public.products order by id for update;

  -- stock_status = 'deducted' bỏ qua đơn cũ chưa từng trừ kho. Trigger orders_restore_stock sẽ trả kho.
  update public.orders set status = 'expired'
  where payment_method = 'BANK'
    and status = 'PENDING_TRANSFER'
    and stock_status = 'deducted'
    and created_at < now() - interval '24 hours';
  get diagnostics v_count = row_count;

  delete from private.request_log where created_at < now() - interval '2 days';
  return v_count;
end $$;

-- Trùng tên thì ghi đè, nên chạy lại file này không tạo lịch thứ hai
select cron.schedule('expire-unpaid-orders', '*/15 * * * *', 'select private.expire_unpaid_orders()');

commit;
