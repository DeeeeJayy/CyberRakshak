import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'terms')
}

import { notFound } from 'next/navigation'
import { BackLink } from '@/components/shared/back-link'

const terms = {
  en: { title: 'Community terms', items: [
    'CyberRakshak provides educational information. It is not an emergency service, a bank, or an official complaint channel.',
    'Do not publish phone numbers, email addresses, payment identifiers, identity documents, links, threats, or instructions that could help someone commit fraud.',
    'Submit only truthful first-hand safety actions. Stories may be reviewed, limited, or removed to protect people and reduce harmful content.',
    'Do not use the service to harass, impersonate, defame, threaten, or expose another person. You remain responsible for content you submit.',
    'The platform may change or remove features for safety, maintenance, or legal reasons. Official resources are linked for convenience; verify current details with the source.',
  ] },
  hi: { title: 'समुदाय की शर्तें', items: [
    'CyberRakshak शैक्षिक जानकारी देता है। यह आपातकालीन सेवा, बैंक या आधिकारिक शिकायत माध्यम नहीं है।',
    'फ़ोन नंबर, ईमेल, भुगतान पहचान, पहचान दस्तावेज़, लिंक, धमकी या धोखाधड़ी में मदद करने वाले निर्देश प्रकाशित न करें।',
    'केवल सच्चे, अपने सुरक्षा कदम साझा करें। लोगों की सुरक्षा और हानिकारक सामग्री कम करने के लिए कहानियों की समीक्षा, सीमित दृश्यता या हटाया जाना संभव है।',
    'सेवा का उपयोग किसी को परेशान करने, उसकी नकल करने, बदनाम करने, धमकाने या निजी जानकारी उजागर करने के लिए न करें। आपके द्वारा भेजी गई सामग्री की ज़िम्मेदारी आपकी है।',
    'सुरक्षा, रखरखाव या कानूनी कारणों से सुविधाएँ बदली या हटाई जा सकती हैं। आधिकारिक संसाधनों के लिंक सुविधा के लिए हैं; नई जानकारी स्रोत से जाँचें।',
  ] },
} as const

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  return <main className="mx-auto max-w-3xl px-5 py-14 sm:px-8"><BackLink locale={locale} /><p className="mt-7 text-xs font-semibold uppercase tracking-[.22em] text-blue-300">CyberRakshak</p><h1 className="mt-3 text-4xl font-bold text-white">{terms[locale].title}</h1><ol className="mt-8 list-decimal space-y-5 pl-6 text-base leading-7 text-slate-300">{terms[locale].items.map((item) => <li key={item}>{item}</li>)}</ol></main>
}
