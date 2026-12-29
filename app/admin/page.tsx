'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import Orders from './Orders'
import Products from './Products'
import { button, input } from './ui'

// Trang này chỉ là giao diện. Quyền thật nằm ở RLS trong database:
// tài khoản không có trong private.admins thì không đọc hay sửa được gì.
type Access = 'checking' | 'signed-out' | 'denied' | 'admin'

function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    })
    setBusy(false)
    if (error) setError('Không đăng nhập được. Kiểm tra lại email và mật khẩu.')
  }

  return (
    <form onSubmit={handleLogin} className="mx-auto max-w-xs px-4 pt-32 space-y-3">
      <h1 className="text-lg font-semibold">Yunlub Admin</h1>
      <label className="block">
        Email
        <input name="email" type="email" autoComplete="username" required className={input} />
      </label>
      <label className="block">
        Mật khẩu
        <input name="password" type="password" autoComplete="current-password" required className={input} />
      </label>
      <button disabled={busy} className={`${button} w-full`}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      <p role="alert" className="text-red-600">{error}</p>
    </form>
  )
}

function Dashboard() {
  const orderParam = useSearchParams().get('order') ?? ''
  const [tab, setTab] = useState<'orders' | 'products'>('orders')

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-center gap-5 border-b border-neutral-200 pb-4">
        <h1 className="mr-auto text-lg font-semibold">Yunlub Admin</h1>
        {(['orders', 'products'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={tab === key ? 'underline underline-offset-4' : 'text-neutral-500 hover:text-black'}
          >
            {key === 'orders' ? 'Đơn hàng' : 'Sản phẩm'}
          </button>
        ))}
        <button type="button" onClick={() => supabase.auth.signOut()} className="text-neutral-500 hover:text-black">
          Đăng xuất
        </button>
      </header>
      {tab === 'orders' ? <Orders initialSearch={orderParam} /> : <Products />}
    </div>
  )
}

export default function AdminPage() {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [access, setAccess] = useState<Access>('checking')

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  // Theo userId chứ không theo session, để lần làm mới token định kỳ không làm mất form đang nhập
  useEffect(() => {
    if (userId === undefined) return
    let cancelled = false
    const check = async () => {
      if (!userId) return 'signed-out' as const
      const { data, error } = await supabase.rpc('is_admin')
      if (error) console.error('Lỗi kiểm tra quyền admin:', error)
      return data === true ? ('admin' as const) : ('denied' as const)
    }
    check().then((result) => {
      if (!cancelled) setAccess(result)
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  if (access === 'checking') return <p className="p-6">Đang kiểm tra…</p>
  if (access === 'signed-out') return <Login />
  if (access === 'denied') {
    return (
      <div className="p-6 space-y-3">
        <p>Tài khoản này chưa được cấp quyền admin.</p>
        <button type="button" onClick={() => supabase.auth.signOut()} className={button}>Đăng xuất</button>
      </div>
    )
  }
  return (
    <Suspense>
      <Dashboard />
    </Suspense>
  )
}
