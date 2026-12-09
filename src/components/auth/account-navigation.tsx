'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

type Props = { locale: string; role: string }
type Item = { key: string; href: string; en: string; hi: string; icon: 'home' | 'learn' | 'profile' | 'settings' | 'help' | 'admin' }

const baseItems: Item[] = [
  { key: 'community', href: '/community', en: 'Feed', hi: 'फ़ीड', icon: 'home' },
  { key: 'scam-library', href: '/scam-library', en: 'Learn', hi: 'सीखें', icon: 'learn' },
  { key: 'profile', href: '/profile', en: 'Profile', hi: 'प्रोफ़ाइल', icon: 'profile' },
  { key: 'settings', href: '/settings', en: 'Settings', hi: 'सेटिंग्स', icon: 'settings' },
  { key: 'report-help', href: '/report-help', en: 'Help', hi: 'मदद', icon: 'help' },
]

const adminItem: Item = { key: 'admin', href: '/admin', en: 'Moderation', hi: 'मॉडरेशन', icon: 'admin' }

export function AccountNavigation({ locale, role }: Props) {
  const pathname = usePathname()
  const items = ['ADMIN', 'MODERATOR'].includes(role) ? [...baseItems, adminItem] : baseItems
  const hindi = locale === 'hi'

  return <>
    <nav className="hidden items-center gap-1 md:flex" aria-label={hindi ? 'मुख्य नेविगेशन' : 'Main navigation'}>
      {items.filter((item) => !['profile', 'settings', 'admin'].includes(item.key)).map((item) => <NavLink key={item.key} item={item} locale={locale} hindi={hindi} active={isActive(pathname, locale, item.href)} desktop />)}
    </nav>
    <nav className="fixed inset-x-0 bottom-0 z-40 grid border-t border-white/10 bg-[#07038D]/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-12px_32px_rgba(3,3,60,.2)] backdrop-blur-xl md:hidden" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} aria-label={hindi ? 'मुख्य नेविगेशन' : 'Main navigation'}>
      {items.map((item) => <NavLink key={item.key} item={item} locale={locale} hindi={hindi} active={isActive(pathname, locale, item.href)} />)}
    </nav>
  </>
}

function isActive(pathname: string, locale: string, href: string) {
  const target = `/${locale}${href}`
  return pathname === target || pathname.startsWith(`${target}/`)
}

function NavLink({ item, locale, hindi, active, desktop = false }: { item: Item; locale: string; hindi: boolean; active: boolean; desktop?: boolean }) {
  const label = hindi ? item.hi : item.en
  return <Link href={`/${locale}${item.href}`} aria-current={active ? 'page' : undefined}
    className={desktop
      ? `flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium transition ${active ? 'bg-white/[.08] text-white' : 'text-slate-300 hover:bg-white/[.05] hover:text-white'}`
      : `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[10px] font-medium transition ${active ? 'text-[#FF9B68]' : 'text-slate-400 hover:bg-white/[.05] hover:text-white'}`}>
    <Icon name={item.icon} active={active} />
    <span className="max-w-full truncate">{label}</span>
  </Link>
}

function Icon({ name, active }: { name: Item['icon']; active: boolean }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={`${active ? 'text-[#FF9B68]' : 'text-current'} size-[18px] shrink-0`} {...common}>
    {name === 'home' && <><path d="m3.5 10 8.5-7 8.5 7v10a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3.5 20z"/><path d="M9 21v-7h6v7"/></>}
    {name === 'learn' && <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 7h8M8 10h7"/></>}
    {name === 'profile' && <><circle cx="12" cy="8" r="3.3"/><path d="M5 21a7 7 0 0 1 14 0"/></>}
    {name === 'settings' && <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.2 2-2 2-2-1.2-.2.1a7.7 7.7 0 0 1-1.5.6l-.2.1-.5 2.3h-2.8l-.5-2.3-.2-.1a7.7 7.7 0 0 1-1.5-.6l-.2-.1-2 1.2-2-2 1.2-2-.1-.2a7.7 7.7 0 0 1-.6-1.5l-.1-.2-2.3-.5V9.8l2.3-.5.1-.2a7.7 7.7 0 0 1 .6-1.5l.1-.2-1.2-2 2-2 2 1.2.2-.1a7.7 7.7 0 0 1 1.5-.6l.2-.1.5-2.3h2.8l.5 2.3.2.1a7.7 7.7 0 0 1 1.5.6l.2.1 2-1.2 2 2-1.2 2 .1.2a7.7 7.7 0 0 1 .6 1.5l.1.2 2.3.5v2.8l-2.3.5-.1.2a7.7 7.7 0 0 1-.6 1.5z" transform="translate(-1 -1) scale(.92)"/></>}
    {name === 'help' && <><circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.1 1.1-1.9 1.4-1.9 3M12 17.5v.1"/></>}
    {name === 'admin' && <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/></>}
  </svg>
}
