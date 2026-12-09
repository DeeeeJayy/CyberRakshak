import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'reset')
}

import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { AuthForm } from '@/components/auth/auth-form'
import { LoadingPage } from '@/components/shared/loading-chakra'

export default async function ResetPasswordPage({
  params, searchParams,
}: { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  return <Suspense fallback={<LoadingPage label={locale === 'hi' ? 'पासवर्ड रीसेट पेज लोड हो रहा है…' : 'Loading password reset…'} />}><ResetContent locale={locale} searchParams={searchParams} /></Suspense>
}

async function ResetContent({ locale, searchParams }: { locale: 'en' | 'hi'; searchParams: Promise<{ token?: string }> }) {
  const query = await searchParams
  return <AuthForm mode="reset" locale={locale} token={query.token ?? ''} />
}
