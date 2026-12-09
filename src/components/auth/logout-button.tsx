'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'
import { LoadingChakra } from '@/components/shared/loading-chakra'

export function LogoutButton({ locale }: { locale: string }) {
  const [busy, setBusy] = useState(false)
  return <button
    type="button"
    disabled={busy}
    onClick={() => {
      setBusy(true)
      void signOut({ callbackUrl: `/${locale}` })
    }}
    className="rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-300 transition hover:border-white/30 hover:text-white disabled:opacity-50"
  >{busy && <LoadingChakra size={16} label={locale === 'hi' ? 'साइन आउट हो रहा है' : 'Signing out'} className="mr-2" />}{busy ? 'Signing out…' : locale === 'hi' ? 'साइन आउट' : 'Sign out'}</button>
}
