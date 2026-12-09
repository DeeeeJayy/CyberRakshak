'use client'

import { useState } from 'react'
import { LoadingChakra } from '@/components/shared/loading-chakra'
import { signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export function AccountDataControls({ locale, hasPassword }: { locale: 'en' | 'hi'; hasPassword: boolean }) {
  const hi = locale === 'hi'
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  async function downloadData() {
    setStatus('')
    try {
      const response = await fetch('/api/user/export', { cache: 'no-store' })
      if (!response.ok) throw new Error(hi ? 'डेटा डाउनलोड नहीं हो सका।' : 'Unable to download your data.')
      const file = await response.blob()
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = 'cyberrakshak-data-export.json'
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : (hi ? 'डेटा डाउनलोड नहीं हो सका।' : 'Unable to download your data.'))
    }
  }
  async function deleteAccount() {
    if (!window.confirm(hi ? 'क्या आप अपना अकाउंट और साझा सामग्री हटाना चाहते हैं?' : 'Delete your account and shared content permanently?')) return
    setBusy(true)
    setStatus('')
    try {
      const response = await fetch('/api/user/account', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hasPassword ? { password } : {}) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Unable to delete account.')
      await signOut({ redirect: false })
      router.push(`/${locale}/login?accountDeleted=1`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to delete account.')
    } finally {
      setBusy(false)
    }
  }
  return <section className="glass mt-8 rounded-2xl border border-white/10 p-6" aria-labelledby="data-controls">
    <h2 id="data-controls" className="font-semibold text-white">{hi ? 'आपका डेटा' : 'Your data'}</h2>
    <p className="mt-2 text-sm leading-6 text-slate-400">{hi ? 'अपनी जानकारी की प्रति डाउनलोड करें या अकाउंट और समुदाय सामग्री हटाएँ।' : 'Download a copy of your information or delete your account and community content.'}</p>
    <button type="button" onClick={() => void downloadData()} className="mt-4 inline-flex rounded-lg border border-white/15 px-4 py-2 text-sm text-slate-100 hover:border-white/30">{hi ? 'मेरा डेटा डाउनलोड करें' : 'Download my data'}</button>
    <div className="mt-7 border-t border-white/10 pt-5">
      {hasPassword
        ? <label className="block text-sm text-slate-300">{hi ? 'हटाने की पुष्टि के लिए पासवर्ड' : 'Password to confirm deletion'}
            <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-white/15 bg-[#07038D] px-3 py-2 text-white sm:max-w-sm" />
          </label>
        : <p className="text-sm text-slate-400">{hi ? 'पासवर्ड के बिना अकाउंट के लिए, हटाने से पहले हाल ही में साइन इन करना आवश्यक है।' : 'Passwordless accounts require a recent sign-in before deletion.'}</p>}
      <button type="button" disabled={(hasPassword && !password) || busy} onClick={() => void deleteAccount()} className="mt-3 inline-flex items-center rounded-lg border border-red-300/30 px-4 py-2 text-sm text-red-200 hover:bg-red-400/10 disabled:opacity-50">{busy && <LoadingChakra size={16} label={hi ? 'कृपया प्रतीक्षा करें' : 'Please wait'} className="mr-2" />}{busy ? (hi ? 'कृपया प्रतीक्षा करें…' : 'Please wait…') : (hi ? 'अकाउंट हटाएँ' : 'Delete account')}</button>
    </div>
    {status && <p role="status" className="mt-3 text-sm text-red-200">{status}</p>}
  </section>
}
