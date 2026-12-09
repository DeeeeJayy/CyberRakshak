'use client'

import { useEffect, useSyncExternalStore } from 'react'

type Theme = 'dark' | 'light'
const THEME_KEY = 'cyberrakshak-theme'
const THEME_EVENT = 'cyberrakshak-theme-change'
let memoryTheme: Theme = 'dark'
let themeInitialized = false

function getTheme(): Theme {
  if (themeInitialized) return memoryTheme
  let restoredFromStorage = false
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') {
      memoryTheme = saved
      restoredFromStorage = true
    }
  } catch { /* Storage may be disabled in embedded or private browser contexts. */ }
  if (!restoredFromStorage) {
    try {
      const match = document.cookie.match(/(?:^|;\s*)cyberrakshak-theme=(light|dark)(?:;|$)/)
      if (match) memoryTheme = match[1] as Theme
    } catch { /* Fall back to this document's in-memory preference. */ }
  }
  themeInitialized = true
  return memoryTheme
}

function subscribeTheme(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY && (event.newValue === 'dark' || event.newValue === 'light')) {
      memoryTheme = event.newValue
      themeInitialized = true
    }
    onChange()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(THEME_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(THEME_EVENT, onChange)
  }
}

export function ThemeToggle({ locale }: { locale: 'en' | 'hi' }) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
  }, [theme])

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    memoryTheme = next
    themeInitialized = true
    document.documentElement.dataset.theme = next
    document.documentElement.style.colorScheme = next
    try { window.localStorage.setItem(THEME_KEY, next) } catch { /* Continue for private browsing sessions. */ }
    try { document.cookie = `cyberrakshak-theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}` } catch { /* The selected theme still applies for this page. */ }
    window.dispatchEvent(new Event(THEME_EVENT))
  }

  const label = theme === 'dark'
    ? (locale === 'hi' ? 'लाइट मोड चालू करें' : 'Switch to light mode')
    : (locale === 'hi' ? 'डार्क मोड चालू करें' : 'Switch to dark mode')

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="theme-toggle inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[.045] px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-[#FF6821]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6821]"
    >
      <span aria-hidden="true" className="text-sm">{theme === 'dark' ? '☼' : '◐'}</span>
      <span>{theme === 'dark' ? (locale === 'hi' ? 'लाइट' : 'Light') : (locale === 'hi' ? 'डार्क' : 'Dark')}</span>
    </button>
  )
}
