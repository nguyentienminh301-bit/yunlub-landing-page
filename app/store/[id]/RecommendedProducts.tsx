'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { formatPrice, type Product } from '../catalog'

export default function RecommendedProducts({ products }: { products: Product[] }) {
  const track = useRef<HTMLDivElement>(null)
  // Tỉ lệ phần đang nhìn thấy và vị trí cuộn (0..1), dùng cho thanh chỉ báo
  const [view, setView] = useState({ size: 1, start: 0 })

  useEffect(() => {
    const el = track.current
    if (!el) return
    const measure = () =>
      setView({ size: el.clientWidth / el.scrollWidth, start: el.scrollLeft / el.scrollWidth })
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    el.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', measure)
    }
  }, [products.length])

  if (!products.length) return null

  const scrollable = view.size < 0.99
  const step = (direction: number) => {
    const el = track.current
    el?.scrollBy({ left: direction * (el.clientWidth / 2), behavior: 'smooth' })
  }

  return (
    <section aria-label="Recommended products" className="pt-20 md:pt-6 pb-14 md:pb-9">
      <h2 className="mb-9 md:mb-5 text-center uppercase">Recommended products</h2>

      <div className="relative">
        <div ref={track} className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none">
          {products.map((product) => (
            <Link key={product.id} href={`/store/${product.id}`} className="w-1/2 md:w-1/4 shrink-0 snap-start">
              <div className="aspect-[100/128] bg-[#f7f7f7]">
                <img src={product.image_url} alt="" loading="lazy" className="w-full h-full object-contain" />
              </div>
              <div className="px-4 md:px-2.5 pt-3.5 md:pt-2 md:flex md:justify-between md:gap-3">
                <div className="min-w-0">
                  <h3 className="uppercase">{product.description}</h3>
                  <p className="text-[#828283]">{product.category}</p>
                </div>
                <p className="mt-2 md:mt-0">{formatPrice(product.price)}</p>
              </div>
            </Link>
          ))}
        </div>

        {scrollable &&
          [-1, 1].map((direction) => (
            <button
              key={direction}
              type="button"
              onClick={() => step(direction)}
              aria-label={direction < 0 ? 'Sản phẩm trước' : 'Sản phẩm tiếp theo'}
              // Mobile: ảnh cao 64vw nên nút nằm giữa ảnh ở 32vw. Desktop: 16vw
              className={`absolute top-[32vw] md:top-[16vw] -translate-y-1/2 p-2 ${direction < 0 ? 'left-0' : 'right-0'}`}
            >
              <svg viewBox="0 0 10 18" aria-hidden="true" className="h-4 fill-none stroke-black">
                <path d={direction < 0 ? 'M9 1 1 9l8 8' : 'm1 1 8 8-8 8'} />
              </svg>
            </button>
          ))}
      </div>

      {scrollable && (
        <div className="relative mx-auto mt-7 md:mt-5 h-0.5 w-15 md:w-6 bg-[#e5e5e5]">
          <div
            className="absolute inset-y-0 bg-black"
            style={{ width: `${view.size * 100}%`, left: `${view.start * 100}%` }}
          />
        </div>
      )}
    </section>
  )
}
