import Link from 'next/link'

type Locale = 'en' | 'hi'

const content = {
  en: {
    eyebrow: 'COMMUNITY AWARENESS', title: 'Events and learning sessions',
    intro: 'A place for practical safety conversations, workshops, and community-led awareness. Dates and registration will appear here once confirmed.',
    demo: 'Sample event · Schedule not announced', format: 'Format', date: 'Date', venue: 'Venue', audience: 'Who it is for',
    online: 'Online or local session · To be confirmed', dateTbd: 'To be announced', venueTbd: 'To be confirmed',
    events: [
      { title: 'Digital safety Q&A', description: 'Ask practical questions about suspicious messages, account security, and where to find official help.', audience: 'Open to community members and families' },
      { title: 'Safer online shopping', description: 'Discuss privacy-conscious choices at checkout, payment safety, and how to verify a seller or delivery message.', audience: 'Open to shoppers, families, and community groups' },
    ],
    follow: 'Explore the community', past: 'Past event recordings and summaries will be listed here after they are reviewed and published.',
  },
  hi: {
    eyebrow: 'समुदाय जागरूकता', title: 'कार्यक्रम और सीखने के सत्र',
    intro: 'व्यावहारिक सुरक्षा बातचीत, कार्यशालाओं और समुदाय-आधारित जागरूकता के लिए एक जगह। तारीख और पंजीकरण की जानकारी पुष्टि के बाद यहाँ आएगी।',
    demo: 'नमूना कार्यक्रम · समय घोषित नहीं', format: 'प्रारूप', date: 'तारीख', venue: 'स्थान', audience: 'किसके लिए',
    online: 'ऑनलाइन या स्थानीय सत्र · पुष्टि बाकी', dateTbd: 'बाद में घोषित होगी', venueTbd: 'पुष्टि बाकी',
    events: [
      { title: 'डिजिटल सुरक्षा प्रश्नोत्तर', description: 'संदिग्ध संदेश, अकाउंट सुरक्षा और आधिकारिक सहायता के बारे में व्यावहारिक सवाल पूछें।', audience: 'समुदाय के सदस्य और परिवार' },
      { title: 'सुरक्षित ऑनलाइन खरीदारी', description: 'चेकआउट के समय गोपनीयता, भुगतान सुरक्षा और विक्रेता या डिलीवरी संदेश की पुष्टि पर चर्चा करें।', audience: 'खरीदार, परिवार और समुदाय समूह' },
    ],
    follow: 'समुदाय देखें', past: 'समीक्षा और प्रकाशन के बाद पुराने कार्यक्रमों की रिकॉर्डिंग और सारांश यहाँ दिखेंगे।',
  },
} as const

export function CommunityEvents({ locale }: { locale: Locale }) {
  const t = content[locale]
  return <section className="mt-10" aria-labelledby="community-events-title">
    <div className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[.22em] text-[#FF6821]">{t.eyebrow}</p><h2 id="community-events-title" className="mt-3 text-2xl font-bold text-white sm:text-3xl">{t.title}</h2><p className="mt-3 text-sm leading-6 text-slate-400">{t.intro}</p></div>
    <div className="mt-5 grid gap-4 md:grid-cols-2">
      {t.events.map((event) => <article key={event.title} className="glass rounded-2xl border border-white/10 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="text-lg font-semibold text-white">{event.title}</h3><span className="rounded-full border border-[#FF6821]/25 bg-[#FF6821]/[.06] px-2.5 py-1 text-[10px] font-semibold text-[#FF8955]">{t.demo}</span></div>
        <p className="mt-3 text-sm leading-6 text-slate-300">{event.description}</p>
        <dl className="mt-5 grid gap-3 border-t border-white/[.08] pt-4 sm:grid-cols-2">
          <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{t.date}</dt><dd className="mt-1 text-xs text-slate-300">{t.dateTbd}</dd></div>
          <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{t.venue}</dt><dd className="mt-1 text-xs text-slate-300">{t.venueTbd}</dd></div>
          <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{t.format}</dt><dd className="mt-1 text-xs text-slate-300">{t.online}</dd></div>
          <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{t.audience}</dt><dd className="mt-1 text-xs text-slate-300">{event.audience}</dd></div>
        </dl>
        <p className="mt-4 rounded-lg border border-white/[.07] bg-white/[.025] p-3 text-xs leading-5 text-slate-400">{locale === 'hi' ? 'तारीख और पंजीकरण की पुष्टि होने तक यह केवल एक उदाहरण है।' : 'This is a sample listing; registration is not open until a date is confirmed.'}</p>
        <Link href={`/${locale}/community`} className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-white/15 px-3.5 text-sm font-semibold text-slate-100 hover:border-[#FF6821]/35 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]">{t.follow} →</Link>
      </article>)}
    </div>
    <p className="mt-4 rounded-xl border border-white/[.08] bg-white/[.02] p-4 text-xs leading-5 text-slate-500">{t.past}</p>
  </section>
}
