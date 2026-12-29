'use client'

import { useCallback, useEffect, useState } from 'react'
import { fetchProducts, formatPrice, menuCategories, sortSizes, type Product } from '../store/catalog'
import ProductForm from './ProductForm'
import { button, buttonLight } from './ui'

export default function Products() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    try {
      setProducts(await fetchProducts())
    } catch (error) {
      console.error('Lỗi tải sản phẩm:', error)
      setMessage('Không tải được sản phẩm. Vui lòng thử lại.')
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState chỉ chạy sau khi await xong
    load()
  }, [load])

  if (editing) {
    return (
      <ProductForm
        product={editing === 'new' ? null : editing}
        categories={menuCategories(products ?? []).filter((category) => category !== 'All')}
        onClose={(saved) => {
          setEditing(null)
          setMessage(saved ? 'Đã lưu.' : '')
          load() // cả khi hủy, vì tồn kho có thể đã đổi trong lúc mở form
        }}
      />
    )
  }

  return (
    <section>
      <div className="mb-4 flex items-center gap-4">
        <button type="button" disabled={!products} onClick={() => setEditing('new')} className={button}>Thêm sản phẩm</button>
        <p role="status">{message}</p>
      </div>
      {!products && !message && <p>Đang tải…</p>}
      <ul className="divide-y divide-neutral-200">
        {products?.map((product) => (
          <li key={product.id} className="py-4 flex items-center gap-4">
            <img src={product.image_url} alt="" className="size-16 shrink-0 bg-neutral-100 object-contain" />
            <div className="min-w-0 flex-1">
              <p>
                <b>{product.name}</b>
                {!product.is_active && <span className="ml-2 text-neutral-500">(đang ẩn)</span>}
              </p>
              <p>{formatPrice(product.price)} · {product.category}</p>
              <p className="text-neutral-500">
                {sortSizes(product.stock).map(([size, quantity]) => `${size}: ${quantity}`).join('  ·  ') || 'Chưa nhập kho'}
              </p>
            </div>
            <button type="button" onClick={() => setEditing(product)} className={buttonLight}>Sửa</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
