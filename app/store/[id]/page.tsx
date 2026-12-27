'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { supabase } from '../../../lib/supabase'
import { useCart } from '../../CartProvider'
import { formatPrice, RACK_IMAGES, type Product } from '../catalog'
import RecommendedProducts from './RecommendedProducts'
import SizeGuide from './SizeGuide'

interface ProductDetail extends Product {
  product_variants: { id: number; size: string; stock: number }[]
}

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

const TABS = [
  {
    label: 'Product information',
    content: (
      <>
        <ul className="list-disc pl-3.5">
          <li>Vải mesh hai lớp dày dặn</li>
          <li>Kết cấu lưới thoáng khí</li>
          <li>Túi hai bên sâu và tiện dụng</li>
        </ul>
        <p className="mt-5">Giặt lạnh. Không tẩy. Phơi tự nhiên.</p>
      </>
    ),
  },
  {
    label: 'Shipping & returns',
    content: (
      <>
        <p>Thanh toán khi nhận hàng (COD) hoặc chuyển khoản ngân hàng.</p>
        <p className="mt-5">
          Cần hỗ trợ về giao hàng hoặc đổi trả, vui lòng nhắn{' '}
          <a
            href="https://www.instagram.com/yunlubgallery/"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:opacity-60"
          >
            Instagram Yunlub Gallery
          </a>
          .
        </p>
      </>
    ),
  },
]

function ProductInfo({ product }: { product: ProductDetail }) {
  const { addToCart } = useCart()
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [needsSize, setNeedsSize] = useState(false)
  const [activeTab, setActiveTab] = useState(0)

  const variants = [...product.product_variants].sort(
    (a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)
  )
  const soldOut = variants.every((v) => v.stock <= 0)

  const handleAddToCart = () => {
    if (!selectedSize) {
      setNeedsSize(true)
      return
    }
    addToCart({
      id: String(product.id),
      name: (product.description || 'PRODUCT').toUpperCase(),
      price: `VND ${product.price.toLocaleString()}`,
      priceNumber: product.price,
      image: product.image_url || '',
      size: selectedSize,
      quantity: 1,
    })
  }

  return (
    <div className="px-4 pt-7 pb-14 md:px-7 md:py-10 md:flex md:items-center">
      <div className="w-full md:max-w-[312px]">
        <div className="flex justify-between gap-4">
          <h1 className="uppercase">{product.description}</h1>
          <p>{formatPrice(product.price)}</p>
        </div>
        <p className="text-[#828283]">{product.category}</p>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div role="group" aria-label="Size" className="-ml-1 flex flex-wrap gap-1">
            {variants.map(({ id, size, stock }) => (
              <button
                key={id}
                type="button"
                disabled={stock <= 0}
                aria-pressed={selectedSize === size}
                onClick={() => {
                  setSelectedSize(size)
                  setNeedsSize(false)
                }}
                className={`min-w-9 md:min-w-7 px-1 py-1 md:py-0.5 text-center disabled:text-[#bdbdbd] disabled:line-through enabled:hover:bg-[#f2f2f2] ${
                  selectedSize === size ? 'bg-[#f2f2f2]' : ''
                }`}
              >
                {size}
              </button>
            ))}
          </div>
          <div className="py-1 md:py-0.5">
            <SizeGuide />
          </div>
        </div>

        <button
          type="button"
          disabled={soldOut}
          onClick={handleAddToCart}
          className="mt-6 w-full h-11 md:h-[38px] flex items-center justify-center gap-2 bg-black text-white uppercase tracking-[0.05em] enabled:hover:bg-[#333] disabled:bg-[#f2f2f2] disabled:text-[#828283]"
        >
          {!soldOut && (
            <svg viewBox="0 0 14 16" aria-hidden="true" className="h-3.5 md:h-3 fill-none stroke-current">
              <path d="M.5 4.5h13v11H.5zM4 6.5V3.4a3 3 0 0 1 6 0v3.1" />
            </svg>
          )}
          {soldOut ? 'Out of stock' : selectedSize ? 'Add to cart' : 'Select options'}
        </button>
        <p role="status" className="mt-2 min-h-4 text-center">
          {needsSize && 'Vui lòng chọn size'}
        </p>

        <div role="tablist" className="mt-5 flex gap-3 md:gap-2">
          {TABS.map((tab, i) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              id={`tab-${i}`}
              aria-selected={activeTab === i}
              aria-controls="tab-panel"
              onClick={() => setActiveTab(i)}
              className={`pb-1 border-b uppercase tracking-[0.03em] ${
                activeTab === i ? 'border-black' : 'border-transparent hover:opacity-60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${activeTab}`} className="mt-5 min-h-28">
          {TABS[activeTab].content}
        </div>
      </div>
    </div>
  )
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [products, setProducts] = useState<ProductDetail[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  // Tải cả danh sách để dùng luôn cho mục Recommended products
  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, price, image_url, description, category, product_variants(id, size, stock)')
        .order('id')
      if (error) {
        console.error('Lỗi khi tải chi tiết sản phẩm:', error)
        setStatus('error')
        return
      }
      setProducts(data ?? [])
      setStatus('ready')
    }
    fetchProducts()
  }, [])

  if (status === 'loading') {
    return (
      <div aria-busy="true" className="pt-12 grid md:grid-cols-2 gap-0.5">
        <div className="aspect-[4/5] bg-[#f7f7f7] animate-pulse" />
      </div>
    )
  }

  const product = products.find((p) => p.id === Number(id))

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-[#828283]">{status === 'error' ? 'Could not load product' : 'Product not found'}</p>
        <Link href="/store" className="uppercase underline underline-offset-2">Back to store</Link>
      </div>
    )
  }

  const rack = RACK_IMAGES[product.id]
  const gallery = rack ? [rack.side, rack.front] : []

  return (
    <div className="pt-12 text-[13px] leading-4 md:text-xs md:leading-[15px]">
      {/* Desktop: ảnh chính | thông tin, bên dưới là các ảnh còn lại. Mobile: ảnh, thông tin, lưới 2 cột */}
      <div className="grid md:grid-cols-2 gap-0.5">
        <div className="aspect-[4/5] bg-[#f7f7f7]">
          <img src={product.image_url} alt={product.description} className="w-full h-full object-contain" />
        </div>
        <ProductInfo key={product.id} product={product} />
      </div>

      {gallery.length > 0 && (
        <div className="mt-0.5 grid grid-cols-2 gap-0.5">
          {gallery.map((src) => (
            <div key={src} className="aspect-[4/5] bg-[#f7f7f7]">
              <img src={src} alt={product.description} loading="lazy" className="w-full h-full object-contain p-[8%]" />
            </div>
          ))}
        </div>
      )}

      <RecommendedProducts products={products.filter((p) => p.id !== product.id)} />
    </div>
  )
}
