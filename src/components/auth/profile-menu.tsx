'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { LogoutButton } from '@/components/auth/logout-button'

type Props = { locale: string; username: string; email: string; role: string }

export function ProfileMenu({ locale, username, email, role }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const hi = locale === 'hi'

  useEffect(() => {
    if (!open) return
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return <div ref={rootRef} className="relative shrink-0">
    <button
      type="button"
      aria-label={hi ? 'प्रोफ़ाइल मेनू खोलें' : 'Open profile menu'}
      aria-haspopup="true"
      aria-expanded={open}
      onClick={() => setOpen((value) => !value)}
      className="group flex min-h-11 items-center gap-2 rounded-full border border-white/10 p-1 pr-2 text-slate-300 transition hover:border-blue-200/40 hover:bg-white/[.05] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]"
    >
      <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-300/30 to-[#FF6821]/30 text-sm font-bold text-white ring-1 ring-white/15">{username.slice(0, 1).toUpperCase()}</span>
      <span className="hidden text-xs font-medium sm:inline">{hi ? 'मैं' : 'Me'}</span>
      <svg aria-hidden="true" viewBox="0 0 16 16" className={`size-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none"><path d="m3.5 6 4.5 4 4.5-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>

    {open && <div className="absolute right-0 top-[calc(100%+0.65rem)] z-50 w-[min(19rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-white/12 bg-[#0b0872] shadow-[0_24px_70px_rgba(0,0,0,.45)] ring-1 ring-black/20" role="region" aria-label={hi ? 'प्रोफ़ाइल मेनू' : 'Profile menu'}>
      <div className="border-b border-white/10 bg-gradient-to-br from-blue-300/[.08] via-transparent to-[#FF6821]/[.06] p-4">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-300/30 to-[#FF6821]/30 text-lg font-bold text-white ring-1 ring-white/20">{username.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0"><p className="truncate font-semibold text-white">@{username}</p><p className="mt-0.5 truncate text-xs text-slate-400">{email}</p></div>
        </div>
        <Link href={`/${locale}/members/${encodeURIComponent(username)}`} onClick={() => setOpen(false)} className="mt-4 flex min-h-10 items-center justify-center rounded-lg border border-blue-200/25 text-sm font-semibold text-blue-100 transition hover:bg-blue-200/10">{hi ? 'सार्वजनिक प्रोफ़ाइल देखें' : 'View public profile'}</Link>
      </div>
      <nav className="p-2" aria-label={hi ? 'अकाउंट लिंक' : 'Account links'}>
        <ProfileMenuLink href={`/${locale}/profile`} onClick={() => setOpen(false)} label={hi ? 'मेरी प्रोफ़ाइल' : 'My profile'} detail={hi ? 'परिचय और सुरक्षा गतिविधि' : 'Your bio and safety activity'} />
        <ProfileMenuLink href={`/${locale}/settings`} onClick={() => setOpen(false)} label={hi ? 'अकाउंट सेटिंग्स' : 'Account settings'} detail={hi ? 'गोपनीयता और अकाउंट नियंत्रण' : 'Privacy and account controls'} />
        {['ADMIN', 'MODERATOR'].includes(role) && <ProfileMenuLink href={`/${locale}/admin`} onClick={() => setOpen(false)} label={hi ? 'मॉडरेशन डैशबोर्ड' : 'Moderation dashboard'} detail={hi ? 'समुदाय की समीक्षा करें' : 'Review community content'} />}
      </nav>
      <div className="border-t border-white/10 p-2"><LogoutButton locale={locale} /></div>
    </div>}
  </div>
}

function ProfileMenuLink({ href, label, detail, onClick }: { href: string; label: string; detail: string; onClick: () => void }) {
  return <Link href={href} onClick={onClick} className="flex min-h-14 items-center justify-between rounded-xl px-3 transition hover:bg-white/[.06] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF6821]">
    <span><span className="block text-sm font-medium text-slate-100">{label}</span><span className="mt-0.5 block text-xs text-slate-400">{detail}</span></span>
    <span aria-hidden="true" className="ml-3 text-blue-200">→</span>
  </Link>
}
