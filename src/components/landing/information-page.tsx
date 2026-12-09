import Link from 'next/link'
import { BackLink } from '@/components/shared/back-link'
import { ContactRequestForm } from '@/components/shared/contact-request-form'

type Locale = 'en' | 'hi'
type Kind = 'awareness' | 'resources' | 'help' | 'about'
const RESOURCES_LAST_VERIFIED = '2026-11-05'

const pages = {
  en: {
    awareness: { title: 'Cyber awareness', intro: 'Build safer habits with practical guidance for common online risks.', cards: [
      ['Pause before responding', 'Urgency, secrecy, and pressure to act immediately are reasons to stop and verify.'],
      ['Protect codes and passwords', 'Never share OTPs, PINs, passwords, or screen-sharing access with callers or messages.'],
      ['Verify through a trusted route', 'Open the official app or type a known website address yourself instead of following an unsolicited link.'],
    ], cta: 'Explore scam safety guides' },
    resources: { title: 'Official safety resources', intro: 'Use the official service directly. CyberRakshak is independent and cannot file a complaint on your behalf.', links: [
      ['National Cyber Crime Reporting Portal', 'Report cybercrime through the Government of India portal.', 'https://cybercrime.gov.in'],
      ['National Cyber Crime Helpline — 1930', 'For financial cyber fraud, contact your bank immediately and report promptly through 1930.', 'tel:1930'],
      ['Sanchar Saathi — Chakshu', 'Report suspected fraudulent calls, SMS, and WhatsApp communications using the official DoT portal.', 'https://sancharsaathi.gov.in/'],
      ['RBI digital banking safeguards', 'Read Reserve Bank guidance on protecting digital banking access.', 'https://rbikehtahai.rbi.org.in/safeguards-for-digital-banking.html'],
      ['CERT-In', 'Visit the Indian Computer Emergency Response Team for advisories and cyber security information.', 'https://www.cert-in.org.in/'],
      ['SEBI investor education', 'Check investor education and market related information from SEBI.', 'https://investor.sebi.gov.in/'],
    ] },
    help: { title: 'Report cybercrime and get help', intro: 'If you suspect fraud, act quickly and contact your bank or payment provider using its official app or number.', steps: [
      ['If money was taken', 'Call the National Cyber Crime Helpline at 1930 promptly, then complete the complaint on the official portal.'],
      ['Secure your accounts', 'Contact your bank, wallet, or card provider through a trusted official channel and ask them to secure the affected payment method.'],
      ['Keep relevant evidence', 'Save transaction references, messages, call details, and screenshots. Do not send passwords or OTPs to anyone offering recovery help.'],
    ], cta: 'Open official cybercrime portal' },
    about: { title: 'About CyberRakshak', intro: 'Empowering people to recognize, understand, and defend against digital threats.', body: 'CyberRakshak is an independent cybersecurity awareness and community defense platform. It shares practical educational material and gives people a place to record the safety actions they took.', note: 'CyberRakshak is not affiliated with or endorsed by any government agency. It is not an emergency service and does not file official complaints on a person’s behalf.' },
  },
  hi: {
    awareness: { title: 'साइबर जागरूकता', intro: 'ऑनलाइन जोखिमों के लिए उपयोगी मार्गदर्शन से सुरक्षित आदतें बनाएँ।', cards: [
      ['जवाब देने से पहले रुकें', 'जल्दबाज़ी, गोपनीयता और तुरंत कदम उठाने का दबाव हो तो रुककर पुष्टि करें।'],
      ['कोड और पासवर्ड सुरक्षित रखें', 'कॉलर या संदेश के साथ OTP, PIN, पासवर्ड या स्क्रीन-शेयरिंग एक्सेस साझा न करें।'],
      ['भरोसेमंद माध्यम से पुष्टि करें', 'अनचाहे लिंक के बजाय आधिकारिक ऐप खोलें या वेबसाइट का पता स्वयं लिखें।'],
    ], cta: 'धोखाधड़ी सुरक्षा गाइड देखें' },
    resources: { title: 'आधिकारिक सुरक्षा संसाधन', intro: 'आधिकारिक सेवा का सीधे उपयोग करें। CyberRakshak स्वतंत्र मंच है और आपकी ओर से शिकायत दर्ज नहीं कर सकता।', links: [
      ['राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल', 'भारत सरकार के पोर्टल पर साइबर अपराध रिपोर्ट करें।', 'https://cybercrime.gov.in'],
      ['राष्ट्रीय साइबर अपराध हेल्पलाइन — 1930', 'वित्तीय साइबर धोखाधड़ी होने पर तुरंत बैंक से संपर्क करें और 1930 पर जल्द रिपोर्ट करें।', 'tel:1930'],
      ['संचार साथी — चक्षु', 'संदिग्ध धोखाधड़ी कॉल, SMS और WhatsApp संदेशों की रिपोर्ट आधिकारिक DoT पोर्टल पर करें।', 'https://sancharsaathi.gov.in/'],
      ['RBI डिजिटल बैंकिंग सुरक्षा', 'डिजिटल बैंकिंग सुरक्षा के लिए भारतीय रिज़र्व बैंक का मार्गदर्शन पढ़ें।', 'https://rbikehtahai.rbi.org.in/safeguards-for-digital-banking.html'],
      ['CERT-In', 'सलाह और साइबर सुरक्षा जानकारी के लिए भारतीय कंप्यूटर आपातकालीन प्रतिक्रिया दल देखें।', 'https://www.cert-in.org.in/'],
      ['SEBI निवेशक शिक्षा', 'SEBI की निवेशक शिक्षा और बाज़ार संबंधी जानकारी देखें।', 'https://investor.sebi.gov.in/'],
    ] },
    help: { title: 'साइबर अपराध रिपोर्ट करें और मदद पाएँ', intro: 'धोखाधड़ी का शक हो तो जल्दी कदम उठाएँ और बैंक या भुगतान सेवा से आधिकारिक ऐप या नंबर पर संपर्क करें।', steps: [
      ['यदि पैसे गए हों', 'राष्ट्रीय साइबर अपराध हेल्पलाइन 1930 पर तुरंत कॉल करें, फिर आधिकारिक पोर्टल पर शिकायत पूरी करें।'],
      ['अपने अकाउंट सुरक्षित करें', 'प्रभावित भुगतान माध्यम को सुरक्षित करने के लिए बैंक, वॉलेट या कार्ड प्रदाता से आधिकारिक माध्यम द्वारा संपर्क करें।'],
      ['सबूत सुरक्षित रखें', 'लेनदेन संदर्भ, संदेश, कॉल जानकारी और स्क्रीनशॉट रखें। रिकवरी का दावा करने वाले किसी व्यक्ति को पासवर्ड या OTP न दें।'],
    ], cta: 'आधिकारिक साइबर अपराध पोर्टल खोलें' },
    about: { title: 'CyberRakshak के बारे में', intro: 'लोगों को डिजिटल खतरों को पहचानने, समझने और उनसे बचाव करने में सशक्त बनाना।', body: 'CyberRakshak एक स्वतंत्र साइबर सुरक्षा जागरूकता और सामुदायिक रक्षा मंच है। यह उपयोगी शैक्षिक जानकारी साझा करता है और लोगों को अपने सुरक्षा कदम दर्ज करने की जगह देता है।', note: 'CyberRakshak किसी सरकारी एजेंसी से संबद्ध या समर्थित नहीं है। यह आपातकालीन सेवा नहीं है और किसी की ओर से आधिकारिक शिकायत दर्ज नहीं करता।' },
  },
} as const

