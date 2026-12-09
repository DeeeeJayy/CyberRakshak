export type AppLocale = 'en' | 'hi'

export function formatIndiaDate(value: Date | string, locale: AppLocale, includeTime = false): string {
  const date = value instanceof Date ? value : new Date(value)
  return new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    ...(includeTime ? { timeStyle: 'short' as const } : {}),
  }).format(date)
}

export function formatIndiaNumber(value: number, locale: AppLocale): string {
  return new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { maximumFractionDigits: 0 }).format(value)
}

/** UTC instant corresponding to midnight at the start of the current India day. */
export function getIndiaDayStart(now = new Date()): Date {
  const offsetMs = 330 * 60 * 1000
  const indiaNow = new Date(now.getTime() + offsetMs)
  indiaNow.setUTCHours(0, 0, 0, 0)
  return new Date(indiaNow.getTime() - offsetMs)
}
