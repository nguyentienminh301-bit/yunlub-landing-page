import { NextResponse } from 'next/server';

// Tránh ký tự < > & làm Telegram từ chối tin nhắn HTML
const esc = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

type Item = { name?: string; size?: string; qty?: number; quantity?: number };

export async function POST(req: Request) {
  try {
    // 1. Chặn người lạ gọi vào API này
    const secret = req.headers.get('x-webhook-secret');
    if (!secret || secret !== process.env.WEBHOOK_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { type, record, old_record } = await req.json();

    // 2. Điều kiện gửi thông báo (không phân biệt hoa/thường)
    const method = String(record?.payment_method ?? '').toLowerCase();
    const newStatus = String(record?.status ?? '').toLowerCase();
    const oldStatus = String(old_record?.status ?? '').toLowerCase();

    const isNewCod = type === 'INSERT' && method === 'cod';
    const isPaid = type === 'UPDATE' && oldStatus !== 'paid' && newStatus === 'paid';

    if (!isNewCod && !isPaid) {
      return NextResponse.json({ skipped: true, reason: 'Status condition not met' });
    }

    // 3. Định dạng tin nhắn
    const badge = isPaid ? '💰 ĐÃ THANH TOÁN' : '📦 ĐƠN COD MỚI (Chờ xác nhận)';
    const total = Number(record.total_price ?? 0).toLocaleString('vi-VN');

    let itemsList = 'Xem chi tiết trong Admin';
    if (Array.isArray(record.items)) {
      itemsList = record.items
        .map((item: Item) => {
          const qty = item.qty ?? item.quantity ?? 1;
          return `• ${esc(item.name || 'Sản phẩm')} (${esc(item.size || 'Freesize')}) x${qty}`;
        })
        .join('\n');
    }

    const message = [
      `<b>${badge}</b>`,
      `Mã đơn: <b>#${esc(record.order_code || record.id)}</b>`,
      `Tổng tiền: <b>${total}đ</b>`,
      `Khách: ${esc(record.customer_name || 'N/A')}`,
      `SĐT: <code>${esc(record.phone || 'N/A')}</code>`,
      `\n<b>Sản phẩm:</b>\n${itemsList}`,
    ].join('\n');

    // 4. Gửi sang Telegram kèm nút mở Admin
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