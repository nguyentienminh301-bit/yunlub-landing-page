'use client'

import { useState } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'
import { INSTAGRAM_URL } from './instagram'

export default function StoreFooter() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  // Lưu vào cùng danh sách early_access với form ở trang đếm ngược
  const handleJoin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const handle = String(new FormData(form).get('ig') ?? '').trim().toLowerCase()
    if (!handle) return

    setLoading(true)
    const { error } = await supabase.from('early_access').insert([{ ig_handle: handle }])
    setLoading(false)

    if (!error) {
      form.reset()
      setMessage('Đã lưu! Chờ thông báo từ Yunlub nhé.')
    } else if (error.code === '23505') {
      setMessage('Tên Instagram này đã đăng ký trước đó!')
    } else {
      setMessage('Có lỗi xảy ra khi kết nối. Vui lòng thử lại.')
    }
  }

  return (
    <footer className="bg-[#141414] text-white">
      <div className="px-3 py-4 grid md:grid-cols-2 gap-4">
        <div>
          <p className="uppercase tracking-[0.05em]">Join the gallery</p>
          <p>Get early access to product launches</p>
        </div>
        <div>
          <form onSubmit={handleJoin} className="flex gap-2">
            <input
              name="ig"
              required
              aria-label="Instagram username"
              placeholder="Enter Your Instagram Username"
              className="flex-1 min-w-0 bg-[#f5f5f5] text-black px-3 py-[6px] text-base md:text-xs outline-none placeholder:text-black"
            />
            <button type="submit" disabled={loading} className="bg-white text-black px-3 uppercase tracking-[0.05em] hover:bg-[#e5e5e5]">
              {loading ? '...' : 'Join'}
            </button>
          </form>
          <p role="status" className="mt-2 min-h-4 text-[#bdbdbd]">{message}</p>
        </div>
      </div>

      <div className="px-3 pt-6 pb-10 grid grid-cols-2 md:grid-cols-[5fr_3.5fr_3.5fr] gap-8">
        <img src="/logo%20copy.svg" alt="Yunlub Gallery" className="h-14 w-auto col-span-2 md:col-span-1" />
        <div>
          <p className="uppercase tracking-[0.05em] mb-2">Help</p>
          <Link href="/store/policy" className="block text-[#858585] hover:text-white">Exchange &amp; Refund Policy</Link>
          <a href="#" className="block text-[#858585] hover:text-white">Shipping Policy</a>
          <a href="#" className="block text-[#858585] hover:text-white">Terms of Service</a>
        </div>
        <div>
          <p className="uppercase tracking-[0.05em] mb-2">Info</p>
          <a href="#" className="block text-[#858585] hover:text-white">Archive</a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="block text-[#858585] hover:text-white">Instagram</a>
        </div>
      </div>

      <div className="px-3 py-3 border-t border-[#3e3e3e] text-[#858585]">
        Copyright © 2026, Yunlub Gallery | Drop No.1
      </div>
    </footer>
  )
}
