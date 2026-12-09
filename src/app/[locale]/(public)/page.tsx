import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
 const { locale } = await params
 return getPageMetadata(locale, 'home')
}

import { notFound } from 'next/navigation'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { LandingPage } from '@/components/landing/landing-page'

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  const session = await auth()
  if (session?.user?.id) redirect(`/${locale}/profile`)
  return <LandingPage locale={locale} />
}
