import { Hanken_Grotesk } from 'next/font/google'

// Font grotesk miễn phí, có tiếng Việt, gần với ABC Favorit (font thương mại UVU dùng)
export const storeFont = Hanken_Grotesk({
  subsets: ['latin', 'latin-ext', 'vietnamese'],
  display: 'swap',
})
