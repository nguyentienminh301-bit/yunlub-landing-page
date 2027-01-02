import { NextResponse } from 'next/server';

// Tránh ký tự < > & làm Telegram từ chối tin nhắn HTML
const esc = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// Tiền đã về: đã nhận chuyển khoản, hoặc đã giao (COD thu tiền lúc giao).
// Đơn chuyển khoản đang giao thì đã trả tiền từ trước. Giống isMoneyIn bên trang admin.
const isMoneyIn = (status: string, method: string) =>
  status === 'paid' || status === 'delivered' || (status === 'shipping' && method === 'BANK');

type Item = { name?: string; size?: string; quantity?: number };

export async function POST(req: Request) {
  try {
    // 1. Chặn người lạ gọi vào API này
    const secret = req.headers.get('x-webhook-secret');
    if (!secret || secret !== process.env.WEBHOOK_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { type, record, old_record } = await req.json();

    // 2. Gửi khi có đơn mới (COD lẫn BANK), hoặc đúng một lần khi tiền của đơn về
    const method = String(record?.payment_method ?? '').toUpperCase();
    const newStatus = String(record?.status ?? '').trim().toLowerCase();
    const oldStatus = String(old_record?.status ?? '').trim().toLowerCase();

    const isNewOrder = type === 'INSERT';
    const isPaid = type === 'UPDATE' && !isMoneyIn(oldStatus, method) && isMoneyIn(newStatus, method);

    if (!isNewOrder && !isPaid) {
      return NextResponse.json({ skipped: true, reason: 'Status condition not met' });
    }

    // 3. Định dạng tin nhắn
    let badge = `🛒 ĐƠN MỚI (${esc(method || 'Không rõ thanh toán')})`;
    if (isPaid) badge = method === 'COD' ? '💰 ĐÃ GIAO, ĐÃ NHẬN TIỀN COD' : '💰 ĐÃ THANH TOÁN';
    else if (method === 'COD') badge = '📦 ĐƠN COD MỚI (Chờ xác nhận)';
    else if (method === 'BANK') badge = '🏦 ĐƠN CHUYỂN KHOẢN MỚI (Cần kiểm tra tiền đã vào chưa)';

    const total = Number(record.total_amount ?? 0).toLocaleString('vi-VN');

    let itemsList = 'Xem chi tiết trong Admin';
    if (Array.isArray(record.items)) {
      itemsList = record.items
        .map(
          (item: Item) =>
            `• ${esc(item.name || 'Sản phẩm')} (${esc(item.size || 'Freesize')}) x${esc(item.quantity ?? 1)}`
        )
        .join('\n');
    }

    const message = [
      `<b>${badge}</b>`,
      `Mã đơn: <b>#${esc(record.id)}</b>`,
      `Tổng tiền: <b>${total}đ</b>`,
      `Khách: ${esc(record.full_name || 'N/A')}`,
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
                  url: `https://www.yunlubgallery.com/admin?order=${record.id}`,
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