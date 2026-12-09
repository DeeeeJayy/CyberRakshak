'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { LoadingChakra } from '@/components/shared/loading-chakra'
import { formatIndiaDate } from '@/lib/utils/format'
import { categoryNames } from '@/lib/content/categories'
import Image from 'next/image'
import { ProfileStoryComposer } from '@/components/dashboard/profile-story-composer'

type Locale = 'en' | 'hi'
type Profile = { preferredLanguage: 'en' | 'hi' | null; state: string | null; ageBand: string | null; userType: string | null; bio: string | null }
type ProfileAction = { id: string; type: string; createdAt: string }
type ProfilePost = { id: string; category: string; story: string; actionTaken: string; imageId: string | null; imageAlt: string | null; status: string; moderatorNote: string | null; createdAt: string }
type ProfileShare = { id: string; createdAt: string; post: { id: string; category: string; displayName: string; where: string; story: string; actionTaken: string; createdAt: string } }
type ProfileBookmark = ProfileShare
type ProfileData = { user: { username: string; email: string; emailVerified: string | null; createdAt: string }; profile: Profile | null; actions: ProfileAction[]; posts: ProfilePost[]; shares: ProfileShare[]; bookmarks: ProfileBookmark[]; topicFollows: { category: string; createdAt: string }[]; summary: { posts: number; actions: number; bookmarks: number } }

