'use client'

import Link from 'next/link'
import { useHasAccountShell } from '@/components/auth/account-context'

export function BackLink({ locale, href, label }: { locale: 'en' | 'hi'; href?: string; label?: string }) {
  const hasAccountShell = useHasAccountShell()
  const destination = href ?? (hasAccountShell ? `/${locale}/community` : `/${locale}`)
  const text = label ?? (hasAccountShell
    ? locale === 'hi' ? 'समुदाय फ़ीड पर लौटें' : 'Back to community feed'
    : locale === 'hi' ? 'CyberRakshak पर वापस जाएँ' : 'Back to CyberRakshak')
  return <Link
    href={destination}
    className="group inline-flex min-h-10 w-fit items-center gap-2.5 rounded-xl border border-white/10 bg-white/[.035] px-3.5 text-sm font-semibold text-slate-300 shadow-sm transition duration-200 hover:-translate-x-0.5 hover:border-[#FF6821]/35 hover:bg-[#FF6821]/[.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6821]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
  >
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 transition-transform group-hover:-translate-x-0.5">
      <path d="M15.75 10H4.25m0 0 4.5-4.5m-4.5 4.5 4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <span>{text}</span>
  </Link>
}
