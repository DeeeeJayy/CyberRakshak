import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'privacy')
}

import { notFound } from 'next/navigation'
import Link from 'next/link'
import { BackLink } from '@/components/shared/back-link'

const text = {
  en: {
    title: 'Privacy notice', intro: 'CyberRakshak uses account information to provide sign-in, profile, community, and security features. Optional profile details are used only to personalize guidance.',
    collect: 'We collect your email, username, password hash, optional profile fields, and content or actions you choose to submit. Never enter Aadhaar, PAN, bank, card, UPI, OTP, or PIN details.',
    rights: 'You can export your account data or delete your account from Settings. Deletion removes your profile, posts, actions, reactions, sessions, and account identifiers. Security audit records are retained only as required by the documented retention policy.',
    retention: 'Current retention targets: account data until deletion; security audit events up to one year; rate-limit identifiers are hashed. Hosting region depends on the operator’s selected database provider and deployment configuration.',
    law: 'India’s Digital Personal Data Protection Act, 2023 and Rules, 2025 have a phased commencement. This notice describes CyberRakshak’s current intended data practices; it is not legal advice or a claim of legal compliance. See our plain-language guide for an overview and official sources.',
  },
  hi: {
    title: 'गोपनीयता सूचना', intro: 'CyberRakshak साइन-इन, प्रोफ़ाइल, समुदाय और सुरक्षा सुविधाएँ देने के लिए अकाउंट जानकारी का उपयोग करता है। वैकल्पिक प्रोफ़ाइल विवरण केवल मार्गदर्शन को आपके अनुसार बनाने के लिए हैं।',
    collect: 'हम आपका ईमेल, यूज़रनेम, पासवर्ड हैश, वैकल्पिक प्रोफ़ाइल विवरण और आपके द्वारा साझा की गई सामग्री या कार्रवाइयाँ लेते हैं। आधार, PAN, बैंक, कार्ड, UPI, OTP या PIN विवरण कभी न डालें।',
    rights: 'आप सेटिंग्स से अपना डेटा डाउनलोड या अकाउंट हटाने का अनुरोध कर सकते हैं। हटाने पर प्रोफ़ाइल, पोस्ट, कार्रवाइयाँ, प्रतिक्रियाएँ, सत्र और अकाउंट पहचान मिटाई जाती है। सुरक्षा ऑडिट रिकॉर्ड केवल बताई गई अवधारण के अनुसार रखे जाते हैं।',
    retention: 'वर्तमान अवधि लक्ष्य: अकाउंट डेटा हटाने तक; सुरक्षा ऑडिट रिकॉर्ड अधिकतम एक वर्ष; दर-सीमा पहचान हैश के रूप में। होस्टिंग क्षेत्र चुने गए डेटाबेस प्रदाता और डिप्लॉयमेंट कॉन्फ़िगरेशन पर निर्भर करता है।',
    law: 'भारत का डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 और 2025 के नियम चरणों में लागू होंगे। यह सूचना CyberRakshak की वर्तमान प्रस्तावित डेटा प्रक्रियाएँ बताती है; यह कानूनी सलाह या कानूनी अनुपालन का दावा नहीं है। आसान सार और आधिकारिक स्रोतों के लिए हमारी मार्गदर्शिका देखें।',
  },
} as const

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  const t = text[locale]
  return <main className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
    <BackLink locale={locale} />
    <p className="mt-7 text-xs font-semibold uppercase tracking-[.22em] text-blue-300">CyberRakshak</p>
    <h1 className="mt-3 text-4xl font-bold text-white">{t.title}</h1>
    <div className="mt-8 space-y-5 text-base leading-7 text-slate-300">{[t.intro, t.collect, t.rights, t.retention, t.law].map((item) => <p key={item}>{item}</p>)}<p><Link href={`/${locale}/laws`} className="text-blue-200 underline underline-offset-4">{locale === 'hi' ? 'भारत के डिजिटल कानून आसान भाषा में पढ़ें' : 'Read the laws in plain language'}</Link></p></div>
  </main>
}
