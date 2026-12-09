import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'admin')
}

import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { AdminConsole } from '@/components/admin/admin-console'
import { LoadingPage } from '@/components/shared/loading-chakra'
import { Suspense } from 'react'

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return <Suspense fallback={<LoadingPage label="Loading administration…" />}><AdminContent locale={locale} /></Suspense>
}

async function AdminContent({ locale }: { locale: string }) {
  const session = await auth()
  if (!session?.user?.id || !['ADMIN', 'MODERATOR'].includes(session.user.role)) redirect(`/${locale}/dashboard`)
  return <AdminConsole role={session.user.role as 'ADMIN' | 'MODERATOR'} actorId={session.user.id} locale={locale === 'hi' ? 'hi' : 'en'} />
}
