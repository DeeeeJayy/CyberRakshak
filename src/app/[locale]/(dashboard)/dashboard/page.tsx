import { getPageMetadata } from '@/lib/seo'
import { notFound, redirect } from 'next/navigation'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'dashboard')
}

/** Keep the signed-in landing route focused on the community feed. */
export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  redirect(`/${locale}/community`)
}
