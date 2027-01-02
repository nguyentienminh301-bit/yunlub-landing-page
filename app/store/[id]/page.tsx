'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCart } from '../../CartProvider'
import { useProducts } from '../ProductsProvider'
import { formatPrice, isOutOfStock, normalize, sortSizes, type Product } from '../catalog'
import RecommendedProducts from './RecommendedProducts'
import SizeGuide from './SizeGuide'

const SHIPPING_TAB = {
  label: 'Shipping & returns',
  content: (
    <>
      <p>Thanh toán khi nhận hàng (COD) hoặc chuyển khoản ngân hàng.</p>
      <ul className="mt-5 list-disc pl-3.5">
        <li>Đổi size trong 7 ngày, khách chịu phí ship 2 chiều. Không áp dụng cho hàng giảm giá, mua bằng voucher, phụ kiện, đồ lót và tất.</li>
        <li>Hàng lỗi, giao sai hoặc thiếu: Yunlub chịu 100% phí ship.</li>
        <li>Hoàn tiền khi lỗi từ shop và hết hàng để đổi.</li>
      </ul>
      <p className="mt-2">
        <Link href="/store/policy" className="underline underline-offset-2 hover:opacity-60">Xem chính sách đầy đủ</Link>
      </p>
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
}

function productTabs({ details, care }: Product) {
  const lines = details?.split('\n').map((line) => line.trim()).filter(Boolean) ?? []
  if (!lines.length && !care) return [SHIPPING_TAB]
  return [
    {
      label: 'Product information',
      content: (
        <>
          {lines.length > 0 && (
            <ul className="list-disc pl-3.5">
              {lines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          )}
          {care && <p className="mt-5 whitespace-pre-line">{care}</p>}
        </>
      ),
    },
    SHIPPING_TAB,
  ]
}

function ProductInfo({ product }: { product: Product }) {
  const { addToCart } = useCart()
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [needsSize, setNeedsSize] = useState(false)
  const [activeTab, setActiveTab] = useState(0)

  const sizes = sortSizes(product.stock)
  const tabs = productTabs(product)
  const soldOut = isOutOfStock(product)

  const handleAddToCart = () => {
    if (!selectedSize) {
      setNeedsSize(true)
      return
    }
    addToCart({
      id: String(product.id),
      name: product.name.toUpperCase(),
      price: `VND ${product.price.toLocaleString()}`,
      priceNumber: product.price,
      image: product.image_url,
      size: selectedSize,
      quantity: 1,
    })
  }

  return (
    <div className="px-4 pt-7 pb-14 md:px-7 md:py-10 md:flex md:items-center">
      <div className="w-full md:max-w-[312px]">
        <div className="flex justify-between gap-4">
          <h1 className="uppercase">{product.name}</h1>
          <p>{formatPrice(product.price)}</p>
        </div>
        <p className="text-[#828283]">{product.category}</p>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div role="group" aria-label="Size" className="-ml-1 flex flex-wrap gap-1">
            {sizes.map(([size, stock]) => (
              <button
                key={size}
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
            {product.size_guide.length > 0 && (
              <SizeGuide
                tables={product.size_guide}
                showShortsDiagram={normalize(product.category) === 'shorts'}
              />
            )}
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
          {tabs.map((tab, i) => (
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
          {tabs[activeTab].content}
        </div>
      </div>
    </div>
  )
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  // Danh sách dùng luôn cho mục Recommended products
  const { products, status } = useProducts()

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

  const rackImages = [product.rack_side, product.rack_front].filter((src) => src !== null)
  const gallery = [...rackImages, ...product.images]

  return (
    <div className="pt-12 text-[13px] leading-4 md:text-xs md:leading-[15px]">
      {/* Desktop: ảnh chính | thông tin, bên dưới là các ảnh còn lại. Mobile: ảnh, thông tin, lưới 2 cột */}
      <div className="grid md:grid-cols-2 gap-0.5">
        <div className="aspect-[4/5] bg-[#f7f7f7]">
          <img src={product.image_url} alt={product.name} className="w-full h-full object-contain" />
        </div>
        <ProductInfo key={product.id} product={product} />
      </div>

      {gallery.length > 0 && (
        <div className="mt-0.5 grid grid-cols-2 gap-0.5">
          {gallery.map((src) => (
            <div key={src} className="aspect-[4/5] bg-[#f7f7f7]">
              <img src={src} alt={product.name} loading="lazy" className={`w-full h-full object-contain ${rackImages.includes(src) ? 'p-[8%]' : ''}`} />
            </div>
          ))}
        </div>
      )}

      <RecommendedProducts products={products.filter((p) => p.id !== product.id)} />
    </div>
  )
}
