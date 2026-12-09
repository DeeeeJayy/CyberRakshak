/**
 * Locale root layout.
 * Renders <html lang={locale}> with Google Fonts and the design system base styles.
 * All routes nested under [locale]/ inherit this layout.
 */

import type { Metadata } from 'next'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { hasLocale, getTranslations, SUPPORTED_LOCALES } from '@/i18n'
import { SafetyBanner } from '@/components/shared/safety-banner'
import { CursorGlow } from '@/components/shared/cursor-glow'
import { ServiceWorkerRegister } from '@/components/shared/service-worker-register'
import '@/app/globals.css'

// ─────────────────────────────────────────────
// Metadata generation
// ─────────────────────────────────────────────

export async function generateMetadata(
  props: { params: Promise<{ locale: string }> }
): Promise<Metadata> {
  const { locale } = await props.params
  const isHindi = locale === 'hi'

  return {
    title: {
      template: '%s | CyberRakshak',
      default: isHindi
        ? 'साइबर रक्षक — डिजिटल सुरक्षा'
        : 'CyberRakshak — Digital Safety for India',
    },
    description: isHindi
      ? 'भारत में लोगों को डिजिटल खतरों से बचाने, पहचानने और सुरक्षित रहने के लिए सशक्त बनाना।'
      : 'Empowering people in India to recognize, understand, and defend against digital threats.',
    keywords: isHindi
      ? ['साइबर सुरक्षा', 'ऑनलाइन धोखाधड़ी', 'UPI फ्रॉड', 'डिजिटल अरेस्ट']
      : ['cybersecurity India', 'online scam', 'UPI fraud', 'digital arrest', 'cyber awareness'],
    openGraph: {
      locale: isHindi ? 'hi_IN' : 'en_IN',
      type: 'website',
      siteName: 'CyberRakshak',
      images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: 'CyberRakshak — Digital Safety for India' }],
    },
    twitter: {
      card: 'summary_large_image',
      images: [`/${locale}/opengraph-image`],
    },
  }
}

// ─────────────────────────────────────────────
// Static params for supported locales
// ─────────────────────────────────────────────

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }))
}

// ─────────────────────────────────────────────
// Layout component
// ─────────────────────────────────────────────

export default async function LocaleLayout(
  props: { children: React.ReactNode; params: Promise<{ locale: string }> }
) {
  const { locale } = await props.params

  if (!hasLocale(locale)) {
    notFound()
  }

  // Pre-fetch translations so server components can use getDictionary() directly
  // (individual pages/components call getTranslations as needed)
  await getTranslations(locale)

  return (
    <html
      lang={locale}
      data-theme="dark"
    >
      <body className="font-sans antialiased min-h-screen">
        <a className="skip-link" href="#main-content">{locale === 'hi' ? 'मुख्य सामग्री पर जाएँ' : 'Skip to main content'}</a>
        <Suspense fallback={<div aria-hidden="true" className="safety-banner min-h-11 border-b border-white/10 bg-[#07038D]" />}>
          <SafetyBanner locale={locale} />
        </Suspense>
        <div id="main-content" tabIndex={-1}>{props.children}</div>
        <ServiceWorkerRegister />
        <CursorGlow />
        <Suspense fallback={null}>
          <RequestRenderMarker />
        </Suspense>
      </body>
    </html>
  )
}

// The proxy assigns a fresh CSP nonce for each request. This marker opts only
// the request-dependent part out of prerendering while allowing the locale
// page shell to be generated at build time with Cache Components enabled.
async function RequestRenderMarker() {
  await connection()
  return null
}
