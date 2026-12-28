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
    <Link href={`/store/${product.id}`} className="group block mb-5">
      <div className="relative aspect-[100/128] bg-[#f7f7f7] overflow-hidden">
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
            className="absolute inset-0 w-full h-full object-contain p-[8%] opacity-0 md:group-hover:opacity-100"
          />
        )}
        {isOutOfStock(product) && <span className="absolute left-3 bottom-2">Out of Stock</span>}
      </div>
      <div className="px-3 pt-2.5 flex justify-between gap-3">
        <div className="min-w-0">
          <h2 className="uppercase">{product.description}</h2>
          <p className="text-[#828283]">{product.category}</p>
        </div>
        <span>{formatPrice(product.price)}</span>
      </div>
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

        {/* Một hàng lưới 2 cột (mobile) / 4 cột, sát nhau không khoảng cách */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {status === 'loading'
            ? [1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-[100/128] mb-14 bg-[#f7f7f7] animate-pulse" />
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
