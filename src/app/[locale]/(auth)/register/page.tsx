import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'register')
}

import { notFound } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'

export default async function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  return <AuthForm mode="register" locale={locale} />
}
