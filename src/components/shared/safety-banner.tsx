'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ThemeToggle } from '@/components/shared/theme-toggle'

export function SafetyBanner({ locale }: { locale: 'en' | 'hi' }) {
  const pathname = usePathname() ?? `/${locale}`
  const nextLocale = locale === 'en' ? 'hi' : 'en'
  const localizedPath = pathname.replace(/^\/(en|hi)(?=\/|$)/, `/${nextLocale}`)
  return <aside className="safety-banner flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-white/10 bg-[#07038D] px-4 py-2 text-xs text-slate-200" aria-label={locale === 'hi' ? 'सुरक्षा सूचना' : 'Safety reminder'}>
    <span className="min-w-0 flex-1 text-center sm:text-left">{locale === 'hi' ? 'CyberRakshak आपसे कभी OTP, PIN या बैंक विवरण नहीं माँगेगा।' : 'CyberRakshak will never ask for your OTP, PIN, or bank details.'}</span>
    <span className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
      <Link href={localizedPath} onClick={() => { document.cookie = `cyberrakshak-locale=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}` }} className="font-semibold text-blue-200 underline underline-offset-2">{locale === 'en' ? 'हिन्दी' : 'English'}</Link>
      <ThemeToggle locale={locale} />
    </span>
  </aside>
}
