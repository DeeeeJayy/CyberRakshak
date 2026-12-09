import Link from 'next/link'
import { Suspense } from 'react'
import { getRecentCves } from '@/lib/intel/nvd'
import { getCertInStatus } from '@/lib/intel/certin'
import { CveList } from '@/components/events/cve-list'
import { CertInLinks } from '@/components/events/certin-links'
import { BackLink } from '@/components/shared/back-link'
import { CommunityEvents } from '@/components/events/community-events'

type Locale = 'en' | 'hi'

const copy = {
  en: {
    eyebrow: 'Cybersecurity community hub', title: 'Cybersecurity pulse',
    intro: 'Follow vulnerability disclosures, official advisories, emerging scam patterns, and community safety actions from one place.',
    cves: 'Recently published CVEs', cveIntro: 'Recent records from the National Vulnerability Database (NVD). A CVE listing is not proof that your device or service is affected; check the affected versions and vendor guidance.',
    published: 'Published', unscored: 'Not yet scored by NVD', noCves: 'Recent CVE data is temporarily unavailable. Open NVD directly for the current records.', noRecent: 'No CVEs were returned for this recent period.', loading: 'Loading recent NVD records…', checked: 'Source last checked', sourceUnavailable: 'source unavailable', stale: 'This feed may be delayed. Check the official source for the latest updates.',
    certin: 'CERT-In updates', certinIntro: 'India’s Computer Emergency Response Team publishes current activities, alerts, vulnerability notes, and advisories. Follow the original notice for affected versions and recommended action.',
    currentActivities: 'Current activities', advisories: 'Advisory list',
    awareness: 'Awareness and response', awarenessIntro: 'Practical guidance for common fraud patterns, with safer next steps and official reporting links.',
    scamLibrary: 'Open the scam safety library', resources: 'Official safety resources',
    source: 'Official source', reviewed: 'Feed source: NVD. Verify each record and response guidance at the linked official source. NVD data can be delayed or incomplete.',
  },
  hi: {
    eyebrow: 'साइबर सुरक्षा समुदाय केंद्र', title: 'साइबर सुरक्षा अपडेट',
    intro: 'कमज़ोरियों की जानकारी, आधिकारिक सलाह, उभरते धोखाधड़ी तरीकों और समुदाय के सुरक्षा कदमों को एक जगह देखें।',
    cves: 'हाल में प्रकाशित CVE', cveIntro: 'नेशनल वल्नरेबिलिटी डेटाबेस (NVD) के हाल के रिकॉर्ड। CVE सूची से यह साबित नहीं होता कि आपका डिवाइस या सेवा प्रभावित है; प्रभावित संस्करण और विक्रेता की सलाह जाँचें।',
    published: 'प्रकाशित', unscored: 'NVD ने अभी स्कोर नहीं दिया', noCves: 'हाल का CVE डेटा अभी उपलब्ध नहीं है। वर्तमान रिकॉर्ड सीधे NVD पर देखें।', noRecent: 'इस हाल की अवधि में कोई CVE रिकॉर्ड नहीं मिला।', loading: 'हाल के NVD रिकॉर्ड लोड हो रहे हैं…', checked: 'स्रोत की पिछली जाँच', sourceUnavailable: 'स्रोत उपलब्ध नहीं', stale: 'फीड में देरी हो सकती है। नवीनतम अपडेट के लिए आधिकारिक स्रोत देखें।',
    certin: 'CERT-In अपडेट', certinIntro: 'भारत की कंप्यूटर इमरजेंसी रिस्पॉन्स टीम गतिविधियाँ, अलर्ट, वल्नरेबिलिटी नोट और सलाह प्रकाशित करती है। प्रभावित संस्करण और सुझाए गए कदम मूल सूचना पर जाँचें।',
    currentActivities: 'वर्तमान गतिविधियाँ', advisories: 'सलाह सूची',
    awareness: 'जागरूकता और प्रतिक्रिया', awarenessIntro: 'आम धोखाधड़ी के तरीकों के लिए उपयोगी मार्गदर्शन, सुरक्षित अगले कदम और आधिकारिक रिपोर्टिंग लिंक।',
    scamLibrary: 'धोखाधड़ी सुरक्षा गाइड खोलें', resources: 'आधिकारिक सुरक्षा संसाधन',
    source: 'आधिकारिक स्रोत', reviewed: 'फीड स्रोत: NVD। हर रिकॉर्ड और प्रतिक्रिया संबंधी सलाह लिंक किए गए आधिकारिक स्रोत पर जाँचें। NVD का डेटा देर से या अधूरा हो सकता है।',
  },
} as const

