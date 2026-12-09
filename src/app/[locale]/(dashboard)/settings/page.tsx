import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'settings')
}

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AccountDataControls } from '@/components/dashboard/account-data-controls'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  const hi = locale === 'hi'
  const session = await auth()
  const user = session?.user?.id ? await prisma.user.findUnique({ where: { id: session.user.id }, select: { passwordHash: true } }) : null
  return <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
    <p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">Account</p>
    <h1 className="mt-3 text-3xl font-bold text-white">{hi ? 'सेटिंग्स' : 'Settings'}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-400">{hi ? 'अपने अकाउंट की जानकारी और सुरक्षा विकल्प देखें।' : 'Review your account details and security options.'}</p>
    <section className="glass mt-7 rounded-2xl border border-white/10 p-6">
      <h2 className="font-semibold text-white">{hi ? 'पासवर्ड' : 'Password'}</h2>
      <p className="mt-2 text-sm text-slate-400">{hi ? 'यदि पासवर्ड भूल गए हैं, तो ईमेल द्वारा रीसेट करें।' : 'If you need to change a forgotten password, request a reset by email.'}</p>
      <Link href={`/${locale}/forgot-password`} className="mt-4 inline-flex rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-slate-100 hover:border-white/30">{hi ? 'पासवर्ड रीसेट करें' : 'Reset password'}</Link>
    </section>
    <Link href={`/${locale}/profile`} className="mt-4 inline-flex text-sm text-blue-200 hover:text-white">{hi ? 'प्रोफ़ाइल संपादित करें →' : 'Edit profile →'}</Link>
    <AccountDataControls locale={locale} hasPassword={Boolean(user?.passwordHash)} />
    <p className="mt-5 text-xs text-slate-500">{hi ? 'हम OTP, PIN या बैंक विवरण कभी नहीं माँगेंगे।' : 'CyberRakshak will never ask for your OTP, PIN, or bank details.'} <Link href={`/${locale}/privacy`} className="text-blue-300 underline">{hi ? 'गोपनीयता सूचना' : 'Privacy notice'}</Link></p>
  </main>
}
