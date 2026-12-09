import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'library')
}

import { notFound } from 'next/navigation'
import { ScamLibrary } from '@/components/awareness/scam-library'

export default async function ScamLibraryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  return <ScamLibrary locale={locale} />
}