export async function CybersecurityHub({ locale }: { locale: Locale }) {
  const t = copy[locale]

  return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
    <BackLink locale={locale} />
    <header className="mt-7 max-w-4xl"><p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">{t.eyebrow}</p><h1 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">{t.title}</h1><p className="mt-4 text-base leading-7 text-slate-300">{t.intro}</p></header>

    <CommunityEvents locale={locale} />

    <section className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_.8fr]">
      <div className="glass rounded-2xl border border-white/10 p-5 sm:p-7">
        <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-300">NVD · CVE</p><h2 className="mt-2 text-2xl font-bold text-white">{t.cves}</h2><p className="mt-3 text-sm leading-6 text-slate-400">{t.cveIntro}</p></div>
        <Suspense fallback={<p className="mt-6 rounded-xl border border-white/10 p-5 text-sm leading-6 text-slate-400" aria-live="polite">{t.loading}</p>}>
          <RecentCves locale={locale} t={t} />
        </Suspense>
      </div>

      <aside className="space-y-5">
        <section className="glass rounded-2xl border border-white/10 p-6"><p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-200">CERT-In</p><h2 className="mt-2 text-xl font-bold text-white">{t.certin}</h2><p className="mt-3 text-sm leading-6 text-slate-400">{t.certinIntro}</p><Suspense fallback={<p className="mt-3 text-xs text-slate-500">{t.loading}</p>}><CertInFreshness locale={locale} t={t} /></Suspense><CertInLinks locale={locale} /></section>
        <section className="glass rounded-2xl border border-white/10 p-6"><p className="text-xs font-semibold uppercase tracking-[.2em] text-amber-200">{t.source}</p><h2 className="mt-2 text-xl font-bold text-white">{t.awareness}</h2><p className="mt-3 text-sm leading-6 text-slate-400">{t.awarenessIntro}</p><Link href={`/${locale}/scam-library`} className="mt-5 inline-flex text-sm font-semibold text-blue-200 underline underline-offset-4">{t.scamLibrary} →</Link><Link href={`/${locale}/resources`} className="mt-3 flex text-sm text-slate-300 underline underline-offset-4">{t.resources} →</Link></section>
      </aside>
    </section>
  </main>
}

async function RecentCves({ locale, t }: { locale: Locale; t: typeof copy.en | typeof copy.hi }) {
  const feed = await getRecentCves()
  const cves = feed.items
  const checkedAt = new Date(feed.checkedAt)
  const isStale = feed.stale
  return <>
    <p className="mt-3 text-xs text-slate-400">{t.checked}: {new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(checkedAt)}{!feed.available ? ` · ${t.sourceUnavailable}` : ''}</p>
    {isStale && <p className="mt-2 text-xs text-amber-200">{t.stale}</p>}
    {cves.length ? <CveList items={cves} locale={locale} /> : <p className="mt-6 rounded-xl border border-white/10 p-5 text-sm leading-6 text-slate-300">{feed.available ? t.noRecent : t.noCves} <a href="https://nvd.nist.gov/vuln/search" target="_blank" rel="noreferrer" className="text-blue-200 underline">NVD ↗</a></p>}
    <p className="mt-4 text-xs leading-5 text-slate-500">{t.reviewed}</p>
  </>
}

async function CertInFreshness({ locale, t }: { locale: Locale; t: typeof copy.en | typeof copy.hi }) {
  const status = await getCertInStatus()
  const checkedAt = new Date(status.checkedAt)
  const isStale = status.stale
  return <div className="mt-3 text-xs text-slate-500">
    <p>{t.checked}: {new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(checkedAt)}{!status.available ? ` · ${t.sourceUnavailable}` : ''}</p>
    {isStale && <p className="mt-2 text-amber-200">{t.stale}</p>}
  </div>
}
