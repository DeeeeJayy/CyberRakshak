import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'laws')
}

import { notFound } from 'next/navigation'
import { BackLink } from '@/components/shared/back-link'
import Link from 'next/link'

const content = {
  en: {
    eyebrow: 'A plain-language guide', title: 'Your digital rights and the law in India',
    intro: 'A practical starting point for understanding cyber safety and personal data. This summary is educational, not legal advice; the official text and the facts of each case matter.',
    cards: [
      { title: 'Information Technology Act, 2000', tag: 'Online activity and cyber offences', text: 'The IT Act gives legal recognition to electronic records and transactions, and includes provisions addressing certain cyber offences and intermediary responsibilities. Related rules and other laws may also apply. What applies depends on the facts; this guide does not decide whether an act is illegal.', points: ['If someone threatens, impersonates, or misuses your account, save relevant evidence and report through official channels.', 'Do not retaliate, publish someone’s personal details, or assume a message alone proves an offence.'] },
      { title: 'Digital Personal Data Protection Act, 2023', tag: 'How organizations use digital personal data', text: 'The DPDP framework concerns digital personal data processed for lawful purposes. It sets out responsibilities for organizations handling data and rights for individuals, subject to the Act, rules, exceptions, and commencement notifications.', points: ['You can ask what personal data is collected and why, and use the organization’s stated route to exercise applicable rights or raise a grievance.', 'The Act and 2025 Rules have a phased start. Under the published commencement notifications, core provisions are scheduled from 13 May 2027; some provisions start earlier. Check the latest official notices before relying on a date.'] },
      { title: 'What this means on CyberRakshak', tag: 'Your choices here', text: 'CyberRakshak is an independent educational platform. Its privacy notice explains the account data and content it uses. Signed-in users can export account data or request account deletion in Settings. Deletion removes account and community data described in the notice; limited security records may be retained or anonymized under the retention policy.', points: ['Share only what is needed. Never post OTPs, passwords, bank details, Aadhaar, PAN, or another person’s contact details.', 'For data questions or deletion, use Settings while signed in. A public privacy contact channel has not yet been configured.', 'CyberRakshak does not file official complaints or provide legal representation.'] },
    ],
    nextTitle: 'If you need help now', nextText: 'If money was taken, contact your bank or payment provider through its official channel and call 1930 promptly. For cybercrime complaints, use the National Cyber Crime Reporting Portal. Keep evidence and do not pay anyone promising guaranteed recovery.',
    linksTitle: 'Official sources', links: [
      ['Information Technology Act, 2000 — India Code', 'https://www.indiacode.nic.in/indiacode/handle/123456789/21433?view_type=browse'],
      ['DPDP Act, 2023 — MeitY', 'https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf'],
      ['DPDP Rules, 2025 and official commencement documents — MeitY', 'https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa?pageTitle=Digital-Personal-Data-Protection-Rules-2025%3B'],
      ['DPDP Act commencement notification — Gazette of India', 'https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf'],
      ['CERT-In — cybersecurity advisories and directions', 'https://www.cert-in.org.in/'],
      ['National Cyber Crime Reporting Portal', 'https://cybercrime.gov.in'],
    ], reviewed: 'Legal sources last checked 5 November 2026. Laws and commencement dates can change; confirm current details with the official source or a qualified lawyer.', privacy: 'Read the CyberRakshak privacy notice',
  },
  hi: {
    eyebrow: 'आसान भाषा में मार्गदर्शिका', title: 'भारत में आपके डिजिटल अधिकार और कानून',
    intro: 'साइबर सुरक्षा और व्यक्तिगत डेटा को समझने की व्यावहारिक शुरुआत। यह सार केवल शैक्षिक जानकारी है, कानूनी सलाह नहीं; आधिकारिक कानून और हर मामले के तथ्य महत्वपूर्ण हैं।',
    cards: [
      { title: 'सूचना प्रौद्योगिकी अधिनियम, 2000', tag: 'ऑनलाइन गतिविधि और साइबर अपराध', text: 'IT Act इलेक्ट्रॉनिक रिकॉर्ड और लेनदेन को कानूनी मान्यता देता है और कुछ साइबर अपराधों तथा मध्यस्थों की ज़िम्मेदारियों से जुड़े प्रावधान रखता है। संबंधित नियम और अन्य कानून भी लागू हो सकते हैं। क्या लागू होगा, यह मामले के तथ्यों पर निर्भर है; यह मार्गदर्शिका किसी काम को अपराध घोषित नहीं करती।', points: ['धमकी, किसी की नकल या अकाउंट के दुरुपयोग पर संबंधित सबूत सुरक्षित रखें और आधिकारिक माध्यम से रिपोर्ट करें।', 'बदला न लें, किसी की निजी जानकारी प्रकाशित न करें और केवल संदेश के आधार पर अपराध तय न मानें।'] },
      { title: 'डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023', tag: 'संस्थाएँ डिजिटल व्यक्तिगत डेटा कैसे उपयोग करती हैं', text: 'DPDP ढाँचा वैध उद्देश्यों के लिए संसाधित डिजिटल व्यक्तिगत डेटा से जुड़ा है। इसमें डेटा संभालने वाले संगठनों की ज़िम्मेदारियाँ और लोगों के अधिकार दिए गए हैं; ये अधिनियम, नियमों, अपवादों और लागू होने की सरकारी अधिसूचनाओं के अधीन हैं।', points: ['आप पूछ सकते हैं कि कौन-सा व्यक्तिगत डेटा लिया जा रहा है और क्यों, और लागू अधिकार या शिकायत के लिए संगठन का बताया हुआ माध्यम इस्तेमाल कर सकते हैं।', 'अधिनियम और 2025 के नियम चरणों में लागू होंगे। प्रकाशित अधिसूचनाओं के अनुसार मुख्य प्रावधान 13 मई 2027 से लागू होने के लिए निर्धारित हैं; कुछ प्रावधान पहले शुरू होते हैं। किसी तारीख पर भरोसा करने से पहले नवीनतम सरकारी अधिसूचना देखें।'] },
      { title: 'CyberRakshak पर इसका अर्थ', tag: 'आपके विकल्प', text: 'CyberRakshak एक स्वतंत्र शैक्षिक मंच है। इसकी गोपनीयता सूचना बताती है कि अकाउंट डेटा और सामग्री का उपयोग कैसे होता है। साइन-इन किए उपयोगकर्ता सेटिंग्स में डेटा डाउनलोड कर सकते हैं या अकाउंट हटाने का अनुरोध कर सकते हैं। हटाने पर सूचना में वर्णित अकाउंट और सामुदायिक डेटा हटता है; सीमित सुरक्षा रिकॉर्ड अवधारण नीति के अनुसार रखे या पहचान-रहित किए जा सकते हैं।', points: ['केवल ज़रूरी जानकारी साझा करें। OTP, पासवर्ड, बैंक विवरण, आधार, PAN या किसी और के संपर्क विवरण कभी पोस्ट न करें।', 'डेटा संबंधी सवाल या हटाने के अनुरोध के लिए साइन-इन करके सेटिंग्स खोलें। अभी सार्वजनिक गोपनीयता संपर्क माध्यम उपलब्ध नहीं है।', 'CyberRakshak आधिकारिक शिकायत दर्ज नहीं करता और कानूनी प्रतिनिधित्व नहीं देता।'] },
    ],
    nextTitle: 'अभी मदद चाहिए?', nextText: 'पैसे गए हों तो बैंक या भुगतान सेवा से उसके आधिकारिक माध्यम पर संपर्क करें और जल्द 1930 पर कॉल करें। साइबर अपराध की शिकायत राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल पर करें। सबूत रखें और गारंटीड रिकवरी का दावा करने वाले को पैसे न दें।',
    linksTitle: 'आधिकारिक स्रोत', links: [
      ['सूचना प्रौद्योगिकी अधिनियम, 2000 — India Code', 'https://www.indiacode.nic.in/indiacode/handle/123456789/21433?view_type=browse'],
      ['DPDP अधिनियम, 2023 — MeitY', 'https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf'],
      ['DPDP नियम, 2025 और लागू होने के सरकारी दस्तावेज़ — MeitY', 'https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa?pageTitle=Digital-Personal-Data-Protection-Rules-2025%3B'],
      ['DPDP अधिनियम लागू होने की अधिसूचना — भारत का राजपत्र', 'https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf'],
      ['CERT-In — साइबर सुरक्षा सलाह और निर्देश', 'https://www.cert-in.org.in/'],
      ['राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल', 'https://cybercrime.gov.in'],
    ], reviewed: 'कानूनी स्रोत 5 नवंबर 2026 को जाँचे गए। कानून और लागू होने की तारीखें बदल सकती हैं; नवीनतम जानकारी आधिकारिक स्रोत या योग्य वकील से जाँचें।', privacy: 'CyberRakshak की गोपनीयता सूचना पढ़ें',
  },
} as const

