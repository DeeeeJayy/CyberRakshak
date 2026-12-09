'use client'

import { useCallback, useEffect, useState } from 'react'
import { LoadingChakra } from '@/components/shared/loading-chakra'
import Image from 'next/image'

type Role = 'ADMIN' | 'MODERATOR'
type QueuePost = { id: string; displayName: string; where: string; category: string; story: string; actionTaken: string; status: string; trustScoreSnapshot: number; createdAt: string; imageUrl: string | null; imageAlt: string | null }
type CommunityCase = { id: string; type: 'REPORT' | 'APPEAL'; reason: string; details: string | null; createdAt: string; post: { id: string; displayName: string; story: string; status: string; userId: string } }
type ContactRequest = { id: string; name: string; email: string; phone: string | null; topic: string; message: string; createdAt: string }
type AdminUser = { id: string; username: string; email: string; role: string; status: string; emailVerified: string | null; createdAt: string }
type Audit = { id: string; actorId: string | null; targetId: string | null; action: string; resource: string; metadata: unknown; createdAt: string }
type Settings = { dataRegion: string; defaultLocale: string; supportedLocales: string[]; dailyActionLimit: number; maxPostsPerDay: number; emailDeliveryAvailable: boolean; rateLimitStore: string; openModerationCases: number; oldestOpenCaseAt: string | null; averageModerationHours30d: number | null; resolvedCases30d: number; emailDeliveryFailures30d: number; lastEmailFailureAt: string | null }

const copy = {
  en: { controls: 'CyberRakshak controls', administration: 'Administration', moderator: 'Moderation queue', access: 'Access is checked by the server for every request.', queue: 'Moderation queue', refresh: 'Refresh', loading: 'Loading queue…', empty: 'No stories currently need review.', approve: 'Approve', limit: 'Limit visibility', remove: 'Remove', actionTaken: 'Action taken:', cases: 'Reports and appeals', noCases: 'No open reports or appeals.', decision: 'Decision explanation (required)', dismissCase: 'Close without action', actionCase: 'Take action', users: 'User management', username: 'Username', email: 'Email', status: 'Status', account: 'Account', role: 'Role', changeRole: 'Change role', verified: 'verified', unverified: 'unverified', changeStatus: 'Change account status for', audit: 'Recent audit events', actor: 'actor', target: 'target', system: 'system', platform: 'Platform configuration and operations', region: 'Data region (configured by host)', defaultLocale: 'Default locale', supportedLocales: 'Supported locales', dailyActions: 'Daily action cap', dailyPosts: 'Daily post cap', emailDelivery: 'Email transport configured', emailAvailable: 'Available', unavailable: 'Unavailable', rateStore: 'Rate limit store', openCases: 'Open reports and appeals', oldestCase: 'Oldest open case', avgResponse: 'Average moderation time (last 30 days)', resolvedCases: 'Cases resolved (last 30 days)', hours: 'hours', noResolved: 'No cases resolved in this period', emailFailures: 'Email failures/unavailable (last 30 days)', lastEmailFailure: 'Most recent email issue', neverEmailFailure: 'No recorded issue', emailLogs: 'Delivery failures are also written to application logs; review container or host logs for [auth/email] entries.', readonly: 'Values are read-only and come from deployment environment variables.' },
  hi: { controls: 'CyberRakshak नियंत्रण', administration: 'प्रशासन', moderator: 'मॉडरेशन कतार', access: 'हर अनुरोध की अनुमति सर्वर पर जाँची जाती है।', queue: 'मॉडरेशन कतार', refresh: 'रीफ़्रेश करें', loading: 'कतार लोड हो रही है…', empty: 'अभी समीक्षा के लिए कोई कहानी नहीं है।', approve: 'स्वीकृत करें', limit: 'दृश्यता सीमित करें', remove: 'हटाएँ', actionTaken: 'उठाया गया कदम:', cases: 'रिपोर्ट और अपील', noCases: 'कोई खुली रिपोर्ट या अपील नहीं है।', decision: 'निर्णय का कारण (ज़रूरी)', dismissCase: 'बिना कार्रवाई बंद करें', actionCase: 'कार्रवाई करें', users: 'उपयोगकर्ता प्रबंधन', username: 'यूज़रनेम', email: 'ईमेल', status: 'स्थिति', account: 'अकाउंट', role: 'भूमिका', changeRole: 'भूमिका बदलें', verified: 'सत्यापित', unverified: 'सत्यापित नहीं', changeStatus: 'अकाउंट स्थिति बदलें', audit: 'हाल की ऑडिट घटनाएँ', actor: 'कर्ता', target: 'लक्ष्य', system: 'सिस्टम', platform: 'प्लेटफ़ॉर्म संचालन और कॉन्फ़िगरेशन', region: 'डेटा क्षेत्र (होस्ट द्वारा तय)', defaultLocale: 'डिफ़ॉल्ट भाषा', supportedLocales: 'समर्थित भाषाएँ', dailyActions: 'दैनिक कदम सीमा', dailyPosts: 'दैनिक कहानी सीमा', emailDelivery: 'ईमेल सेवा कॉन्फ़िगर', emailAvailable: 'उपलब्ध', unavailable: 'अनुपलब्ध', rateStore: 'रेट लिमिट स्टोर', openCases: 'खुली रिपोर्ट और अपील', oldestCase: 'सबसे पुराना खुला मामला', avgResponse: 'औसत मॉडरेशन समय (पिछले 30 दिन)', resolvedCases: 'हल हुए मामले (पिछले 30 दिन)', hours: 'घंटे', noResolved: 'इस अवधि में कोई मामला हल नहीं हुआ', emailFailures: 'ईमेल समस्या (पिछले 30 दिन)', lastEmailFailure: 'नवीनतम ईमेल समस्या', neverEmailFailure: 'कोई दर्ज समस्या नहीं', emailLogs: 'डिलीवरी विफलताएँ ऐप लॉग में भी दर्ज होती हैं; [auth/email] लॉग के लिए कंटेनर या होस्ट लॉग देखें।', readonly: 'ये मान केवल पढ़ने योग्य हैं और डिप्लॉयमेंट कॉन्फ़िगरेशन से आते हैं।' },
} as const

