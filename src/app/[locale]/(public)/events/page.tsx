import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'events')
}

import { notFound } from 'next/navigation'
import { CybersecurityHub } from '@/components/events/cybersecurity-hub'

export default async function EventsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  return <CybersecurityHub locale={locale} />
}
