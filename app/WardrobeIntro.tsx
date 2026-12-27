'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
// Import tĩnh để URL ảnh có mã hash, thay ảnh là trình duyệt tải bản mới ngay
import cabinetClosed from '../public/cabinet-closed.webp'
import cabinetOpen from '../public/cabinet-open.webp'

// Thời gian cho khách thấy cửa hé trên màn hình cảm ứng (không có hover) trước khi vào store
const TOUCH_OPEN_DELAY = 450

const IMAGE_SIZES = '(max-width: 768px) 85vw, 50vh'

export default function WardrobeIntro() {
  const router = useRouter()
  const [isOpening, setIsOpening] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Có chuột: cửa đã hé sẵn nhờ hover, để Link chuyển trang ngay
    if (window.matchMedia('(hover: hover)').matches) return

    e.preventDefault()
    if (timerRef.current) return
    setIsOpening(true)
    timerRef.current = setTimeout(() => router.push('/store'), TOUCH_OPEN_DELAY)
  }

  return (
    <main className="h-dvh bg-black flex items-center justify-center overflow-hidden select-none">
      <Link
        href="/store"
        onClick={handleClick}
        aria-label="Mở tủ đồ và vào cửa hàng Yunlub Gallery"
        className="group relative block aspect-[928/1602] w-[min(85vw,50vh)] outline-none focus-visible:ring-1 focus-visible:ring-white/60"
      >
        <Image
          src={cabinetClosed}
          alt=""
          fill
          sizes={IMAGE_SIZES}
          loading="eager"
          draggable={false}
          className="object-contain"
        />
        {/* Hai ảnh cùng khung hình nên chỉ cần hiện ảnh hé cửa đè lên ảnh đóng */}
        <Image
          src={cabinetOpen}
          alt=""
          fill
          sizes={IMAGE_SIZES}
          loading="eager"
          draggable={false}
          className={`object-contain transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 ${
            isOpening ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </Link>
    </main>
  )
}
