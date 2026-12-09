import Link from 'next/link'
import { HeroVisual } from '@/components/three/hero-visual'
import { Reveal } from '@/components/shared/reveal'
import { CommunityPreview } from '@/components/landing/community-preview'
import { categoryNames } from '@/lib/content/categories'
import { ScamCategoryValues } from '@/lib/validation/schemas/community'

const content = {
  en: {
    nav: ['Security updates', 'Awareness', 'Safety library', 'Resources', 'About'], menu: 'Menu', signIn: 'Sign in', getHelp: '1930 · Get help', heroEyebrow: 'Digital safety for everyone',
    title: 'A safer digital India starts with you.', subtitle: 'Recognize the warning signs. Understand what to do next. Help others stay safe.', tagline: 'पहचानें · समझें · सुरक्षित रहें',
    join: 'Join the community', explore: 'Explore scam and privacy guides', mission: 'Awareness is your first line of defence.',
    missionBody: 'CyberRakshak helps people make confident choices online with clear guidance, practical resources, and a community built around safer actions.',
    ticker: 'SCAM PATTERNS TO WATCH', patterns: ['Unexpected payment requests', 'Urgent “digital arrest” threats', 'KYC links asking for credentials', 'Jobs that require upfront fees'],
    threats: 'Know the patterns', threatsBody: 'Scams often rely on urgency, secrecy, and requests for codes or money. Learn the common warning signs before you respond.',
    community: 'Safer together', communityBody: 'Sign in to read reviewed stories, record safety actions, and share what you did after a suspicious message or call.',
    learn: 'Learn how to recognize scams', story: 'Sign in or join the community', report: 'If money was lost, call 1930 promptly and report at cybercrime.gov.in.',
    awareness: 'Simple steps make a difference', awarenessCards: ['Pause before you pay', 'Never share an OTP', 'Verify through an official channel'],
    awarenessDescriptions: ['Check who is asking and confirm the payment inside your bank or UPI app.', 'An OTP can authorize access or a payment. Genuine support staff do not need you to read it out.', 'Use the phone number or website you find independently on an official source.'],
    visualLabel: 'A safer response, step by step', visualBadge: 'Illustrative example', visualMessage: '“Your account will be blocked. Verify now.”', visualSignal: 'Urgency is a warning sign', visualSteps: ['Pause. Do not tap the link.', 'Open the official app yourself.', 'Report or block the message.'],
    footerVdp: 'Vulnerability disclosure',
    resources: 'Trusted help, when you need it', resourceText: 'If you have lost money to cyber fraud, contact the official National Cyber Crime Helpline and reporting portal.',
    pulse: 'Cybersecurity pulse', pulseText: 'Follow newly published CVEs, CERT-In advisories, and practical safety guidance in one focused hub.', pulseLink: 'Explore security updates',
    footer: 'Independent awareness platform. Not affiliated with or endorsed by any government agency.',
  },
  hi: {
    nav: ['साइबर अपडेट', 'जागरूकता', 'सुरक्षा गाइड', 'संसाधन', 'हमारे बारे में'], menu: 'मेन्यू', signIn: 'साइन इन', getHelp: '1930 · मदद', heroEyebrow: 'सबके लिए डिजिटल सुरक्षा',
    title: 'सुरक्षित डिजिटल भारत की शुरुआत आपसे।', subtitle: 'चेतावनी के संकेत पहचानें। जानें कि आगे क्या करें। दूसरों को सुरक्षित रहने में मदद करें।', tagline: 'पहचानें · समझें · सुरक्षित रहें',
    join: 'समुदाय से जुड़ें', explore: 'धोखाधड़ी और गोपनीयता गाइड देखें', mission: 'जागरूकता आपकी पहली सुरक्षा है।',
    missionBody: 'CyberRakshak स्पष्ट मार्गदर्शन, उपयोगी संसाधन और सुरक्षित कदमों पर बने समुदाय के साथ लोगों को ऑनलाइन आत्मविश्वास से निर्णय लेने में मदद करता है।',
    ticker: 'धोखाधड़ी के संकेत', patterns: ['अचानक भुगतान की माँग', '“डिजिटल अरेस्ट” की धमकी', 'जानकारी माँगने वाले KYC लिंक', 'पहले शुल्क माँगने वाली नौकरी'],
    threats: 'धोखाधड़ी के तरीके पहचानें', threatsBody: 'धोखेबाज़ अक्सर जल्दबाज़ी, गोपनीयता और OTP या पैसे की माँग करते हैं। जवाब देने से पहले सामान्य संकेत जानें।',
    community: 'साथ मिलकर सुरक्षित', communityBody: 'समीक्षित कहानियाँ पढ़ने, सुरक्षा कदम दर्ज करने और अपना अनुभव साझा करने के लिए साइन इन करें।',
    learn: 'धोखाधड़ी पहचानना सीखें', story: 'साइन इन करें या समुदाय से जुड़ें', report: 'पैसे का नुकसान हुआ हो तो 1930 पर कॉल करें और cybercrime.gov.in पर रिपोर्ट करें।',
    awareness: 'छोटे कदम, बड़ा फर्क', awarenessCards: ['भुगतान से पहले रुकें', 'OTP कभी साझा न करें', 'आधिकारिक माध्यम से जाँचें'],
    awarenessDescriptions: ['किसने माँगा है जाँचें और अपने बैंक या UPI ऐप में भुगतान की पुष्टि करें।', 'OTP से अकाउंट या भुगतान की अनुमति मिल सकती है। असली सहायता कर्मी इसे आपसे नहीं माँगते।', 'आधिकारिक स्रोत से नंबर या वेबसाइट स्वयं ढूँढ़कर संपर्क करें।'],
    visualLabel: 'सुरक्षित प्रतिक्रिया के आसान कदम', visualBadge: 'केवल उदाहरण', visualMessage: '“आपका अकाउंट बंद होगा। अभी पुष्टि करें।”', visualSignal: 'जल्दबाज़ी चेतावनी का संकेत है', visualSteps: ['रुकें। लिंक न खोलें।', 'आधिकारिक ऐप स्वयं खोलें।', 'संदेश को रिपोर्ट या ब्लॉक करें।'],
    footerVdp: 'कमज़ोरी की जिम्मेदार सूचना',
    resources: 'ज़रूरत पर विश्वसनीय मदद', resourceText: 'साइबर धोखाधड़ी में पैसे खोए हों, तो आधिकारिक राष्ट्रीय साइबर अपराध हेल्पलाइन और रिपोर्टिंग पोर्टल से संपर्क करें।',
    pulse: 'साइबर सुरक्षा अपडेट', pulseText: 'नए CVE, CERT-In सलाह और उपयोगी सुरक्षा जानकारी एक ही जगह देखें।', pulseLink: 'साइबर अपडेट देखें',
    footer: 'स्वतंत्र जागरूकता मंच। किसी सरकारी एजेंसी से संबद्ध या समर्थित नहीं।',
  },
} as const

