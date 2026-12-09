import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'about')
}

import { notFound } from 'next/navigation'
import { InformationPage } from '@/components/landing/information-page'

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  return <InformationPage locale={locale} kind="about" />
}
