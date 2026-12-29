import type { Metadata } from 'next'
import { storeFont } from '../fonts'

export const metadata: Metadata = {
  title: 'Yunlub Admin',
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${storeFont.className} min-h-screen bg-white text-black text-sm`}>{children}</div>
}