const states = ['ANDHRA_PRADESH','ARUNACHAL_PRADESH','ASSAM','BIHAR','CHHATTISGARH','GOA','GUJARAT','HARYANA','HIMACHAL_PRADESH','JHARKHAND','KARNATAKA','KERALA','MADHYA_PRADESH','MAHARASHTRA','MANIPUR','MEGHALAYA','MIZORAM','NAGALAND','ODISHA','PUNJAB','RAJASTHAN','SIKKIM','TAMIL_NADU','TELANGANA','TRIPURA','UTTAR_PRADESH','UTTARAKHAND','WEST_BENGAL','ANDAMAN_NICOBAR','CHANDIGARH','DADRA_NAGAR_HAVELI_DAMAN_DIU','DELHI','JAMMU_KASHMIR','LADAKH','LAKSHADWEEP','PUDUCHERRY']
const ageBands = ['UNDER_18','AGE_18_24','AGE_25_34','AGE_35_44','AGE_45_54','AGE_55_64','AGE_65_PLUS']
const userTypes = ['STUDENT','PARENT','SENIOR','PROFESSIONAL','BUSINESS_OWNER','OTHER']
const strings = {
  en: { title: 'Your profile', subtitle: 'Optional details help tailor your experience. We do not ask for precise location or identity numbers.', language: 'Preferred language', state: 'State or Union Territory', age: 'Age range', userType: 'About you', bio: 'Short bio', save: 'Save profile', saving: 'Saving…', success: 'Profile saved.', error: 'Unable to load or save your profile.', retry: 'Retry', username: 'Username', email: 'Email', verified: 'Verified', unverified: 'Not verified', emailPending: 'Verify your email to unlock community actions. You can finish your profile now.', resendVerification: 'Resend verification link', activity: 'Your security activity', privateActivity: 'Only you can see this activity. Remove any entry at any time.', removeActivity: 'Remove', confirmRemove: 'Confirm remove', keepActivity: 'Keep', removedActivity: 'Activity removed.', activityError: 'Could not remove this activity.', noActivity: 'Your safety actions will appear here when you record them.', stories: 'Your stories', noStories: 'You have not shared a story yet.', reshares: 'Stories you reshared', noReshares: 'Stories you reshare will appear here.', reshared: 'Reshared', appeal: 'Appeal this decision', appealReason: 'Why should this story be reviewed again?', appealSent: 'Appeal submitted for moderator review.', limited: 'Visibility limited', removed: 'Removed', actions: { ENABLED_2FA: 'Enabled two-factor authentication', REPORTED_SCAM: 'Reported a scam', REPORTED_SANCHAR_SAATHI: 'Reported a communication to Chakshu', REPORTED_1930: 'Reported financial cyber fraud to 1930', FROZE_PAYMENT_METHOD: 'Secured a payment method', UPDATED_PASSWORD: 'Updated a password', BLOCKED_SUSPICIOUS_SENDER: 'Blocked a suspicious sender', WARNED_FAMILY: 'Warned family or friends', SET_UPI_LIMIT: 'Set a UPI payment limit', CHECKED_LINK: 'Checked a link before opening', ASKED_DATA_PURPOSE: 'Asked why personal details were needed', DECLINED_OPTIONAL_DATA: 'Declined an optional data request', REQUESTED_PRINTED_RECEIPT: 'Asked for a printed receipt instead' } },
  hi: { title: 'आपकी प्रोफ़ाइल', subtitle: 'वैकल्पिक जानकारी अनुभव को उपयोगी बनाती है। हम सटीक स्थान या पहचान संख्या नहीं माँगते।', language: 'पसंदीदा भाषा', state: 'राज्य या केंद्र शासित प्रदेश', age: 'आयु वर्ग', userType: 'आपके बारे में', bio: 'संक्षिप्त परिचय', save: 'प्रोफ़ाइल सहेजें', saving: 'सहेज रहे हैं…', success: 'प्रोफ़ाइल सहेजी गई।', error: 'प्रोफ़ाइल लोड या सेव नहीं हो सकी।', retry: 'फिर प्रयास करें', username: 'यूज़रनेम', email: 'ईमेल', verified: 'सत्यापित', unverified: 'सत्यापित नहीं', emailPending: 'समुदाय की गतिविधियाँ शुरू करने के लिए ईमेल सत्यापित करें। आप अभी अपनी प्रोफ़ाइल पूरी कर सकते हैं।', resendVerification: 'सत्यापन लिंक फिर भेजें', activity: 'आपकी सुरक्षा गतिविधि', privateActivity: 'यह गतिविधि केवल आपको दिखती है। कोई भी प्रविष्टि कभी भी हटाएँ।', removeActivity: 'हटाएँ', confirmRemove: 'हटाने की पुष्टि', keepActivity: 'रखें', removedActivity: 'गतिविधि हटा दी गई।', activityError: 'गतिविधि नहीं हट सकी।', noActivity: 'सुरक्षा कदम दर्ज करने पर वे यहाँ दिखाई देंगे।', stories: 'आपकी कहानियाँ', noStories: 'आपने अभी कोई कहानी साझा नहीं की।', reshares: 'आपने फिर से साझा कीं', noReshares: 'आपके द्वारा रीशेयर की गई कहानियाँ यहाँ दिखेंगी।', reshared: 'फिर से साझा किया', appeal: 'इस निर्णय के विरुद्ध अपील करें', appealReason: 'इस कहानी की दोबारा समीक्षा क्यों होनी चाहिए?', appealSent: 'अपील मॉडरेटर समीक्षा के लिए भेजी गई।', limited: 'दृश्यता सीमित', removed: 'हटाई गई', actions: { ENABLED_2FA: 'दो-स्तरीय प्रमाणीकरण चालू किया', REPORTED_SCAM: 'धोखाधड़ी की रिपोर्ट की', REPORTED_SANCHAR_SAATHI: 'संचार साथी चक्षु पर संदेश रिपोर्ट किया', REPORTED_1930: 'वित्तीय साइबर धोखाधड़ी की 1930 पर रिपोर्ट की', FROZE_PAYMENT_METHOD: 'भुगतान माध्यम सुरक्षित किया', UPDATED_PASSWORD: 'पासवर्ड बदला', BLOCKED_SUSPICIOUS_SENDER: 'संदिग्ध भेजने वाले को ब्लॉक किया', WARNED_FAMILY: 'परिवार या मित्रों को सावधान किया', SET_UPI_LIMIT: 'UPI भुगतान सीमा तय की', CHECKED_LINK: 'लिंक खोलने से पहले जाँचा', ASKED_DATA_PURPOSE: 'पूछा कि व्यक्तिगत जानकारी क्यों चाहिए', DECLINED_OPTIONAL_DATA: 'वैकल्पिक डेटा देने से मना किया', REQUESTED_PRINTED_RECEIPT: 'प्रिंटेड बिल का विकल्प पूछा' } },
} as const

