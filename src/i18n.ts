/**
 * i18n configuration for CyberRakshak.
 * Supported locales and dictionary loader using the Next.js 16 pattern.
 */

import 'server-only'
import { notFound } from 'next/navigation'

export type Locale = 'en' | 'hi'

const availableLocales: readonly Locale[] = ['en', 'hi']
const requestedLocales = (process.env.SUPPORTED_LOCALES ?? 'en,hi').split(',')
  .filter((value): value is Locale => availableLocales.includes(value as Locale))
export const SUPPORTED_LOCALES: readonly Locale[] = requestedLocales.length ? requestedLocales : availableLocales
const requestedDefault = process.env.DEFAULT_LOCALE === 'hi' ? 'hi' : 'en'
export const DEFAULT_LOCALE: Locale = SUPPORTED_LOCALES.includes(requestedDefault) ? requestedDefault : SUPPORTED_LOCALES[0]

const dictionaries: Record<Locale, () => Promise<Record<string, unknown>>> = {
  en: () =>
    import('./messages/en.json').then((m) => m.default as Record<string, unknown>),
  hi: () =>
    import('./messages/hi.json').then((m) => m.default as Record<string, unknown>),
}

export function hasLocale(locale: string): locale is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(locale)
}

export async function getDictionary(locale: Locale) {
  return dictionaries[locale]()
}

export async function getTranslations(locale: string) {
  if (!hasLocale(locale)) notFound()
  return getDictionary(locale)
}
