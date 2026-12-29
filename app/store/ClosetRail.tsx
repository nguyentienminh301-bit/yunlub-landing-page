'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatPrice, type Product } from './catalog'
import styles from './ClosetRail.module.css'

const HANGER_COUNT = 7

// Mạng chậm thì chỉ chờ ảnh tối đa chừng này rồi vẫn cho đồ trượt vào
const IMAGE_WAIT = 2500

const loadImage = (src: string) =>
  new Promise<void>((resolve) => {
    const img = new Image()
    img.onload = img.onerror = () => resolve()
    img.src = src
  })

function Garment({ product, view }: { product: Product; view: 'front' | 'side' }) {
  const rack = view === 'front' ? product.rack_front : product.rack_side
  return (
    <span className={`${styles.face} ${styles[view]}`}>
      {rack ? (
        <img src={rack} alt="" draggable={false} />
      ) : (
        <>
          <img src={product.image_url} alt="" draggable={false} className={styles.fallback} />
          <img src="/rack/hanger.webp" alt="" draggable={false} />
        </>
      )}
    </span>
  )
}

export default function ClosetRail({ products }: { products: Product[] }) {
  const [active, setActive] = useState(Math.floor(HANGER_COUNT / 2))
  // loading: chờ ảnh → entering: từng món trượt từ phải sang → settled: món ở giữa xoay ra, bắt đầu tương tác
  const [phase, setPhase] = useState<'loading' | 'entering' | 'settled'>('loading')

  useEffect(() => {
    if (!products.length) return
    let cancelled = false
    const sources = products
      .slice(0, HANGER_COUNT)
      .flatMap((product) =>
        product.rack_front && product.rack_side
          ? [product.rack_front, product.rack_side]
          : [product.image_url, '/rack/hanger.webp']
      )
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, IMAGE_WAIT))
    Promise.race([Promise.all(sources.map(loadImage)), timeout]).then(() => {
      // Danh sách được tải lại ngầm thì không chạy lại animation trượt vào
      if (!cancelled) setPhase((current) => (current === 'loading' ? 'entering' : current))
    })
    return () => {
      cancelled = true
    }
  }, [products])

  // Brand còn ít mẫu thì treo lặp lại cho đầy sào, đủ 7 mẫu thì mỗi móc một mẫu
  const hangers = products.length
    ? Array.from({ length: HANGER_COUNT }, (_, i) => products[i % products.length])
    : []
  const current = hangers[active]
  const step = (delta: number) => setActive((i) => (i + delta + HANGER_COUNT) % HANGER_COUNT)

  return (
    <section
      className={styles.hero}
      style={{ '--n': HANGER_COUNT } as React.CSSProperties}
      aria-label="Sào đồ Yunlub Gallery"
    >
      <div className={styles.rod} />

      <div className={`${styles.rail} ${styles[phase]}`}>
        {hangers.map((product, i) => (
          <Link
            key={i}
            href={`/store/${product.id}`}
            aria-label={product.name}
            className={`${styles.item} ${i === active ? styles.wide : ''} ${phase === 'settled' && i === active ? styles.active : ''}`}
            style={{ '--i': i } as React.CSSProperties}
            onAnimationEnd={(e) => {
              // Bỏ qua animation đung đưa nổi lên từ món đồ bên trong
              if (i === HANGER_COUNT - 1 && e.target === e.currentTarget) setPhase('settled')
            }}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setActive(i)
            }}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible')) setActive(i)
            }}
            onClick={(e) => {
              // Cảm ứng: chạm lần đầu để xoay món đồ, chạm lần nữa để mở
              if (i !== active) {
                e.preventDefault()
                setActive(i)
              }
            }}
          >
            <Garment product={product} view="side" />
            <Garment product={product} view="front" />
          </Link>
        ))}
      </div>

      <div className={styles.controls}>
        {current && (
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => step(-1)} aria-label="Món trước" className="p-2 hover:opacity-60">
              ←
            </button>
            <Link href={`/store/${current.id}`} className="uppercase text-center hover:opacity-60">
              {current.name}
              <span className="ml-3">{formatPrice(current.price)}</span>
            </Link>
            <button type="button" onClick={() => step(1)} aria-label="Món tiếp theo" className="p-2 hover:opacity-60">
              →
            </button>
          </div>
        )}
        <a
          href="#products"
          className="w-[126px] py-[7px] text-center uppercase tracking-[0.05em] border border-black bg-black/40 hover:bg-black transition-colors"
        >
          Shop
        </a>
      </div>
    </section>
  )
}
