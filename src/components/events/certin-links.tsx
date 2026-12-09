'use client'

import { useState } from 'react'

type Locale = 'en' | 'hi'
export function CertInLinks({ locale }: { locale: Locale }) {
  const [kind, setKind] = useState<'all' | 'activities' | 'advisories'>('all')
  const labels = locale === 'hi'
    ? { filter: 'अपडेट का प्रकार', all: 'सभी अपडेट', activities: 'गतिविधियाँ', advisories: 'सलाह', activity: 'वर्तमान गतिविधियाँ', advisory: 'सलाह सूची' }
    : { filter: 'Update type', all: 'All updates', activities: 'Activities', advisories: 'Advisories', activity: 'Current activities', advisory: 'Advisory list' }
  const sources = [
    { kind: 'activities', label: labels.activity, href: 'https://www.cert-in.org.in/s2cMainServlet?pageid=PUBWEL03' },
    { kind: 'advisories', label: labels.advisory, href: 'https://www.cert-in.org.in/s2cMainServlet?pageid=PUBADVLIST02' },
  ] as const
  return <div className="mt-5">
    <label className="block text-xs font-medium text-slate-300">{labels.filter}<select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} className="mt-1.5 w-full rounded-lg border border-white/20 bg-[#17191f] px-3 py-2.5 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]"><option value="all">{labels.all}</option><option value="activities">{labels.activities}</option><option value="advisories">{labels.advisories}</option></select></label>
    <div className="mt-3 grid gap-3">{sources.filter((source) => kind === 'all' || source.kind === kind).map((source) => <a key={source.kind} href={source.href} target="_blank" rel="noreferrer" className="rounded-lg border border-white/15 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:border-emerald-200/40 hover:bg-white/[.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]">{source.label} ↗</a>)}</div>
  </div>
}
