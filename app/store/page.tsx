'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import ClosetRail from './ClosetRail'
import InstagramFeed from './InstagramFeed'
import { formatPrice, isOutOfStock, RACK_IMAGES, type Product } from './catalog'

const normalize = (value: string | null | undefined) => value?.toLowerCase().replace(/\s+/g, '') ?? ''

function matchesCategory(product: Product, category: string) {
  const active = normalize(category)
  if (!active || active === 'all') return true
  const productCategory = normalize(product.category)
  if (active === 'bottoms') return ['bottoms', 'shorts'].includes(productCategory)
  return productCategory === active
}

function ProductCard({ product }: { product: Product }) {
  const hoverImage = RACK_IMAGES[product.id]?.side
  return (
    <Link href={`/store/${product.id}`} className="group block">
      <div className="relative aspect-square overflow-hidden">
        <img
          src={product.image_url}
          alt={product.description}
          className={`absolute inset-0 w-full h-full object-contain ${hoverImage ? 'md:group-hover:opacity-0' : ''}`}
        />
        {hoverImage && (
          <img
            src={hoverImage}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-contain p-[4%] opacity-0 md:group-hover:opacity-100"
          />
        )}
        {isOutOfStock(product) && <span className="absolute left-0 bottom-0 text-[#828283]">Out of Stock</span>}
      </div>
      <h2 className="mt-5 md:mt-8 uppercase">{product.description}</h2>
      <p className="mt-1.5">{formatPrice(product.price)}</p>
    </Link>
  )
}

function Store() {
  const searchParams = useSearchParams()
  const category = searchParams.get('category') ?? ''
  const query = searchParams.get('q') ?? ''
  const [products, setProducts] = useState<Product[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase.from('products').select('*').order('id')
      if (error) {
        console.error('Lỗi khi tải sản phẩm từ Supabase:', error)
        setStatus('error')
        return
      }
      setProducts(data ?? [])
      setStatus('ready')
    }
    fetchProducts()
  }, [])

  const visible = products.filter(
    (p) => matchesCategory(p, category) && p.description?.toLowerCase().includes(query.toLowerCase())
  )
  const filterLabel = query ? `“${query}”` : category

  return (
    <>
      <ClosetRail products={products} />

      <section id="products" className="scroll-mt-12">
        {filterLabel && (
          <div className="px-3 py-3 flex justify-between uppercase tracking-[0.05em]">
            <span>{filterLabel}</span>
            <Link href="/store#products" className="text-[#828283] hover:text-black">Clear</Link>
          </div>
        )}

        {/* Lưới 2 cột (mobile) / 4 cột (từ md), nền trắng, có khoảng cách giữa các sản phẩm */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 md:gap-x-[3vw] gap-y-10 md:gap-y-16 px-4 md:px-[4vw] pt-8 md:pt-10 md:text-[13px]">
          {status === 'loading'
            ? [1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-square mb-14 bg-[#f7f7f7] animate-pulse" />
              ))
            : visible.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>

        {status !== 'loading' && (
          <div className="py-10 flex justify-center">
            <span className="border border-[#bdbdbd] text-[#858585] px-3 py-1.5 uppercase tracking-[0.05em]">
              {status === 'error'
                ? 'Could not load products'
                : visible.length
                ? 'No more products'
                : 'No products found'}
            </span>
          </div>
        )}
      </section>

      <InstagramFeed />
    </>
  )
}

export default function StorePage() {
  return (
    <Suspense fallback={<ClosetRail products={[]} />}>
      <Store />
    </Suspense>
  )
}
