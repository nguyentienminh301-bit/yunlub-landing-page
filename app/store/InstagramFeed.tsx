'use client'

import { useEffect, useRef } from 'react'
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, wrap } from 'framer-motion'
import { INSTAGRAM_IMAGES, INSTAGRAM_URL } from './instagram'

const AUTO_SPEED = -40 // px/giây, âm = trượt từ phải sang trái
const EASE_TIME = 0.4 // giây, để đà vuốt giảm dần về tốc độ tự chạy
const DRAG_THRESHOLD = 6 // px, di chuyển ít hơn thì vẫn tính là bấm
const MIN_TILES = 9 // số ảnh vừa kín màn hình rộng nhất; ít hơn thì lặp lại cho đủ

// Lặp lại danh sách cho đủ dài, rồi vẽ 2 nhóm giống hệt nhau để nối vòng không thấy mối nối
const group = Array.from(
  { length: Math.ceil(MIN_TILES / Math.max(INSTAGRAM_IMAGES.length, 1)) },
  () => INSTAGRAM_IMAGES
).flat()
const tiles = [...group, ...group]

export default function InstagramFeed() {
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const reducedMotion = useReducedMotion()
  const motionState = useRef({
    groupWidth: 0,
    velocity: 0,
    paused: false,
    pressed: false,
    dragging: false,
    startX: 0,
    lastX: 0,
    pending: 0, // quãng đường ngón tay/chuột đã đi mà khung hình chưa vẽ
  })

  useEffect(() => {
    const view = viewport.current
    const el = track.current
    if (!view || !el) return
    const state = motionState.current

    const observer = new ResizeObserver(() => {
      state.groupWidth = el.scrollWidth / 2
    })
    observer.observe(el)

    // Vuốt ngang bằng trackpad; cuộn dọc vẫn để trang xử lý
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      state.velocity = 0
      state.pending -= e.deltaX
    }
    view.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      observer.disconnect()
      view.removeEventListener('wheel', onWheel)
    }
  }, [])

  useAnimationFrame((_, delta) => {
    const state = motionState.current
    if (!state.groupWidth || !delta) return
    const dt = Math.min(delta, 50) / 1000

    let move = state.pending
    state.pending = 0
    if (state.dragging) {
      state.velocity += (move / dt - state.velocity) * 0.3
    } else {
      const target = state.paused || state.pressed || reducedMotion ? 0 : AUTO_SPEED
      state.velocity += (target - state.velocity) * (1 - Math.exp(-dt / EASE_TIME))
      move += state.velocity * dt
    }
    x.set(wrap(-state.groupWidth, 0, x.get() + move))
  })

  const release = () => {
    motionState.current.pressed = false
    motionState.current.dragging = false
  }

  return (
    <section aria-label="Yunlub Gallery trên Instagram" className="pt-14 pb-16 md:pt-20 md:pb-20">
      <div className="px-3 md:px-10 mb-7 md:mb-9 flex items-end justify-between gap-6">
        <h2 className="uppercase tracking-[0.05em]">
          <span className="block text-base md:text-lg font-bold leading-tight">Tag us !</span>
          <span className="block text-xs">&amp; Get featured</span>
        </h2>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="YNLBGLRY trên Instagram"
          className="flex flex-col items-center gap-1 text-xs hover:opacity-60 transition-opacity"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-black stroke-[2.5]">
            <rect x="2" y="2" width="20" height="20" rx="5.5" />
            <circle cx="12" cy="12" r="4.5" />
            <circle cx="17.6" cy="6.4" r="1.3" className="fill-black stroke-none" />
          </svg>
          YNLBGLRY
        </a>
      </div>

      <div
        ref={viewport}
        className="overflow-clip touch-pan-y select-none cursor-grab active:cursor-grabbing"
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') motionState.current.paused = true
        }}
        onPointerLeave={() => {
          motionState.current.paused = false
          if (!motionState.current.dragging) release()
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          const state = motionState.current
          state.pressed = true
          state.dragging = false
          state.velocity = 0
          state.startX = state.lastX = e.clientX
        }}
        onPointerMove={(e) => {
          const state = motionState.current
          if (!state.pressed) return
          if (!state.dragging) {
            if (Math.abs(e.clientX - state.startX) < DRAG_THRESHOLD) return
            state.dragging = true
            // Chỉ giữ con trỏ khi đã thật sự kéo, nếu không cú bấm sẽ không tới được link
            e.currentTarget.setPointerCapture(e.pointerId)
          }
          state.pending += e.clientX - state.lastX
          state.lastX = e.clientX
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onClickCapture={(e) => {
          // Vừa kéo xong thì không mở Instagram (detail = 0 là bấm bằng bàn phím)
          const { startX, lastX } = motionState.current
          if (e.detail && Math.abs(lastX - startX) >= DRAG_THRESHOLD) e.preventDefault()
        }}
      >
        <motion.div ref={track} style={{ x }} className="flex w-max will-change-transform">
          {tiles.map((item, i) => {
            // Bản lặp chỉ để nhìn: bàn phím và trình đọc màn hình chỉ gặp mỗi ảnh một lần
            const repeated = i >= INSTAGRAM_IMAGES.length
            return (
              <a
                key={i}
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                draggable={false}
                tabIndex={repeated ? -1 : undefined}
                aria-hidden={repeated || undefined}
                className="block shrink-0 w-[42vw] sm:w-[25vw] lg:w-[calc(100vw/9)] outline-none group"
                onFocus={(e) => {
                  if (!e.currentTarget.matches(':focus-visible')) return
                  motionState.current.paused = true
                  motionState.current.velocity = 0
                  x.set(-e.currentTarget.offsetLeft)
                }}
                onBlur={() => {
                  motionState.current.paused = false
                }}
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  draggable={false}
                  className="w-full aspect-[3/4] object-cover bg-[#f7f7f7] transition-opacity group-hover:opacity-80 group-focus-visible:outline-2 group-focus-visible:-outline-offset-2 group-focus-visible:outline-black"
                />
              </a>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
