'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { fetchProducts, type Product } from './catalog'

type Status = 'loading' | 'ready' | 'error'

const ProductsContext = createContext<{ products: Product[]; status: Status }>({
  products: [],
  status: 'loading',
})

export const useProducts = () => useContext(ProductsContext)

// Header, trang chủ store và trang chi tiết dùng chung một lần tải
export default function ProductsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [state, setState] = useState<{ products: Product[]; status: Status }>({
    products: [],
    status: 'loading',
  })

  // Chuyển trang thì tải lại ngầm để tồn kho luôn mới, trong lúc đó vẫn hiện dữ liệu cũ
  useEffect(() => {
    let cancelled = false
    fetchProducts()
      // Admin đang đăng nhập đọc được cả sản phẩm ẩn, nên vẫn phải lọc ở đây
      .then((all) => {
        if (!cancelled) setState({ products: all.filter((p) => p.is_active), status: 'ready' })
      })
      .catch((error) => {
        console.error('Lỗi khi tải sản phẩm từ Supabase:', error)
        if (!cancelled) setState((old) => (old.status === 'ready' ? old : { ...old, status: 'error' }))
      })
    return () => {
      cancelled = true
    }
  }, [pathname])

  return <ProductsContext.Provider value={state}>{children}</ProductsContext.Provider>
}
