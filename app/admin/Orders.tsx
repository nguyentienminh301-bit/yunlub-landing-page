'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { formatPrice } from '../store/catalog'
import { button, buttonLight, input } from './ui'

const LIMIT = 200

interface Order {
  id: number
  created_at: string
  full_name: string | null
  phone: string | null
  address: string | null
  note: string | null
  items: { name?: string; size?: string; quantity?: number }[] | null
  total_amount: number | null
  payment_method: string | null
  status: string | null
  voucher_code: string | null
  stock_status: string | null
}

const STATUS: Record<string, string> = {
  pending_cod: 'COD, chờ giao',
  pending_transfer: 'Chờ chuyển khoản',
  paid: 'Đã nhận tiền',
  cancelled: 'Đã hủy',
  expired: 'Quá hạn, đã tự hủy',
}
const statusKey = (order: Order) => (order.status ?? '').trim().toLowerCase()

export default function Orders({ initialSearch }: { initialSearch: string }) {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [search, setSearch] = useState(initialSearch)
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('orders')
      .select('id, created_at, full_name, phone, address, note, items, total_amount, payment_method, status, voucher_code, stock_status')
      .order('id', { ascending: false })
      .limit(LIMIT)
    if (error) {
      console.error('Lỗi tải đơn hàng:', error)
      setMessage('Không tải được đơn hàng. Vui lòng thử lại.')
      return
    }
    setOrders(data)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState chỉ chạy sau khi await xong
    load()
  }, [load])

  const changeStatus = async (order: Order, status: 'paid' | 'cancelled') => {
    const restock = order.stock_status === 'deducted' ? 'Hàng sẽ được trả về kho.' : 'Đơn cũ này không tự trả kho.'
    const question =
      status === 'paid'
        ? `Xác nhận đã nhận ${formatPrice(order.total_amount ?? 0)} cho đơn #${order.id}?`
        : `Hủy đơn #${order.id}? ${restock} Không thể hoàn tác.`
    if (!window.confirm(question)) return

    setBusyId(order.id)
    setMessage('')
    // Chỉ cập nhật nếu trạng thái vẫn như đang hiển thị (đơn có thể vừa tự hủy)
    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', order.id)
      .eq('status', order.status ?? '')
      .select('id')
    if (error) {
      console.error('Lỗi cập nhật đơn:', error)
      setMessage(`Không cập nhật được đơn #${order.id}: ${error.message}`)
    } else if (!data.length) {
      setMessage(`Đơn #${order.id} vừa thay đổi ở nơi khác. Danh sách đã được tải lại.`)
    }
    await load()
    setBusyId(null)
  }

  const query = search.trim().replace(/^#/, '').toLowerCase()
  const visible = orders?.filter(
    (o) => !query || String(o.id) === query || o.phone?.includes(query) || o.full_name?.toLowerCase().includes(query)
  )

  return (
    <section>
      <div className="mb-4 flex items-end gap-3">
        <label className="flex-1">
          Tìm theo mã đơn, SĐT hoặc tên
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} className={input} />
        </label>
        <button type="button" onClick={load} className={buttonLight}>Tải lại</button>
      </div>
      <p role="alert" className="mb-3 text-red-600">{message}</p>

      {!visible && !message && <p>Đang tải…</p>}
      {visible?.length === 0 && <p className="text-neutral-500">Không có đơn nào.</p>}
      <ul className="divide-y divide-neutral-200">
        {visible?.map((order) => {
          const key = statusKey(order)
          const pending = key.startsWith('pending')
          return (
            <li key={order.id} className="py-4 grid gap-3 md:grid-cols-[1fr_auto]">
              <div className="min-w-0 space-y-1 break-words">
                <p>
                  <b>#{order.id}</b> · {STATUS[key] ?? order.status} · {formatPrice(order.total_amount ?? 0)}
                  {order.voucher_code && <span className="text-neutral-500"> · {order.voucher_code}</span>}
                </p>
                <p className="text-neutral-500">{new Date(order.created_at).toLocaleString('vi-VN')}</p>
                <p>{order.full_name} · <a href={`tel:${order.phone}`} className="underline">{order.phone}</a></p>
                <p>{order.address}</p>
                {order.note && <p className="text-neutral-500">Ghi chú: {order.note}</p>}
                <ul>
                  {(Array.isArray(order.items) ? order.items : []).map((item, i) => (
                    <li key={i}>{item.name} ({item.size}) × {item.quantity}</li>
                  ))}
                </ul>
              </div>
              {(pending || key === 'paid') && (
                <div className="flex items-start gap-2">
                  {pending && (
                    <button type="button" disabled={busyId !== null} onClick={() => changeStatus(order, 'paid')} className={button}>
                      Đã nhận tiền
                    </button>
                  )}
                  <button type="button" disabled={busyId !== null} onClick={() => changeStatus(order, 'cancelled')} className={buttonLight}>
                    Hủy đơn
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {orders?.length === LIMIT && <p className="mt-4 text-neutral-500">Chỉ hiện {LIMIT} đơn mới nhất.</p>}
    </section>
  )
}
