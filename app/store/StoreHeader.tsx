'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCart } from '../CartProvider'
import { categoryHref, menuCategories } from './catalog'
import { useProducts } from './ProductsProvider'

const INSTAGRAM_URL = 'https://www.instagram.com/yunlubgallery/'

export default function StoreHeader() {
  const { setIsOpenCart, isMounted, totalCartCount } = useCart()
  const router = useRouter()
  const categories = menuCategories(useProducts().products)
  const isStoreHome = usePathname() === '/store'
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Trong suốt trên sào đồ, nền trắng ở mọi chỗ còn lại
  const overlay = isStoreHome && !scrolled && !menuOpen && !searchOpen
  const cartLabel = `Cart (${isMounted ? totalCartCount : 0})`

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const q = String(new FormData(e.currentTarget).get('q') ?? '').trim()
    setSearchOpen(false)
    router.push(q ? `/store?q=${encodeURIComponent(q)}#products` : '/store#products')
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 uppercase tracking-[0.05em] transition-colors duration-300 ${
        overlay ? 'text-white' : 'bg-white text-black'
      }`}
    >
      <div className="relative h-12 px-3 md:pl-9 flex items-center justify-between">
        <button
          type="button"
          className="md:hidden p-1 uppercase tracking-[0.05em]"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav className="hidden md:flex items-center gap-6 h-full">
          <a href="#" className="hover:opacity-60">Archive</a>
          <div className="group h-full flex items-center">
            <Link href="/store#products" className="hover:opacity-60">Shop</Link>
            <div className="absolute top-full left-0 hidden group-hover:flex group-focus-within:flex flex-col gap-1.5 bg-white text-black pl-9 pr-12 py-4">
              {categories.map((cat) => (
                <Link key={cat} href={categoryHref(cat)} className="hover:opacity-60">{cat}</Link>
              ))}
            </div>
          </div>
          <Link href="/store/policy" className="hover:opacity-60">Policy</Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="hover:opacity-60">Instagram</a>
        </nav>

        <Link
          href="/store"
          aria-label="Yunlub Gallery"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <img
            src="/logo%20copy.svg"
            alt=""
            className={`h-10 w-auto transition-[filter] duration-300 ${overlay ? '' : 'invert'}`}
          />
        </Link>

        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setSearchOpen(!searchOpen)} className="hidden md:block uppercase tracking-[0.05em] hover:opacity-60">
            Search
          </button>
          <Link href="/checkout" className="hidden md:block hover:opacity-60">Checkout</Link>
          <button type="button" onClick={() => setIsOpenCart(true)} className="uppercase tracking-[0.05em] hover:opacity-60">
            {cartLabel}
          </button>
        </div>
      </div>

      {(searchOpen || menuOpen) && (
        <form onSubmit={handleSearch} className={`px-3 pb-3 flex gap-2 ${searchOpen ? '' : 'md:hidden'}`}>
          <input
            name="q"
            type="search"
            autoFocus={searchOpen}
            placeholder="Search products"
            onKeyDown={(e) => e.key === 'Escape' && setSearchOpen(false)}
            className="flex-1 min-w-0 bg-[#f5f5f5] px-3 py-2 text-base md:text-xs outline-none placeholder:text-[#858585]"
          />
          <button type="submit" onClick={() => setMenuOpen(false)} className="bg-black text-white px-4 uppercase tracking-[0.05em]">Search</button>
        </form>
      )}

      {menuOpen && (
        <nav className="md:hidden px-4 pb-6 flex flex-col text-[15px] leading-9">
          {categories.map((cat) => (
            <Link key={cat} href={categoryHref(cat)} onClick={() => setMenuOpen(false)}>{cat}</Link>
          ))}
          <a href="#" onClick={() => setMenuOpen(false)}>Archive</a>
          <Link href="/store/policy" onClick={() => setMenuOpen(false)}>Policy</Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
          <Link href="/checkout">Checkout</Link>
        </nav>
      )}
    </header>
  )
}