export function InformationPage({ locale, kind }: { locale: Locale; kind: Kind }) {
  const copy = pages[locale][kind]
  return <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
    <BackLink locale={locale} />
    <header className="mt-7 max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">{locale === 'hi' ? 'डिजिटल सुरक्षा' : 'Digital safety'}</p><h1 className="mt-3 text-4xl font-bold tracking-tight text-white">{copy.title}</h1><p className="mt-4 leading-7 text-slate-300">{copy.intro}</p></header>
    {'cards' in copy && <section className="mt-9 grid gap-4 md:grid-cols-3">{copy.cards.map(([title, body], index) => <article key={title} className="glass rounded-2xl p-6"><span className="font-mono text-sm text-blue-300">0{index + 1}</span><h2 className="mt-4 text-lg font-semibold text-white">{title}</h2><p className="mt-3 text-sm leading-6 text-slate-400">{body}</p></article>)}</section>}
    {'links' in copy && <section className="mt-9 grid gap-4 md:grid-cols-2">{copy.links.map(([title, body, url]) => <a key={url} href={url} target={url.startsWith('https://') ? '_blank' : undefined} rel={url.startsWith('https://') ? 'noreferrer' : undefined} className="glass rounded-2xl border border-white/10 p-6 transition hover:border-blue-300/30"><h2 className="font-semibold text-white">{title} <span className="text-blue-200" aria-hidden="true">↗</span></h2><p className="mt-2 text-sm leading-6 text-slate-400">{body}</p></a>)}</section>}
    {'links' in copy && <p className="mt-4 text-xs leading-5 text-slate-500">{locale === 'hi' ? `संसाधन ${RESOURCES_LAST_VERIFIED} को जाँचे गए। जानकारी की पुष्टि आधिकारिक साइट पर करें। ये केवल बाहरी लिंक हैं, लाइव एकीकरण या साझेदारी नहीं।` : `Resources last checked ${RESOURCES_LAST_VERIFIED}. Verify details on the official site. These are outbound links only, not a live integration or partnership.`}</p>}
    {'steps' in copy && <section className="mt-9 space-y-4">{copy.steps.map(([title, body], index) => <article key={title} className="glass flex gap-4 rounded-xl p-5"><span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-blue-300/20 font-mono text-sm text-blue-200">{index + 1}</span><div><h2 className="font-semibold text-white">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-300">{body}</p></div></article>)}</section>}
    {'body' in copy && <section className="glass mt-9 rounded-2xl p-6 sm:p-8"><p className="leading-7 text-slate-300">{copy.body}</p><p className="mt-6 border-t border-white/10 pt-5 text-sm leading-6 text-slate-500">{copy.note}</p></section>}
    {'cta' in copy && <Link href={kind === 'awareness' ? `/${locale}/scam-library` : 'https://cybercrime.gov.in'} target={kind === 'help' ? '_blank' : undefined} rel={kind === 'help' ? 'noreferrer' : undefined} className="mt-8 inline-flex rounded-lg bg-blue-500 px-5 py-3 text-sm font-semibold text-[#07038D] hover:bg-blue-400">{copy.cta}{kind === 'help' ? ' ↗' : ' →'}</Link>}
    {kind === 'help' && <ContactRequestForm locale={locale} />}
  </main>
}
