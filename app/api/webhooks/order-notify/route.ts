import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    // 1. Chặn người lạ gọi bừa vào API này
    const secret = req.headers.get('x-webhook-secret');
    if (!secret || secret !== process.env.WEBHOOK_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await req.json();
    const { type, record, old_record } = payload;

    // 2. Điều kiện nổ thông báo:
    // - Đơn COD mới tạo (INSERT + status = 'pending_confirmation')
    // - HOẶC đơn chuyển khoản PayOS vừa đổi sang 'paid' (UPDATE)
    const isNewCod =
      type === 'INSERT' &&
      record?.payment_method === 'cod' &&
      record?.status === 'pending_confirmation';

    const isPaidPayOS =
      type === 'UPDATE' &&
      old_record?.status !== 'paid' &&
      record?.status === 'paid';

    if (!isNewCod && !isPaidPayOS) {
      return NextResponse.json({ skipped: true, reason: 'Status condition not met' });
    }

    // 3. Định dạng nội dung tin nhắn
    const badge = isPaidPayOS
      ? '💰 ĐÃ THANH TOÁN (VietQR)'
      : '📦 ĐƠN COD MỚI (Chờ xác nhận)';

    const total = Number(record.total_price ?? 0).toLocaleString('vi-VN');

    let itemsList = 'Xem chi tiết trong Admin';
    if (Array.isArray(record.items)) {
      itemsList = record.items
        .map((item: { name?: string; size?: string; qty?: number; quantity?: number }) => {
          const qty = item.qty ?? item.quantity ?? 1;
          return `• ${item.name || 'Sản phẩm'} (${item.size || 'Freesize'}) x${qty}`;
        })
        .join('\n');
    }

    const message = [
      `<b>${badge}</b>`,
      `Mã đơn: <b>#${record.order_code || record.id}</b>`,
      `Tổng tiền: <b>${total}đ</b>`,
      `Khách: ${record.customer_name || 'N/A'}`,
      `SĐT: <code>${record.phone || 'N/A'}</code>`,
      `\n<b>Sản phẩm:</b>\n${itemsList}`,
    ].join('\n');

    // 4. Gửi sang Telegram kèm nút bấm mở thẳng Admin
    const tgRes = await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: 'Mở đơn trên Admin',
                  url: `https://admin.yunlubgallery.com/orders/${record.id}`,
                },
              ],
            ],
          },
        }),
      }
    );

    if (!tgRes.ok) {
      const errorText = await tgRes.text();
      return NextResponse.json({ error: errorText }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error' },
      { status: 500 }
    );
  }
}