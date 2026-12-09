import Link from 'next/link'
import { ProfileMenu } from '@/components/auth/profile-menu'
import { AccountNavigation } from '@/components/auth/account-navigation'
import { AccountContextProvider } from '@/components/auth/account-context'

export function AccountFrame({ children, locale, username, email, role }: {
  children: React.ReactNode
  locale: string
  username: string
  email: string
  role: string
}) {
  return <AccountContextProvider>
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07038D]/90 px-3 py-2.5 shadow-[0_8px_28px_rgba(3,3,60,.15)] backdrop-blur-xl sm:px-5 sm:py-3">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3" aria-label={locale === 'hi' ? 'अकाउंट नेविगेशन' : 'Account navigation'}>
        <Link href={`/${locale}/community`} className="group flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6821]">
          <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF9B68] to-[#FF6821] text-[#07038D] shadow-[0_4px_18px_rgba(255,104,33,.22)]"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/></svg></span>
          <span className="hidden text-sm font-bold tracking-tight text-white sm:inline">CyberRakshak</span>
        </Link>
        <AccountNavigation locale={locale} role={role} />
        <div className="flex items-center gap-2">
          <Link href={`/${locale}/report-help`} aria-label={locale === 'hi' ? 'धोखाधड़ी में सहायता पाएँ' : 'Get scam help'} className="flex size-10 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/[.07] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821] md:hidden"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.1 1.1-1.9 1.4-1.9 3M12 17.5v.1"/></svg></Link>
          <ProfileMenu locale={locale} username={username} email={email} role={role} />
        </div>
      </nav>
    </header>
    <div className="pb-20 md:pb-0">{children}</div>
  </AccountContextProvider>
}