export function ProfileForm({ locale }: { locale: Locale }) {
  const t = strings[locale]
  const [data, setData] = useState<ProfileData | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [appealedPosts, setAppealedPosts] = useState<Set<string>>(() => new Set())
  const [retryCount, setRetryCount] = useState(0)
  const [confirmingActivity, setConfirmingActivity] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void fetch('/api/user/profile', { cache: 'no-store', signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error()
          setData(await response.json() as ProfileData)
        })
        .catch(() => { if (!controller.signal.aborted) setMessage(t.error) })
    }, 0)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [t.error, retryCount])

  async function save(formData: FormData) {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/user/profile', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preferredLanguage: formData.get('preferredLanguage') || undefined,
          state: formData.get('state') || undefined,
          ageBand: formData.get('ageBand') || undefined,
          userType: formData.get('userType') || undefined,
          bio: formData.get('bio') ?? '',
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setData((current) => current ? { ...current, profile: result.profile } : current)
      setMessage(t.success)
    } catch {
      setMessage(t.error)
    } finally {
      setBusy(false)
    }
  }

  async function appeal(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/community/cases', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId, type: 'APPEAL', reason: form.get('reason'), details: form.get('details') }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setMessage(t.appealSent)
      setAppealedPosts((current) => new Set(current).add(postId))
      formElement.reset()
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : t.error)
    } finally { setBusy(false) }
  }

  async function removeActivity(activityId: string) {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/user/activity', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ activityId }) })
      if (!response.ok) throw new Error()
      setData((current) => current ? { ...current, actions: current.actions.filter((action) => action.id !== activityId) } : current)
      setMessage(t.removedActivity)
      setConfirmingActivity(null)
    } catch {
      setMessage(t.activityError)
    } finally { setBusy(false) }
  }

  async function removeBookmark(postId: string) {
    setBusy(true)
    try {
      const response = await fetch('/api/community/bookmarks', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId }) })
      if (!response.ok) throw new Error()
      setData((current) => current ? { ...current, bookmarks: current.bookmarks.filter((bookmark) => bookmark.post.id !== postId) } : current)
    } catch {
      setMessage(t.error)
    } finally { setBusy(false) }
  }

  if (!data) return <main className="mx-auto flex max-w-3xl flex-col items-start gap-3 px-5 py-12" aria-live="polite">
    {!message && <LoadingChakra label={locale === 'hi' ? 'प्रोफ़ाइल लोड हो रही है' : 'Loading profile'} />}
    <p className={`text-sm ${message ? 'text-red-200' : 'text-slate-400'}`}>{message || (locale === 'hi' ? 'लोड हो रहा है…' : 'Loading profile…')}</p>
    {message && <button type="button" onClick={() => { setMessage(''); setRetryCount((count) => count + 1) }} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-white hover:bg-white/[.06]">{t.retry}</button>}
  </main>
  const profile = data.profile
  return <main className="mx-auto max-w-3xl px-4 py-7 sm:px-8 sm:py-10">
    <header className="glass overflow-hidden rounded-2xl border border-white/10">
      <div aria-hidden="true" className="h-24 bg-[radial-gradient(ellipse_at_15%_10%,rgba(255,255,255,.18),transparent_36%),radial-gradient(ellipse_at_90%_0%,rgba(255,104,33,.25),transparent_45%),linear-gradient(110deg,rgba(7,96,51,.45),rgba(7,3,141,.3)_48%,rgba(255,104,33,.2))] sm:h-32" />
      <div className="relative px-5 pb-5 sm:px-7 sm:pb-7">
        <div className="-mt-8 flex flex-wrap items-end justify-between gap-4 sm:-mt-10">
          <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-2xl border-4 border-[#07038D] bg-gradient-to-br from-blue-300/45 to-[#FF6821]/40 text-2xl font-bold text-white shadow-lg sm:size-20">{data.user.username.slice(0, 1).toUpperCase()}</span>
          <div className="flex flex-wrap gap-2 pb-1">
            <Link href={`/${locale}/members/${encodeURIComponent(data.user.username)}`} className="inline-flex min-h-10 items-center rounded-full border border-white/15 px-4 text-xs font-semibold text-slate-100 transition hover:border-blue-200/40 hover:bg-white/[.05]">{locale === 'hi' ? 'सार्वजनिक प्रोफ़ाइल' : 'View public profile'} <span aria-hidden="true" className="ml-2">↗</span></Link>
            <a href="#profile-edit" className="inline-flex min-h-10 items-center rounded-full bg-[#FF6821] px-4 text-xs font-bold text-[#07038D] transition hover:bg-[#ff8145]">{locale === 'hi' ? 'प्रोफ़ाइल संपादित करें' : 'Edit profile'} <span aria-hidden="true" className="ml-2">↓</span></a>
          </div>
        </div>
        <div className="mt-4"><p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-300">{locale === 'hi' ? 'आपका अकाउंट' : 'Your account'}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">{data.user.username}</h1><p className="mt-1 text-sm text-slate-400">{t.title}</p></div>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">{profile?.bio || t.subtitle}</p>
      </div>
    </header>
    {!data.user.emailVerified && <aside className="glass mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#FF6821]/30 p-4" role="status"><p className="max-w-xl text-sm leading-6 text-slate-200">{t.emailPending}</p><Link href={`/${locale}/verify-email`} className="rounded-lg border border-[#FF6821]/40 px-4 py-2 text-sm font-semibold text-[#FF6821] transition hover:bg-[#FF6821]/10">{t.resendVerification}</Link></aside>}
    <dl className="glass mt-7 grid gap-4 rounded-xl p-5 sm:grid-cols-2"><Info label={t.username} value={data.user.username} /><Info label={t.email} value={`${data.user.email} · ${data.user.emailVerified ? t.verified : t.unverified}`} /></dl>
    <section className="glass mt-6 rounded-2xl border border-white/10 p-5 sm:p-7" aria-labelledby="profile-activity-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="profile-activity-title" className="text-xl font-semibold text-white">{t.activity}</h2><p className="text-xs text-slate-500">{t.privateActivity}</p></div>
      {data.actions.length ? <ol className="mt-5 divide-y divide-white/[.07]">{data.actions.map((action) => <li key={action.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-300" aria-hidden="true" /><div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><span className="text-sm text-slate-200">{t.actions[action.type as keyof typeof t.actions] ?? (locale === 'hi' ? 'सुरक्षा गतिविधि दर्ज की' : 'Recorded a security action')}</span><time className="text-xs text-slate-400" dateTime={action.createdAt}>{formatIndiaDate(new Date(action.createdAt), locale)}</time></div>{confirmingActivity === action.id ? <div className="flex items-center gap-2"><button type="button" disabled={busy} onClick={() => void removeActivity(action.id)} className="rounded-md border border-red-300/30 px-2.5 py-1.5 text-xs font-semibold text-red-200 disabled:opacity-50">{t.confirmRemove}</button><button type="button" onClick={() => setConfirmingActivity(null)} className="rounded-md border border-white/20 px-2.5 py-1.5 text-xs text-slate-200">{t.keepActivity}</button></div> : <button type="button" onClick={() => setConfirmingActivity(action.id)} className="rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]">{t.removeActivity}</button>}</li>)}</ol> : <p className="mt-4 text-sm text-slate-400">{t.noActivity}</p>}
      {message && <p role="status" className="mt-3 text-sm text-slate-200">{message}</p>}
    </section>
    <section className="glass mt-6 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 py-4" aria-label={locale === 'hi' ? 'प्रोफ़ाइल की झलक' : 'Profile overview'}>
      <ProfileStat label={locale === 'hi' ? 'कहानियाँ' : 'Stories'} value={data.summary.posts} />
      <ProfileStat label={locale === 'hi' ? 'सुरक्षा कदम' : 'Safety actions'} value={data.summary.actions} />
      <ProfileStat label={locale === 'hi' ? 'सेव की गईं' : 'Saved'} value={data.summary.bookmarks} />
    </section>
    <ProfileStoryComposer locale={locale} username={data.user.username} disabled={!data.user.emailVerified} onPosted={(post) => setData((current) => current ? { ...current, posts: [post, ...current.posts].slice(0, 20), summary: { ...current.summary, posts: current.summary.posts + 1 } } : current)} />
    <section className="glass mt-6 rounded-2xl border border-white/10 p-5 sm:p-7" aria-labelledby="profile-stories-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="profile-stories-title" className="text-xl font-semibold text-white">{t.stories}</h2><Link href={`/${locale}/community`} className="text-sm font-semibold text-[#FF9B68] hover:text-white">{locale === 'hi' ? 'समुदाय फ़ीड देखें →' : 'Open community feed →'}</Link></div>
      {!data.posts.length && <p className="mt-4 text-sm text-slate-400">{t.noStories}</p>}
      <div className="mt-4 space-y-4">{data.posts.map((post) => <article key={post.id} className="rounded-xl border border-white/10 p-4">
        <div className="flex flex-wrap justify-between gap-2"><span className="text-sm font-medium text-slate-200">{categoryNames[post.category]?.[locale === 'en' ? 0 : 1] ?? post.category.replaceAll('_', ' ')}</span><time className="text-xs text-slate-500">{formatIndiaDate(post.createdAt, locale)}</time></div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{post.story}</p>
        {post.actionTaken && <p className="mt-2 text-sm text-slate-400">{post.actionTaken}</p>}
        {post.imageId && <Image src={`/api/community/media/${post.imageId}`} alt={post.imageAlt || (locale === 'hi' ? 'आपकी साझा की गई तस्वीर' : 'Photo you shared')} width={1200} height={800} unoptimized className="mt-4 max-h-[480px] w-full rounded-xl border border-white/10 bg-black/20 object-contain" loading="lazy" />}
        {post.status === 'VISIBLE' && <p className="mt-3 inline-flex rounded-full border border-emerald-300/20 bg-emerald-300/[.06] px-2.5 py-1 text-xs font-medium text-emerald-200">{locale === 'hi' ? 'समुदाय में दिखाई दे रही है' : 'Live in community'}</p>}
        {post.status !== 'VISIBLE' && <p className="mt-3 text-xs text-amber-200">{post.status === 'REMOVED' ? t.removed : t.limited}{post.moderatorNote ? ` — ${post.moderatorNote}` : ''}</p>}
        {['LIMITED', 'REMOVED'].includes(post.status) && !appealedPosts.has(post.id) && <form className="mt-3 space-y-2" onSubmit={(event) => void appeal(event, post.id)}>
          <select name="reason" className="w-full rounded-lg border border-white/15 bg-[#07038D] px-3 py-2 text-sm text-white"><option value="DISAGREE_DECISION">{locale === 'hi' ? 'निर्णय से असहमत' : 'I disagree with the decision'}</option><option value="MISSING_CONTEXT">{locale === 'hi' ? 'संदर्भ छूट गया' : 'Important context was missing'}</option><option value="OTHER">{locale === 'hi' ? 'अन्य' : 'Other'}</option></select>
          <textarea name="details" required minLength={8} maxLength={1000} rows={2} placeholder={t.appealReason} aria-label={t.appealReason} className="w-full rounded-lg border border-white/15 bg-[#07038D]/70 px-3 py-2 text-sm text-white" />
          <button disabled={busy} className="rounded-lg border border-blue-300/25 px-3 py-2 text-xs font-semibold text-blue-100 disabled:opacity-50">{t.appeal}</button>
        </form>}
      </article>)}</div>
    </section>
    <section className="glass mt-6 rounded-2xl border border-white/10 p-5 sm:p-7" aria-labelledby="profile-reshares-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="profile-reshares-title" className="text-xl font-semibold text-white">{t.reshares}</h2><span className="text-xs text-slate-500">{data.shares.length}</span></div>
      {!data.shares.length && <p className="mt-4 text-sm text-slate-400">{t.noReshares}</p>}
      <div className="mt-4 space-y-3">{data.shares.map((share) => <article key={share.id} className="rounded-xl border border-white/10 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-[#FF6821]">↗ {t.reshared} · {share.post.displayName}</p><time className="text-xs text-slate-500" dateTime={share.createdAt}>{formatIndiaDate(share.createdAt, locale)}</time></div><p className="mt-3 text-sm leading-6 text-slate-200">{share.post.story}</p><p className="mt-3 text-xs text-slate-500">{share.post.category.replaceAll('_', ' ')} · {share.post.where}</p></article>)}</div>
    </section>
    <section className="glass mt-6 rounded-2xl border border-white/10 p-5 sm:p-7" aria-labelledby="profile-saved-title">
      <h2 id="profile-saved-title" className="text-xl font-semibold text-white">{locale === 'hi' ? 'सेव की गई कहानियाँ' : 'Saved stories'}</h2>
      {!data.bookmarks.length && <p className="mt-4 text-sm text-slate-400">{locale === 'hi' ? 'आपकी सेव की गई कहानियाँ यहाँ दिखाई देंगी।' : 'Stories you save from the community will appear here.'}</p>}
      <div className="mt-4 space-y-3">{data.bookmarks.map((bookmark) => <article key={bookmark.id} className="rounded-xl border border-white/10 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-emerald-200">{bookmark.post.category.replaceAll('_', ' ')} · {bookmark.post.where}</p><button type="button" disabled={busy} onClick={() => void removeBookmark(bookmark.post.id)} className="rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white disabled:opacity-50">{locale === 'hi' ? 'सेव हटाएँ' : 'Remove saved'}</button></div><p className="mt-3 text-sm leading-6 text-slate-200">{bookmark.post.story}</p><time className="mt-2 block text-xs text-slate-500" dateTime={bookmark.createdAt}>{formatIndiaDate(bookmark.createdAt, locale)}</time></article>)}</div>
    </section>
    <section className="glass mt-6 rounded-2xl border border-white/10 p-5 sm:p-7" aria-labelledby="profile-topics-title">
      <h2 id="profile-topics-title" className="text-xl font-semibold text-white">{locale === 'hi' ? 'फ़ॉलो किए गए विषय' : 'Followed topics'}</h2>
      {!data.topicFollows.length ? <p className="mt-4 text-sm text-slate-400">{locale === 'hi' ? 'समुदाय फ़ीड में किसी कहानी का विषय फ़ॉलो करें।' : 'Follow a topic from a community story to see it here.'}</p> : <ul className="mt-4 flex flex-wrap gap-2">{data.topicFollows.map((topic) => <li key={topic.category} className="rounded-full border border-blue-300/20 bg-blue-300/[.06] px-3 py-1.5 text-xs text-blue-100">{topic.category.replaceAll('_', ' ')}</li>)}</ul>}
    </section>
    <form id="profile-edit" action={save} className="glass mt-6 scroll-mt-24 space-y-5 rounded-2xl border border-white/10 p-5 sm:p-7">
      <div><h2 className="text-lg font-semibold text-white">{locale === 'hi' ? 'प्रोफ़ाइल विवरण' : 'Profile details'}</h2><p className="mt-1 text-xs leading-5 text-slate-400">{t.subtitle}</p></div>
      <Select name="preferredLanguage" label={t.language} value={profile?.preferredLanguage} options={['en','hi']} locale={locale} />
      <Select name="state" label={t.state} value={profile?.state} options={states} locale={locale} />
      <Select name="ageBand" label={t.age} value={profile?.ageBand} options={ageBands} locale={locale} />
      <Select name="userType" label={t.userType} value={profile?.userType} options={userTypes} locale={locale} />
      <label className="block text-sm font-medium text-slate-200">{t.bio}<textarea name="bio" maxLength={500} defaultValue={profile?.bio ?? ''} rows={4} className="mt-2 w-full rounded-lg border border-white/15 bg-[#07038D]/70 px-3 py-2.5 text-white focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400/30" /></label>
      {message && <p role="status" className="text-sm text-blue-100">{message}</p>}
      <button disabled={busy} className="inline-flex items-center rounded-lg bg-blue-500 px-5 py-3 text-sm font-semibold text-[#07038D] hover:bg-blue-400 disabled:opacity-50">{busy && <LoadingChakra size={18} label={t.saving} className="mr-2" />}{busy ? t.saving : t.save}</button>
    </form>
  </main>
}

function Select({ name, label, value, options, locale }: { name: string; label: string; value: string | null | undefined; options: readonly string[]; locale: Locale }) {
  return <label className="block text-sm font-medium text-slate-200">{label}<select name={name} defaultValue={value ?? ''} className="mt-2 w-full rounded-lg border border-white/15 bg-[#07038D] px-3 py-2.5 text-white focus:border-blue-400 focus:outline-none"><option value="">—</option>{options.map((option) => <option key={option} value={option}>{locale === 'hi' ? option.replaceAll('_', ' ') : option.replaceAll('_', ' ')}</option>)}</select></label>
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-1 break-all text-sm text-slate-100">{value}</dd></div>
}

function ProfileStat({ label, value }: { label: string; value: number }) {
  return <div className="px-2 text-center"><p className="text-xl font-bold tabular-nums text-white">{value}</p><p className="mt-1 text-xs text-slate-400">{label}</p></div>
}