export function AdminConsole({ role, actorId, locale }: { role: Role; actorId: string; locale: 'en' | 'hi' }) {
  const t = copy[locale]
  const [posts, setPosts] = useState<QueuePost[]>([])
  const [cases, setCases] = useState<CommunityCase[]>([])
  const [contactRequests, setContactRequests] = useState<ContactRequest[]>([])
  const [caseNotes, setCaseNotes] = useState<Record<string, string>>({})
  const [postNotes, setPostNotes] = useState<Record<string, string>>({})
  const [users, setUsers] = useState<AdminUser[]>([])
  const [logs, setLogs] = useState<Audit[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const responses = await Promise.all([
        fetch('/api/admin/posts', { cache: 'no-store' }),
        fetch('/api/admin/cases', { cache: 'no-store' }),
        fetch('/api/admin/contact', { cache: 'no-store' }),
        ...(role === 'ADMIN' ? [fetch('/api/admin/users', { cache: 'no-store' }), fetch('/api/admin/audit-logs', { cache: 'no-store' }), fetch('/api/admin/settings', { cache: 'no-store' })] : []),
      ])
      const results = await Promise.all(responses.map(async (response) => {
        if (!response.ok) throw new Error('Could not load admin data.')
        return response.json()
      }))
      setPosts(results[0].posts)
      setCases(results[1].cases)
      setContactRequests(results[2].requests)
      if (role === 'ADMIN') {
        setUsers(results[3].users)
        setLogs(results[4].logs)
        setSettings(results[5].settings)
      }
      setMessage('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load admin data.')
    } finally {
      setLoading(false)
    }
  }, [role])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  async function moderate(postId: string, status: string) {
    setBusy(postId)
    try {
      const response = await fetch('/api/admin/posts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId, status, moderatorNote: postNotes[postId] ?? '' }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setPosts((current) => current.filter((post) => post.id !== postId))
      setMessage('Story moderation saved.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save moderation.')
    } finally {
      setBusy('')
    }
  }

  async function changeRole(userId: string, newRole: string) {
    setBusy(userId)
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: newRole }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setUsers((current) => current.map((user) => user.id === userId ? { ...user, role: result.user.role } : user))
      setMessage('User role updated and audit logged.')
      await load()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update user role.')
    } finally {
      setBusy('')
    }
  }

  async function changeStatus(userId: string, status: string) {
    setBusy(userId)
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setUsers((current) => current.map((user) => user.id === userId ? { ...user, status: result.user.status } : user))
      setMessage('Account status updated; existing sessions were revoked.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update account status.')
    } finally {
      setBusy('')
    }
  }

  async function decideCase(item: CommunityCase, status: 'DISMISSED' | 'ACTIONED') {
    setBusy(item.id)
    try {
      const response = await fetch('/api/admin/cases', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: item.id, status, decisionNote: caseNotes[item.id] ?? '' }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setCases((current) => current.filter((entry) => entry.id !== item.id))
      setMessage('Case closed. The explanation is available with the moderation record.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this decision.')
    } finally {
      setBusy('')
    }
  }

  async function updateContactRequest(item: ContactRequest, status: 'CONTACTED' | 'RESOLVED') {
    setBusy(item.id)
    try {
      const response = await fetch('/api/admin/contact', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestId: item.id, status }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setContactRequests((current) => current.filter((request) => request.id !== item.id))
      setMessage(status === 'CONTACTED' ? 'Marked as contacted. Use the email address to follow up with the person.' : 'Contact request resolved.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update this request.')
    } finally {
      setBusy('')
    }
  }

  return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
    <header><p className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">{t.controls}</p><h1 className="mt-3 text-3xl font-bold text-white">{role === 'ADMIN' ? t.administration : t.moderator}</h1><p className="mt-2 text-sm text-slate-400">{t.access}</p></header>
    {message && <p role="status" className="mt-6 rounded-xl border border-blue-300/20 bg-blue-300/[.06] p-4 text-sm text-blue-100">{message}</p>}

    <section className="mt-9" aria-labelledby="queue-title">
      <div className="flex items-center justify-between gap-4"><h2 id="queue-title" className="text-xl font-semibold text-white">{t.queue} <span className="ml-2 text-sm font-normal text-slate-400">{posts.length}</span></h2><button onClick={() => void load()} className="text-sm text-blue-200 hover:text-white">{t.refresh}</button></div>
      {loading && <p className="mt-5 flex items-center gap-2 text-sm text-slate-400"><LoadingChakra size={20} label={t.loading} />{t.loading}</p>}
      {!loading && posts.length === 0 && <p className="glass mt-5 rounded-xl p-6 text-sm text-slate-400">{t.empty}</p>}
      <div className="mt-4 space-y-4">
        {posts.map((post) => <article key={post.id} className="glass rounded-2xl border border-white/10 p-5 sm:p-6">
          <div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-semibold text-white">{post.displayName} · {post.where}</h3><p className="mt-1 text-xs text-slate-500">{post.category} · trust snapshot {post.trustScoreSnapshot} · {new Date(post.createdAt).toLocaleString()}</p></div><span className="rounded-full border border-amber-200/20 px-3 py-1 text-xs text-amber-100">{post.status}</span></div>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-200">{post.story}</p>{post.imageUrl && <Image src={post.imageUrl} alt={post.imageAlt || 'Image submitted with this post'} width={1200} height={800} unoptimized className="mt-4 max-h-96 w-full rounded-lg border border-white/10 object-contain" />}{post.actionTaken && <p className="mt-3 text-sm text-slate-400"><strong className="text-slate-200">{t.actionTaken} </strong>{post.actionTaken}</p>}
          <label className="mt-4 block text-xs text-slate-400">{t.decision}<textarea minLength={8} maxLength={500} value={postNotes[post.id] ?? ''} onChange={(event) => setPostNotes((current) => ({ ...current, [post.id]: event.target.value }))} className="mt-2 w-full rounded-lg border border-white/15 bg-[#07038D]/70 px-3 py-2 text-sm text-white" /></label>
          <div className="mt-5 flex flex-wrap gap-2">
            <ModerationButton disabled={!!busy || (postNotes[post.id] ?? '').trim().length < 8} onClick={() => void moderate(post.id, 'VISIBLE')} label={t.approve} tone="green" />
            <ModerationButton disabled={!!busy || (postNotes[post.id] ?? '').trim().length < 8} onClick={() => void moderate(post.id, 'LIMITED')} label={t.limit} />
            <ModerationButton disabled={!!busy || (postNotes[post.id] ?? '').trim().length < 8} onClick={() => void moderate(post.id, 'REMOVED')} label={t.remove} tone="red" />
          </div>
        </article>)}
      </div>
    </section>

    <section className="mt-10" aria-labelledby="cases-title">
      <h2 id="cases-title" className="text-xl font-semibold text-white">{t.cases} <span className="ml-2 text-sm font-normal text-slate-400">{cases.length}</span></h2>
      {!loading && cases.length === 0 && <p className="glass mt-4 rounded-xl p-5 text-sm text-slate-400">{t.noCases}</p>}
      <div className="mt-4 space-y-4">{cases.map((item) => <article key={item.id} className="glass rounded-xl border border-white/10 p-5">
        <div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold text-white">{item.type} · {item.reason}</h3><time className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN')}</time></div>
        <p className="mt-2 text-sm text-slate-300">Story by {item.post.displayName} · current status: {item.post.status}</p>
        {item.details && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">{item.details}</p>}
        <blockquote className="mt-3 rounded-lg bg-white/[.04] p-3 text-sm text-slate-300">{item.post.story}</blockquote>
        <label className="mt-4 block text-xs text-slate-400">{t.decision}<textarea minLength={8} maxLength={500} value={caseNotes[item.id] ?? ''} onChange={(event) => setCaseNotes((current) => ({ ...current, [item.id]: event.target.value }))} className="mt-2 w-full rounded-lg border border-white/15 bg-[#07038D]/70 px-3 py-2 text-sm text-white" /></label>
        <div className="mt-3 flex gap-2"><ModerationButton disabled={!!busy || (caseNotes[item.id] ?? '').trim().length < 8} onClick={() => void decideCase(item, 'DISMISSED')} label={t.dismissCase} /><ModerationButton disabled={!!busy || (caseNotes[item.id] ?? '').trim().length < 8} onClick={() => void decideCase(item, 'ACTIONED')} label={t.actionCase} tone="green" /></div>
      </article>)}</div>
    </section>

    <section className="mt-10" aria-labelledby="contact-requests-title">
      <h2 id="contact-requests-title" className="text-xl font-semibold text-white">{locale === 'hi' ? 'संपर्क अनुरोध' : 'Contact requests'} <span className="ml-2 text-sm font-normal text-slate-400">{contactRequests.length}</span></h2>
      {!loading && contactRequests.length === 0 && <p className="glass mt-4 rounded-xl p-5 text-sm text-slate-400">{locale === 'hi' ? 'कोई खुला संपर्क अनुरोध नहीं है।' : 'No open contact requests.'}</p>}
      <div className="mt-4 space-y-4">{contactRequests.map((item) => <article key={item.id} className="glass rounded-xl border border-white/10 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-white">{item.topic}</h3><p className="mt-1 text-sm text-slate-300">{item.name} · <a className="text-blue-200 underline" href={`mailto:${item.email}`}>{item.email}</a>{item.phone ? ` · ${item.phone}` : ''}</p></div><time className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN')}</time></div>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-200">{item.message}</p>
        <div className="mt-4 flex flex-wrap gap-2"><ModerationButton disabled={!!busy} onClick={() => void updateContactRequest(item, 'CONTACTED')} label={locale === 'hi' ? 'संपर्क किया' : 'Mark contacted'} tone="green" /><ModerationButton disabled={!!busy} onClick={() => void updateContactRequest(item, 'RESOLVED')} label={locale === 'hi' ? 'हल किया' : 'Resolve request'} /></div>
      </article>)}</div>
    </section>

    {role === 'ADMIN' && <>
      <section className="mt-12" aria-labelledby="users-title">
        <h2 id="users-title" className="text-xl font-semibold text-white">{t.users}</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-white/10"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-white/[.04] text-xs uppercase tracking-wide text-slate-400"><tr><th className="p-3">{t.username}</th><th className="p-3">{t.email}</th><th className="p-3">{t.status}</th><th className="p-3">{t.account}</th><th className="p-3">{t.role}</th><th className="p-3">{t.changeRole}</th></tr></thead><tbody className="divide-y divide-white/[.07]">{users.map((user) => <tr key={user.id}><td className="p-3 text-slate-100">{user.username}</td><td className="p-3 text-slate-300">{user.email}</td><td className="p-3 text-slate-400">{user.status}{user.emailVerified ? ` · ${t.verified}` : ` · ${t.unverified}`}</td><td className="p-3"><select aria-label={`${t.changeStatus} ${user.username}`} disabled={!!busy || user.id === actorId} value={user.status} onChange={(event) => void changeStatus(user.id, event.target.value)} className="rounded border border-white/15 bg-[#07038D] px-2 py-1 text-slate-100"><option value="ACTIVE">ACTIVE</option><option value="SUSPENDED">SUSPENDED</option><option value="BANNED">BANNED</option></select></td><td className="p-3 text-slate-200">{user.role}</td><td className="p-3"><select aria-label={`${t.changeRole} ${user.username}`} disabled={!!busy || user.id === actorId || user.role === 'ADMIN'} value={user.role} onChange={(event) => void changeRole(user.id, event.target.value)} className="rounded border border-white/15 bg-[#07038D] px-2 py-1 text-slate-100"><option value="USER">USER</option><option value="CONTRIBUTOR">CONTRIBUTOR</option><option value="MODERATOR">MODERATOR</option><option value="ADMIN" disabled>ADMIN</option></select></td></tr>)}</tbody></table></div>
      </section>

      <section className="mt-12" aria-labelledby="audit-title">
        <h2 id="audit-title" className="text-xl font-semibold text-white">{t.audit}</h2>
        <div className="mt-4 space-y-2">{logs.map((log) => <article key={log.id} className="flex flex-wrap justify-between gap-2 rounded-lg border border-white/[.07] bg-white/[.02] p-3 text-xs"><span className="text-slate-200">{log.action} · {log.resource}</span><span className="text-slate-500">{new Date(log.createdAt).toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN')}</span><span className="w-full break-all font-mono text-slate-500">{t.actor} {log.actorId ?? t.system} · {t.target} {log.targetId ?? '—'}</span></article>)}</div>
      </section>

      <section className="mt-12" aria-labelledby="settings-title">
        <h2 id="settings-title" className="text-xl font-semibold text-white">{t.platform}</h2>
        {settings && <><dl className="glass mt-4 grid gap-4 rounded-xl p-5 sm:grid-cols-2 lg:grid-cols-3">{[
          [t.region, settings.dataRegion], [t.defaultLocale, settings.defaultLocale], [t.supportedLocales, settings.supportedLocales.join(', ')], [t.dailyActions, String(settings.dailyActionLimit)], [t.dailyPosts, String(settings.maxPostsPerDay)], [t.emailDelivery, settings.emailDeliveryAvailable ? t.emailAvailable : t.unavailable], [t.rateStore, settings.rateLimitStore], [t.openCases, String(settings.openModerationCases)], [t.oldestCase, settings.oldestOpenCaseAt ? new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(settings.oldestOpenCaseAt)) : '—'], [t.avgResponse, settings.averageModerationHours30d === null ? t.noResolved : `${settings.averageModerationHours30d} ${t.hours}`], [t.resolvedCases, String(settings.resolvedCases30d)], [t.emailFailures, String(settings.emailDeliveryFailures30d)], [t.lastEmailFailure, settings.lastEmailFailureAt ? new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(settings.lastEmailFailureAt)) : t.neverEmailFailure],
        ].map(([label, value]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 text-sm text-slate-100">{value}</dd></div>)}</dl><p className="mt-3 text-xs leading-5 text-slate-400">{t.emailLogs}</p></>}
        <p className="mt-3 text-xs text-slate-500">{t.readonly}</p>
      </section>
    </>}
  </main>
}

function ModerationButton({ disabled, onClick, label, tone = 'blue' }: { disabled: boolean; onClick: () => void; label: string; tone?: 'blue' | 'green' | 'red' }) {
  const colors = { blue: 'border-blue-300/20 text-blue-100 hover:bg-blue-300/10', green: 'border-emerald-300/20 text-emerald-100 hover:bg-emerald-300/10', red: 'border-red-300/20 text-red-100 hover:bg-red-300/10' }
  return <button disabled={disabled} onClick={onClick} className={`rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${colors[tone]}`}>{label}</button>
}