export function LandingPage({ locale }: { locale: 'en' | 'hi' }) {
  const t = content[locale]
  const links = ['/events', '/awareness', '/scam-library', '/resources', '/about']
  return <main className="overflow-hidden">
    <nav className="sticky top-0 z-30 isolate border-b border-white/[.08] bg-[#080A0D]/95 px-4 shadow-[0_8px_24px_rgba(0,0,0,.16)] backdrop-blur-md sm:px-5" aria-label={locale === 'hi' ? 'मुख्य नेविगेशन' : 'Main navigation'}>
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4">
        <Link prefetch={false} href={`/${locale}`} className="inline-flex shrink-0 items-center gap-2.5 rounded-lg py-2 font-display text-lg font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6821]"><span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg border border-[#FF6821]/25 bg-[#FF6821]/[.08] text-sm text-[#FF8955]">◈</span><span>CyberRakshak</span></Link>
        <div className="hidden items-center gap-1 lg:flex">
          <div className="flex items-center gap-0.5 text-sm text-slate-300">
            {t.nav.map((label, index) => <Link prefetch={false} className="inline-flex min-h-10 items-center rounded-lg px-2.5 transition-colors hover:bg-white/[.055] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FF6821] xl:px-3" key={label} href={`/${locale}${links[index]}`}>{label}</Link>)}
          </div>
          <span aria-hidden="true" className="mx-2 h-6 w-px bg-white/10" />
          <Link prefetch={false} className="inline-flex min-h-10 items-center rounded-lg bg-[#FF6821] px-3.5 text-sm font-bold text-[#07038D] transition-colors hover:bg-[#ff8145] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]" href={`/${locale}/report-help`}>{t.getHelp}</Link>
          <Link prefetch={false} className="ml-1 inline-flex min-h-10 items-center rounded-lg border border-white/15 px-3.5 text-sm font-semibold text-slate-100 transition-colors hover:border-white/30 hover:bg-white/[.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]" href={`/${locale}/login`}>{t.signIn}</Link>
        </div>
        <details className="relative lg:hidden">
          <summary aria-label={t.menu} className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-xl border border-white/15 bg-white/[.035] px-3.5 text-sm font-semibold text-white transition-colors hover:border-white/25 hover:bg-white/[.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]"><span>{t.menu}</span><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4"><path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg></summary>
          <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 max-h-[min(70svh,32rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-2xl border border-white/12 bg-[#090B0F]/[.98] p-2 shadow-[0_20px_60px_rgba(0,0,0,.45)] backdrop-blur-md">
            <nav aria-label={locale === 'hi' ? 'पेज लिंक' : 'Page links'} className="flex flex-col gap-1">
              {t.nav.map((label, index) => <Link prefetch={false} className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm text-slate-200 transition-colors hover:bg-white/[.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FF6821]" key={label} href={`/${locale}${links[index]}`}>{label}</Link>)}
              <Link prefetch={false} className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-[#FF6821] px-3.5 text-sm font-bold text-[#07038D] hover:bg-[#ff8145]" href={`/${locale}/report-help`}>{t.getHelp}</Link>
              <Link prefetch={false} className="inline-flex min-h-11 items-center rounded-xl border border-white/10 px-3.5 text-sm font-semibold text-slate-100 hover:bg-white/[.05]" href={`/${locale}/login`}>{t.signIn}</Link>
            </nav>
          </div>
        </details>
      </div>
    </nav>

    <section className="relative mx-auto grid min-h-[650px] max-w-7xl items-center gap-4 px-5 py-16 lg:grid-cols-[1.05fr_.95fr] lg:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-20 size-[440px] rounded-full bg-blue-500/[.08] blur-[120px]" />
      <div className="relative z-10 max-w-2xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-300/[.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[.2em] text-blue-200"><span className="size-1.5 rounded-full bg-emerald-300" />{t.heroEyebrow}</p>
        <h1 className="mt-7 text-5xl font-bold leading-[1.04] tracking-[-.04em] text-white sm:text-6xl lg:text-7xl">{t.title}</h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">{t.subtitle}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/${locale}/register`} className="rounded-lg bg-blue-500 px-5 py-3 font-semibold text-[#07038D] shadow-blue-glow transition hover:-translate-y-0.5 hover:bg-blue-400">{t.join}</Link>
          <Link href={`/${locale}/scam-library`} className="rounded-lg border border-white/15 px-5 py-3 font-semibold text-slate-100 transition hover:border-white/35 hover:bg-white/[.04]">{t.explore}</Link>
        </div>
        <p className={`mt-8 text-sm font-semibold tracking-[.12em] text-slate-300 ${locale === 'hi' ? 'font-devanagari' : 'uppercase'}`}>{t.tagline}</p>
      </div>
      <div className="relative z-0 mx-auto w-full max-w-[500px]"><HeroVisual /></div>
    </section>

    <section className="mx-auto -mt-5 max-w-7xl px-5 pb-8 sm:-mt-8 sm:px-8" aria-label={t.pulse}>
      <div className="glass flex flex-col gap-5 rounded-2xl border border-blue-300/20 bg-[linear-gradient(110deg,rgba(255,104,33,.1),rgba(7,96,51,.08))] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div><p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-200">NVD · CERT-In · CyberRakshak</p><h2 className="mt-2 text-2xl font-bold text-white">{t.pulse}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{t.pulseText}</p></div>
        <Link prefetch={false} href={`/${locale}/events`} className="inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-500 px-5 py-3 text-sm font-semibold text-[#07038D] shadow-blue-glow transition hover:bg-blue-400">{t.pulseLink} →</Link>
      </div>
    </section>

    <CommunityPreview locale={locale} />

    <section className="relative isolate overflow-hidden border-y border-white/[.08] bg-[#07038D]/60 py-16 sm:py-20" aria-labelledby="illustration-title">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/2 size-80 -translate-y-1/2 rounded-full bg-[#FF6821]/[.07] blur-[100px]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 lg:grid-cols-[.85fr_1.15fr]">
        <div><p className="text-xs font-semibold uppercase tracking-[.22em] text-[#FF6821]">{locale === 'hi' ? 'केवल उदाहरणात्मक चित्र' : 'Illustrative visualization only'}</p><h2 id="illustration-title" className="mt-3 max-w-lg text-3xl font-bold text-white sm:text-4xl">{locale === 'hi' ? 'धमकी के पैटर्न समझें' : 'Understand threat patterns'}</h2><p className="mt-4 max-w-xl leading-7 text-slate-300">{locale === 'hi' ? 'ठहरकर जाँचें, फिर सुरक्षित कदम चुनें। यह उदाहरण केवल जागरूकता के लिए है—यह लाइव खतरे की जानकारी या स्कैन नहीं है।' : 'Pause, verify independently, then choose a safer next step. This example is for awareness only—not a live threat feed, scan, or detection service.'}</p></div>
        <div className="glass relative rounded-3xl border border-white/10 p-5 shadow-[0_24px_70px_rgba(0,0,0,.2)] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold text-white">{t.visualLabel}</h3><span className="rounded-full border border-[#FF6821]/25 bg-[#FF6821]/[.06] px-3 py-1 text-[10px] font-bold uppercase tracking-[.16em] text-[#FF6821]">{t.visualBadge}</span></div>
          <div className="mt-5 rounded-2xl border border-[#FF6821]/20 bg-[#FF6821]/[.045] p-4 sm:p-5"><p className="text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">{locale === 'hi' ? 'संदेश का उदाहरण' : 'Example message'}</p><p className="mt-2 text-lg font-semibold leading-7 text-white">{t.visualMessage}</p><p className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#FF6821]"><span className="size-1.5 rounded-full bg-[#FF6821]" />{t.visualSignal}</p></div>
          <ol className="mt-5 grid gap-3 sm:grid-cols-3">{t.visualSteps.map((step, index) => <li key={step} className="flex gap-3 rounded-xl border border-white/[.08] bg-white/[.025] p-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[#FF6821]/30 text-xs font-bold text-[#FF6821]">0{index + 1}</span><span className="text-xs leading-5 text-slate-200">{step}</span></li>)}</ol>
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-5 py-16 sm:py-20" aria-labelledby="library-preview-title">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">{locale === 'hi' ? 'भारत के लिए जागरूकता' : 'Awareness for India'}</p><h2 id="library-preview-title" className="mt-3 text-3xl font-bold text-white">{locale === 'hi' ? 'धोखाधड़ी और गोपनीयता गाइड' : 'Scam and privacy guides'}</h2></div><Link href={`/${locale}/scam-library`} className="text-sm font-semibold text-blue-200 underline">{locale === 'hi' ? 'सभी गाइड देखें →' : 'Explore all guides →'}</Link></div>
      <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{ScamCategoryValues.map((category, index) => <Link key={category} href={`/${locale}/scam-library#${category}`} className="glass group flex min-h-24 flex-col justify-between rounded-xl border border-white/10 p-4 transition hover:-translate-y-0.5 hover:border-amber-300/40 hover:bg-white/[.06]">
        <span className="font-mono text-[10px] tracking-[.18em] text-amber-200">{String(index + 1).padStart(2, '0')}</span>
        <span className="mt-3 text-sm font-semibold leading-5 text-slate-100">{categoryNames[category][locale === 'hi' ? 1 : 0]} <span aria-hidden="true" className="text-amber-200 opacity-0 transition group-hover:opacity-100">↗</span></span>
      </Link>)}</div>
    </section>

    <section className="border-y border-white/[.07] bg-white/[.02] py-6" aria-label={t.ticker}>
      <div className="mx-auto max-w-7xl px-5">
        <p className="mb-4 text-[10px] font-bold uppercase tracking-[.2em] text-[#FF6821]">{t.ticker}</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{t.patterns.map((pattern, index) => <li key={pattern} className="flex min-h-12 items-center gap-3 rounded-xl border border-white/[.07] bg-white/[.025] px-4 py-3 text-sm text-slate-200"><span aria-hidden="true" className="font-mono text-[10px] text-[#FF6821]">0{index + 1}</span>{pattern}</li>)}</ul>
      </div>
    </section>

    <Reveal><section className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-2 md:items-center md:py-16">
      <div><p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">{locale === 'hi' ? 'हमारा उद्देश्य' : 'Our mission'}</p><h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">{t.mission}</h2></div>
      <p className="max-w-xl text-base leading-8 text-slate-300">{t.missionBody}</p>
    </section></Reveal>

    <Reveal><section className="relative isolate overflow-hidden border-y border-white/[.06] bg-[#07038D]/60 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5">
        <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.22em] text-[#FF6821]">{locale === 'hi' ? 'पहले जागरूकता' : 'Awareness first'}</p><h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">{t.threats}</h2><p className="mt-4 leading-7 text-slate-300">{t.threatsBody}</p></div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {t.awarenessCards.map((item, index) => <article key={item} className="glass group relative overflow-hidden rounded-2xl border border-white/10 p-6 transition duration-200 hover:-translate-y-1 hover:border-[#FF6821]/25 hover:shadow-[0_16px_40px_rgba(255,104,33,.08)] sm:p-7"><div aria-hidden="true" className="absolute -right-8 -top-8 size-28 rounded-full border border-[#FF6821]/[.08] transition group-hover:scale-110"/><span className="relative flex size-10 items-center justify-center rounded-xl border border-[#FF6821]/20 bg-[#FF6821]/[.06] font-mono text-xs font-bold text-[#FF6821]">0{index + 1}</span><h3 className="relative mt-5 text-lg font-semibold text-white">{item}</h3><p className="relative mt-2 text-sm leading-6 text-slate-300">{t.awarenessDescriptions[index]}</p></article>)}
        </div>
        <Link href={`/${locale}/awareness`} className="mt-7 inline-flex text-sm font-semibold text-blue-200 hover:text-white">{t.learn} <span className="ml-2" aria-hidden="true">→</span></Link>
      </div>
    </section></Reveal>

    <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-[.8fr_1.2fr] md:items-center md:py-28">
      <div className="relative rounded-2xl border border-blue-200/10 bg-[linear-gradient(145deg,rgba(7,96,51,.32),rgba(7,3,141,.5))] p-8 sm:p-10">
        <div aria-hidden="true" className="absolute right-6 top-5 text-5xl text-blue-200/20">❝</div>
        <p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">{locale === 'hi' ? 'समुदाय सुरक्षा' : 'Community defense'}</p><h2 className="mt-4 text-3xl font-bold text-white">{t.community}</h2><p className="mt-4 leading-7 text-slate-300">{t.communityBody}</p>
        <Link href={`/${locale}/community`} className="mt-7 inline-flex rounded-lg border border-blue-200/20 px-4 py-2.5 text-sm font-semibold text-blue-100 hover:bg-blue-200/10">{t.story} →</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {['Pause and verify', 'Protect your accounts', 'Report suspicious activity', 'Share safe practices'].map((item, index) => <div key={item} className="glass flex min-h-28 items-center gap-4 rounded-xl p-5"><span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-blue-300/20 text-sm text-blue-200">0{index + 1}</span><span className="font-medium text-slate-100">{locale === 'hi' ? ['रुकें और जाँचें', 'अकाउंट सुरक्षित करें', 'संदिग्ध गतिविधि रिपोर्ट करें', 'सुरक्षित तरीके साझा करें'][index] : item}</span></div>)}
      </div>
    </section>

    <section className="border-y border-white/[.06] bg-white/[.02] py-16 sm:py-20">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[.22em] text-emerald-200">{locale === 'hi' ? 'आधिकारिक सहायता' : 'Official help'}</p><h2 className="mt-3 text-2xl font-bold text-white">{t.resources}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{t.resourceText}</p></div>
        <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" className="shrink-0 rounded-lg border border-emerald-200/20 px-4 py-3 text-sm font-semibold text-emerald-100 hover:bg-emerald-200/[.06]">1930 · cybercrime.gov.in ↗</a>
      </div>
      <p className="mx-auto mt-5 max-w-7xl px-5 text-xs text-slate-500">{t.report}</p>
    </section>

    <section className="mx-auto max-w-7xl px-5 py-16 text-center sm:py-20">
      <h2 className="text-3xl font-bold text-white">{locale === 'hi' ? 'सुरक्षित इंटरनेट के लिए आज ही जुड़ें।' : 'Help make the internet safer, one action at a time.'}</h2>
      <Link href={`/${locale}/register`} className="mt-6 inline-flex rounded-lg bg-blue-500 px-5 py-3 font-semibold text-[#07038D] hover:bg-blue-400">{t.join}</Link>
    </section>

    <footer className="border-t border-white/[.08] px-5 py-8 text-center text-xs leading-6 text-slate-500">
      <p>© 2026 CyberRakshak</p><p className="mt-1">{t.footer}</p>
      <nav className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2"><Link href={`/${locale}/privacy`} className="underline underline-offset-2">{locale === 'hi' ? 'गोपनीयता सूचना' : 'Privacy notice'}</Link><Link href={`/${locale}/terms`} className="underline underline-offset-2">{locale === 'hi' ? 'समुदाय की शर्तें' : 'Community terms'}</Link><Link href={`/${locale}/laws`} className="underline underline-offset-2">{locale === 'hi' ? 'डिजिटल कानून' : 'Digital laws'}</Link><Link href={`/${locale}/vulnerability-disclosure`} className="underline underline-offset-2">{t.footerVdp}</Link></nav>
    </footer>
  </main>
}
