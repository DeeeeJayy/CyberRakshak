import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'login')
}

import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { auth } from '@/auth'
import { AuthForm } from '@/components/auth/auth-form'
import { LoadingChakra } from '@/components/shared/loading-chakra'

export default function LoginPage({ params, searchParams }: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ callbackUrl?: string | string[]; error?: string | string[]; registered?: string | string[] }>
}) {
  return <Suspense fallback={<LoginPageFallback locale="en" />}><LoginContent params={params} searchParams={searchParams} /></Suspense>
}

async function LoginContent({ params, searchParams }: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ callbackUrl?: string | string[]; error?: string | string[]; registered?: string | string[] }>
}) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  const session = await auth()
  if (session?.user?.id) redirect(`/${locale}/profile`)
  return <LoginContentForm locale={locale} searchParams={searchParams} />
}

function LoginPageFallback({ locale }: { locale: 'en' | 'hi' }) {
  return <main className="relative flex min-h-[calc(100svh-44px)] items-center justify-center overflow-hidden px-5 py-12" aria-busy="true" aria-live="polite">
    <section className="glass w-full max-w-md rounded-2xl border border-white/10 p-7 shadow-glass sm:p-9">
      <p className="text-sm font-semibold text-blue-200">CyberRakshak</p>
      <h1 className="mt-6 text-3xl font-bold text-white">{locale === 'hi' ? 'वापसी पर स्वागत है' : 'Welcome back'}</h1>
      <div className="mt-5 flex items-center gap-3 text-sm text-slate-300"><LoadingChakra size={32} label={locale === 'hi' ? 'लोड हो रहा है' : 'Loading'} />{locale === 'hi' ? 'साइन-इन पेज लोड हो रहा है…' : 'Loading the secure sign-in form…'}</div>
      <div className="mt-7 space-y-5">
        <div className="h-12 animate-pulse rounded-lg bg-white/[.07]" />
        <div className="h-12 animate-pulse rounded-lg bg-white/[.07]" />
        <div className="h-12 animate-pulse rounded-lg bg-blue-500/30" />
      </div>
    </section>
  </main>
}

async function LoginContentForm({ locale, searchParams }: { locale: 'en' | 'hi'; searchParams: Promise<{ callbackUrl?: string | string[]; error?: string | string[]; registered?: string | string[] }> }) {
  const query = await searchParams
  const callbackUrl = typeof query.callbackUrl === 'string' ? query.callbackUrl : undefined
  const safeCallback = callbackUrl?.startsWith(`/${locale}/`) && !callbackUrl.startsWith('//') && !callbackUrl.includes('\\')
    ? callbackUrl
    : undefined
  const oauthError = typeof query.error === 'string' && query.error
  const registrationNotice = query.registered === 'sent'
    ? locale === 'hi' ? 'अकाउंट बन गया। साइन इन करने से पहले अपने ईमेल में सत्यापन लिंक खोलें।' : 'Your account is ready. Open the verification link in your email before signing in.'
    : query.registered === 'mock'
      ? locale === 'hi' ? 'अकाउंट बन गया। स्थानीय विकास में ईमेल नहीं भेजा गया; सत्यापन लिंक सर्वर लॉग में देखें।' : 'Your account is ready. Local development did not send email; check the server log for the verification link.'
      : query.registered === 'accepted'
        ? locale === 'hi' ? 'यदि इन विवरणों से नया अकाउंट बनाया जा सकता है, तो ईमेल में सत्यापन लिंक देखें। पहले से अकाउंट है तो साइन इन करें।' : 'If a new account could be created, check your email for a verification link. If you already have an account, sign in.'
      : query.registered === 'unavailable'
        ? locale === 'hi' ? 'आपका अकाउंट और प्रोफ़ाइल बन गए हैं, लेकिन सत्यापन ईमेल नहीं भेजा जा सका। नीचे दिए गए लिंक से नया सत्यापन ईमेल माँगें।' : 'Your account and profile were created, but the verification email could not be sent. Request a new verification email below.'
      : undefined
  return <AuthForm
    mode="login"
    locale={locale}
    callbackUrl={safeCallback}
    googleEnabled={Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)}
    initialNotice={registrationNotice}
    initialError={oauthError ? (locale === 'hi' ? 'Google से साइन इन नहीं हो सका। पहले इस ईमेल से अकाउंट बनाएँ, फिर कोशिश करें।' : 'Google sign-in could not be completed. Sign up with this email first, then try again.') : undefined}
  />
}
