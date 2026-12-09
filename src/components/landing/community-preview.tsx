import Link from 'next/link'

type Locale = 'en' | 'hi'

const copy = {
  en: {
    eyebrow: 'COMMUNITY PULSE', title: 'Awareness grows when people share.',
    intro: 'A preview of the member posts, helpful replies, and awareness events this community can bring together.',
    demo: 'Demo content · Sample entries', posts: 'Awareness posts', events: 'Community events',
    samplePost: 'Sample community member', dataTopic: 'Privacy · Example post',
    dataStory: 'At a store counter, I asked whether my phone number was required for a printed receipt. I chose the receipt without joining the marketing list.',
    dataAction: 'Ask what information is required and what is optional.',
    commentLabel: 'Sample reply', comment: 'A useful reminder to ask what details are for before sharing them.',
    linkTopic: 'Suspicious message · Example post', linkStory: 'I received a delivery text with a link. I checked the courier’s official app instead of opening it.',
    linkAction: 'Verify through a trusted channel before tapping.',
    eventOne: 'Digital safety Q&A', eventOneDetail: 'Community awareness session · Date to be announced',
    eventTwo: 'Safer online shopping', eventTwoDetail: 'Awareness workshop · Venue and date to be confirmed',
    eventNote: 'These are clearly marked examples. Live event and post data can replace them when available.',
    communityLink: 'Explore the community', updatesLink: 'View security updates',
  },
  hi: {
    eyebrow: 'समुदाय की गतिविधियाँ', title: 'साझा जानकारी से जागरूकता बढ़ती है।',
    intro: 'सदस्यों की पोस्ट, उपयोगी जवाब और जागरूकता कार्यक्रमों का एक नमूना।',
    demo: 'डेमो सामग्री · उदाहरण', posts: 'जागरूकता पोस्ट', events: 'समुदाय के कार्यक्रम',
    samplePost: 'समुदाय के सदस्य का उदाहरण', dataTopic: 'गोपनीयता · उदाहरण पोस्ट',
    dataStory: 'दुकान पर मैंने पूछा कि छपा हुआ बिल लेने के लिए मेरा फ़ोन नंबर देना ज़रूरी है या नहीं। मैंने मार्केटिंग सूची में शामिल हुए बिना बिल लिया।',
    dataAction: 'पूछें कि कौन-सी जानकारी ज़रूरी है और कौन-सी वैकल्पिक।',
    commentLabel: 'उदाहरण जवाब', comment: 'जानकारी साझा करने से पहले उसका उपयोग पूछने की अच्छी याद दिलाई।',
    linkTopic: 'संदिग्ध संदेश · उदाहरण पोस्ट', linkStory: 'मुझे डिलीवरी का लिंक वाला संदेश मिला। खोलने के बजाय मैंने कूरियर का आधिकारिक ऐप देखा।',
    linkAction: 'लिंक खोलने से पहले भरोसेमंद माध्यम से पुष्टि करें।',
    eventOne: 'डिजिटल सुरक्षा प्रश्नोत्तर', eventOneDetail: 'जागरूकता सत्र · तारीख बाद में घोषित होगी',
    eventTwo: 'सुरक्षित ऑनलाइन खरीदारी', eventTwoDetail: 'जागरूकता कार्यशाला · स्थान और तारीख की पुष्टि बाकी',
    eventNote: 'ये स्पष्ट रूप से चिह्नित उदाहरण हैं। उपलब्ध होने पर असली कार्यक्रम और पोस्ट यहाँ दिखाए जा सकते हैं।',
    communityLink: 'समुदाय देखें', updatesLink: 'साइबर अपडेट देखें',
  },
} as const

export function CommunityPreview({ locale }: { locale: Locale }) {
  const t = copy[locale]
  return <section className="border-y border-white/[.07] bg-white/[.015] py-16 sm:py-20" aria-labelledby="community-preview-title">
    <div className="mx-auto max-w-7xl px-5 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#FF6821]">{t.eyebrow}</p><h2 id="community-preview-title" className="mt-3 text-3xl font-bold text-white sm:text-4xl">{t.title}</h2><p className="mt-3 leading-7 text-slate-300">{t.intro}</p></div>
        <span className="inline-flex min-h-8 items-center rounded-full border border-[#FF6821]/20 bg-[#FF6821]/[.05] px-3 text-[10px] font-bold uppercase tracking-[.13em] text-[#FF8955]">{t.demo}</span>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.25fr_.75fr]">
        <section aria-labelledby="sample-posts-title">
          <h3 id="sample-posts-title" className="mb-3 text-sm font-semibold text-slate-200">{t.posts}</h3>
          <div className="space-y-4">
            <article className="glass rounded-2xl border border-white/10 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-white">{t.samplePost}</p><span className="rounded-full border border-emerald-300/15 bg-emerald-300/[.04] px-2.5 py-1 text-[10px] font-medium text-emerald-200">{t.dataTopic}</span></div>
              <p className="mt-4 text-sm leading-6 text-slate-200">{t.dataStory}</p>
              <p className="mt-3 rounded-xl border border-white/[.07] bg-white/[.025] p-3 text-xs leading-5 text-slate-300"><span className="font-semibold text-[#FF8955]">{locale === 'hi' ? 'कदम:' : 'Action:'}</span> {t.dataAction}</p>
              <div className="mt-4 border-t border-white/[.07] pt-3"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">{t.commentLabel}</p><p className="mt-1.5 text-xs leading-5 text-slate-300">“{t.comment}”</p></div>
            </article>
            <article className="glass rounded-2xl border border-white/10 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-white">{t.samplePost}</p><span className="rounded-full border border-[#FF6821]/20 bg-[#FF6821]/[.05] px-2.5 py-1 text-[10px] font-medium text-[#FF8955]">{t.linkTopic}</span></div>
              <p className="mt-4 text-sm leading-6 text-slate-200">{t.linkStory}</p>
              <p className="mt-3 rounded-xl border border-white/[.07] bg-white/[.025] p-3 text-xs leading-5 text-slate-300"><span className="font-semibold text-[#FF8955]">{locale === 'hi' ? 'कदम:' : 'Action:'}</span> {t.linkAction}</p>
            </article>
          </div>
        </section>

        <aside aria-labelledby="sample-events-title" className="glass rounded-2xl border border-white/10 p-5 sm:p-6">
          <h3 id="sample-events-title" className="text-sm font-semibold text-slate-200">{t.events}</h3>
          <div className="mt-4 space-y-3">
            {[t.eventOne, t.eventTwo].map((title, index) => <article key={title} className="rounded-xl border border-white/[.08] bg-white/[.025] p-4"><span className="text-[10px] font-bold uppercase tracking-[.14em] text-[#FF8955]">{locale === 'hi' ? 'उदाहरण कार्यक्रम' : 'Sample event'}</span><h4 className="mt-2 font-semibold text-white">{title}</h4><p className="mt-1.5 text-xs leading-5 text-slate-400">{index === 0 ? t.eventOneDetail : t.eventTwoDetail}</p></article>)}
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">{t.eventNote}</p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/[.07] pt-4 text-sm font-semibold"><Link prefetch={false} href={`/${locale}/community`} className="text-[#FF8955] hover:text-white">{t.communityLink} →</Link><Link prefetch={false} href={`/${locale}/events`} className="text-slate-300 hover:text-white">{t.updatesLink} →</Link></div>
        </aside>
      </div>
    </div>
  </section>
}