export default async function LawsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  const t = content[locale]
  return <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
    <BackLink locale={locale} />
    <header className="mt-7 max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">{t.eyebrow}</p><h1 className="mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">{t.title}</h1><p className="mt-4 leading-7 text-slate-300">{t.intro}</p></header>
    <section className="mt-9 grid gap-4 lg:grid-cols-3">{t.cards.map((card, i) => <article key={card.title} className="glass rounded-2xl border border-white/10 p-6"><p className="font-mono text-sm text-blue-300">0{i + 1} · {card.tag}</p><h2 className="mt-4 text-xl font-semibold text-white">{card.title}</h2><p className="mt-3 text-sm leading-6 text-slate-300">{card.text}</p><ul className="mt-5 space-y-3 border-t border-white/10 pt-4">{card.points.map((point) => <li key={point} className="flex gap-2 text-sm leading-6 text-slate-400"><span className="text-emerald-300" aria-hidden="true">✓</span><span>{point}</span></li>)}</ul></article>)}</section>
    <section className="mt-8 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-6"><h2 className="text-lg font-semibold text-white">{t.nextTitle}</h2><p className="mt-2 max-w-4xl text-sm leading-6 text-slate-300">{t.nextText}</p></section>
    <section className="mt-10"><h2 className="text-2xl font-bold text-white">{t.linksTitle}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{t.links.map(([label, href]) => <a key={href} href={href} target="_blank" rel="noreferrer" className="glass rounded-xl border border-white/10 p-4 text-sm font-medium text-blue-100 transition hover:border-blue-300/30">{label}<span className="ml-2" aria-hidden="true">↗</span></a>)}</div><p className="mt-4 text-xs leading-5 text-slate-500">{t.reviewed}</p></section>
    <Link href={`/${locale}/privacy`} className="mt-7 inline-flex text-sm text-blue-200 underline underline-offset-4">{t.privacy} →</Link>
  </main>
}
