'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { filterFields } from '@/lib/content-filter'
import { formatIndiaDate, formatIndiaNumber } from '@/lib/utils/format'
import { categoryNames } from '@/lib/content/categories'
import { LoadingChakra } from '@/components/shared/loading-chakra'
import { ScamCategoryValues } from '@/lib/validation/schemas/community'
import Link from 'next/link'
import Image from 'next/image'

type Locale = 'en' | 'hi'
type ReactionType = 'SHIELD' | 'FIRE' | 'IDEA' | 'SUPPORT'
type Viewer = { username: string; emailVerified: boolean; actionCount: number; streak: number; bio: string | null }
type Post = {
  id: string; displayName: string; where: string; category: string; story: string; actionTaken: string
  authorUsername: string; imageUrl: string | null; imageAlt: string | null
  moderatorNote?: string | null
  status: 'VISIBLE' | 'LIMITED'; createdAt: string
  reactions: Record<ReactionType, number>; viewerReactions: ReactionType[]
  shareCount: number; viewerShared: boolean; viewerSaved: boolean
}
type Feed = { posts: Post[]; nextCursor: string | null; followedTopics: string[] }
type Stats = { totalActions: number; communityStories: number; activeContributorsToday: number }

const strings = {
  en: {
    title: 'Community feed', subtitle: 'Learn from people in the community, share what is on your mind, and help one another stay safer online.',
    actions: 'Record a safety action', share: 'Create a post', displayName: 'Name or alias', where: 'General context (not a business or person name)', category: 'Topic (optional)',
    story: 'Write a message', action: 'What did you ask or do?', submit: 'Share with the community', submitting: 'Sharing…',
    privacy: 'Keep it general: do not include phone numbers, emails, UPI IDs, links, receipt/order details, screenshots, or identifiable staff information. Avoid unverified claims about why data was requested. Stories appear in the community feed as soon as you share them.',
    dataTip: 'When asked for personal details, you can ask what they are for, whether they are required, and whether an alternative is available. Requirements vary by service or transaction; describe what happened without making legal claims.',
    noStories: 'No community stories yet. Start the conversation with a message or image.', loadMore: 'Load more', loading: 'Loading…',
    error: 'Could not load community content. Please try again.', stats: 'Community activity', totalActions: 'Safety actions recorded', stories: 'Community stories', active: 'Contributors today',
    limited: 'Limited visibility', published: 'Your story is live in the community.',
    actionNames: ['Enabled 2FA', 'Reported on Sanchar Saathi', 'Reported on 1930 / cybercrime.gov.in', 'Froze a card or UPI after fraud', 'Updated a weak password', 'Blocked a suspicious sender', 'Warned a family member', 'Set a UPI limit', 'Checked a link before opening', 'Asked why personal details were needed', 'Declined an optional data request', 'Asked for a printed receipt instead'],
    reactions: ['Protected me', 'Spread awareness', 'Useful to know', 'Support'],
    repost: 'Repost to profile', reposted: 'Added to your profile',
    report: 'Report story', appeal: 'Appeal visibility decision', caseDetails: 'Add context (optional)', sendCase: 'Send for review', reportSent: 'Report sent for moderator review.', appealSent: 'Appeal sent for moderator review.',
    save: 'Save story', unsave: 'Remove saved story', follow: 'Follow topic', unfollow: 'Unfollow topic',
  },
  hi: {
    title: 'समुदाय फ़ीड', subtitle: 'समुदाय के लोगों से सीखें, अपनी बात साझा करें और एक-दूसरे को ऑनलाइन सुरक्षित रहने में मदद करें।',
    actions: 'सुरक्षा कदम दर्ज करें', share: 'पोस्ट लिखें', displayName: 'नाम या उपनाम', where: 'सामान्य संदर्भ (दुकान या व्यक्ति का नाम नहीं)', category: 'विषय (वैकल्पिक)',
    story: 'अपना संदेश लिखें', action: 'आपने क्या पूछा या किया?', submit: 'समुदाय के साथ साझा करें', submitting: 'साझा हो रही है…',
    privacy: 'सामान्य जानकारी दें: फ़ोन नंबर, ईमेल, UPI ID, लिंक, बिल/ऑर्डर विवरण, स्क्रीनशॉट या कर्मचारी की पहचान साझा न करें। डेटा माँगने के पीछे के कारण पर अपुष्ट आरोप न लगाएँ। साझा करते ही कहानी समुदाय फ़ीड में दिखेगी।',
    dataTip: 'व्यक्तिगत जानकारी माँगी जाए तो पूछ सकते हैं कि उसका उपयोग किसलिए है, क्या वह ज़रूरी है और क्या कोई दूसरा विकल्प है। ज़रूरत सेवा या लेनदेन पर निर्भर हो सकती है; कानूनी दावा किए बिना अपना अनुभव बताएँ।',
    noStories: 'अभी समुदाय में कोई कहानी नहीं है। संदेश या तस्वीर साझा करके बातचीत शुरू करें।', loadMore: 'और पोस्ट', loading: 'लोड हो रहा है…',
    error: 'समुदाय की सामग्री लोड नहीं हुई। कृपया फिर प्रयास करें।', stats: 'समुदाय की गतिविधि', totalActions: 'दर्ज सुरक्षा कदम', stories: 'समुदाय की कहानियाँ', active: 'आज के योगदानकर्ता',
    limited: 'सीमित दृश्यता', published: 'आपकी कहानी समुदाय में साझा हो गई है।',
    actionNames: ['2FA चालू किया', 'Sanchar Saathi पर रिपोर्ट की', '1930 / cybercrime.gov.in पर रिपोर्ट की', 'धोखाधड़ी के बाद कार्ड या UPI रोका', 'कमज़ोर पासवर्ड बदला', 'संदिग्ध भेजने वाले को ब्लॉक किया', 'परिवार के सदस्य को सावधान किया', 'UPI सीमा तय की', 'लिंक खोलने से पहले जाँचा', 'पूछा कि व्यक्तिगत जानकारी क्यों चाहिए', 'वैकल्पिक डेटा अनुरोध से मना किया', 'प्रिंटेड बिल का विकल्प पूछा'],
    reactions: ['मुझे सुरक्षित रखा', 'जागरूकता फैलाएँ', 'जानना उपयोगी', 'सहयोग'],
    repost: 'प्रोफ़ाइल पर साझा करें', reposted: 'आपकी प्रोफ़ाइल पर साझा है',
    report: 'कहानी रिपोर्ट करें', appeal: 'दृश्यता निर्णय के विरुद्ध अपील', caseDetails: 'संदर्भ दें (वैकल्पिक)', sendCase: 'समीक्षा के लिए भेजें', reportSent: 'रिपोर्ट मॉडरेटर समीक्षा के लिए भेजी गई।', appealSent: 'अपील मॉडरेटर समीक्षा के लिए भेजी गई।',
    save: 'कहानी सेव करें', unsave: 'सेव हटाएँ', follow: 'विषय फ़ॉलो करें', unfollow: 'फ़ॉलो हटाएँ',
  },
} as const

const actions = ['ENABLED_2FA', 'REPORTED_SANCHAR_SAATHI', 'REPORTED_1930', 'FROZE_PAYMENT_METHOD', 'UPDATED_PASSWORD', 'BLOCKED_SUSPICIOUS_SENDER', 'WARNED_FAMILY', 'SET_UPI_LIMIT', 'CHECKED_LINK', 'ASKED_DATA_PURPOSE', 'DECLINED_OPTIONAL_DATA', 'REQUESTED_PRINTED_RECEIPT'] as const
const reactionTypes: ReactionType[] = ['SHIELD', 'FIRE', 'IDEA', 'SUPPORT']
export function CommunityExperience({ locale, viewer }: { locale: Locale; viewer: Viewer }) {
  const t = strings[locale]
  const [feed, setFeed] = useState<Feed>({ posts: [], nextCursor: null, followedTopics: [] })
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [feedMode, setFeedMode] = useState<'for-you' | 'network'>('for-you')
  const statsEtag = useRef<string | null>(null)
  const feedRequestSequence = useRef(0)
  const [notice, setNotice] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)
  const [quickActionsOpen, setQuickActionsOpen] = useState(false)
  const [actionChoice, setActionChoice] = useState<typeof actions[number] | ''>('')
  const [submittedCases, setSubmittedCases] = useState<Set<string>>(() => new Set())
  const [storyText, setStoryText] = useState('')
  const [actionText, setActionText] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [uploadedImageId, setUploadedImageId] = useState<string | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [imageAlt, setImageAlt] = useState('')
  const imagePreviewRef = useRef('')
  const piiWarning = useMemo(() => filterFields({ story: storyText, actionTaken: actionText, imageAlt }), [storyText, actionText, imageAlt])
  useEffect(() => () => { if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current) }, [])
  useEffect(() => {
    if (!quickActionsOpen) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setQuickActionsOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [quickActionsOpen])

  function openStoryComposer(addPhoto = false) {
    setQuickActionsOpen(false)
    setComposerOpen(true)
    window.setTimeout(() => {
      document.getElementById('community-composer')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      if (addPhoto) document.getElementById('community-post-image')?.click()
    }, 0)
  }

  function switchFeedMode(mode: 'for-you' | 'network') {
    if (mode === feedMode) return
    feedRequestSequence.current += 1
    setFeed((current) => ({ ...current, posts: [], nextCursor: null }))
    setFeedMode(mode)
  }

  function chooseImage(file: File | null) {
    if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current)
    imagePreviewRef.current = file ? URL.createObjectURL(file) : ''
    setImagePreview(imagePreviewRef.current)
    setImageFile(file)
  }

  function removeCurrentImage() {
    const currentImageId = uploadedImageId
    setUploadedImageId(null)
    chooseImage(null)
    setImageAlt('')
    if (currentImageId) {
      void fetch(`/api/community/media/${currentImageId}`, { method: 'DELETE' }).then((response) => {
        if (!response.ok && response.status !== 404) throw new Error('Unable to remove this image right now.')
      }).catch(() => setNotice(locale === 'hi' ? 'तस्वीर ड्राफ़्ट से हट गई। अस्थायी अपलोड बाद में साफ़ हो जाएगा।' : 'The photo was removed from your draft. Its temporary upload will be cleaned up later.'))
    }
  }

  const load = useCallback(async (cursor?: string) => {
    const requestSequence = ++feedRequestSequence.current
    setLoading(true)
    setError('')
    try {
      const feedQuery = new URLSearchParams()
      if (cursor) feedQuery.set('cursor', cursor)
      if (feedMode === 'network') feedQuery.set('following', 'true')
      const [feedResponse, statsResponse] = await Promise.all([
        fetch(`/api/community/posts${feedQuery.toString() ? `?${feedQuery}` : ''}`, { cache: 'no-store' }),
        fetch('/api/community/stats', { cache: 'no-cache', headers: statsEtag.current ? { 'If-None-Match': statsEtag.current } : undefined }),
      ])
      if (requestSequence !== feedRequestSequence.current) return
      if (!feedResponse.ok || (!statsResponse.ok && statsResponse.status !== 304)) throw new Error('Community request failed')
      const nextFeed = await feedResponse.json() as Feed
      const nextStats = statsResponse.status === 304 ? null : await statsResponse.json() as Stats
      const nextEtag = statsResponse.headers.get('etag')
      if (nextEtag) statsEtag.current = nextEtag
      setFeed((current) => cursor ? { ...nextFeed, posts: [...current.posts, ...nextFeed.posts] } : nextFeed)
      if (nextStats) setStats(nextStats)
    } catch {
      if (requestSequence === feedRequestSequence.current) setError(t.error)
    } finally {
      if (requestSequence === feedRequestSequence.current) setLoading(false)
    }
  }, [feedMode, t.error])
  const loadRef = useRef(load)
  useEffect(() => { loadRef.current = load }, [load])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadRef.current() }, 0)
    return () => window.clearTimeout(timer)
  }, [feedMode])

  useEffect(() => {
    let source: EventSource | undefined
    let poll: number | undefined
    let retry: number | undefined
    let failureCount = 0
    const stop = () => {
      source?.close()
      source = undefined
      if (poll !== undefined) window.clearInterval(poll)
      poll = undefined
      if (retry !== undefined) window.clearTimeout(retry)
      retry = undefined
    }
    const startPolling = (delay: number) => {
      if (poll !== undefined) return
      void loadRef.current()
      poll = window.setInterval(() => { void loadRef.current() }, delay)
    }
    const connect = () => {
      stop()
      if (document.hidden) return
      if (!('EventSource' in window)) {
        startPolling(30_000)
        return
      }
      const eventSource = new EventSource('/api/community/stream')
      source = eventSource
      eventSource.onopen = () => {
        if (source !== eventSource) return
        failureCount = 0
        if (poll !== undefined) window.clearInterval(poll)
        poll = undefined
      }
      eventSource.addEventListener('community-update', () => { void loadRef.current() })
      eventSource.onerror = () => {
        eventSource.close()
        if (source !== eventSource) return
        source = undefined
        failureCount += 1
        const delay = Math.min(60_000, 5_000 * 2 ** Math.min(failureCount - 1, 4))
        startPolling(delay)
        const retryDelay = Math.min(120_000, 5_000 * 2 ** Math.min(failureCount, 5)) + Math.floor(Math.random() * 5_000)
        retry = window.setTimeout(connect, retryDelay)
      }
    }
    const visibility = () => {
      if (document.hidden) stop()
      else connect()
    }
    connect()
    document.addEventListener('visibilitychange', visibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  async function recordAction(type: typeof actions[number]) {
    setBusy(type)
    setNotice('')
    try {
      const response = await fetch('/api/community/actions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setNotice(locale === 'hi' ? 'आपका कदम दर्ज किया गया।' : 'Safety action recorded.')
      setQuickActionsOpen(false)
      await load()
    } catch (cause) {
      setNotice(localizeCommunityError(cause, locale, t.error))
    } finally {
      setBusy('')
    }
  }

  async function submitStory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    setBusy('story')
    setNotice('')
    const form = new FormData(formElement)
    try {
      let imageId: string | undefined = uploadedImageId ?? undefined
      if (imageFile && !imageId) {
        const upload = await fetch('/api/community/media', { method: 'POST', headers: { 'Content-Type': imageFile.type }, body: imageFile })
        const uploaded = await upload.json()
        if (!upload.ok) throw new Error(uploaded.error)
        imageId = uploaded.imageId
        setUploadedImageId(imageId ?? null)
      }
      const response = await fetch('/api/community/posts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: form.get('category') || undefined,
          story: storyText, actionTaken: actionText, language: locale, imageId, imageAlt: imageAlt || undefined,
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setNotice(t.published)
      formElement.reset()
      setStoryText('')
      setActionText('')
      setImageFile(null)
      if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current)
      imagePreviewRef.current = ''
      setImagePreview('')
      setUploadedImageId(null)
      setImageAlt('')
      setComposerOpen(false)
      if (feedMode === 'network') switchFeedMode('for-you')
      else await load()
    } catch (cause) {
      setNotice(localizeCommunityError(cause, locale, t.error))
    } finally {
      setBusy('')
    }
  }

  async function react(postId: string, type: ReactionType) {
    const post = feed.posts.find((item) => item.id === postId)
    const wasSelected = post?.viewerReactions.includes(type) ?? false
    setBusy(`${postId}:${type}`)
    try {
      const response = await fetch('/api/community/reactions', {
        method: wasSelected ? 'DELETE' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId, type }),
      })
      const result = await response.json() as { reactions: Record<ReactionType, number>; selected: boolean; error?: string }
      if (!response.ok) throw new Error(result.error)
      setFeed((current) => ({ ...current, posts: current.posts.map((post) => post.id === postId
        ? { ...post, reactions: result.reactions, viewerReactions: result.selected
          ? [...new Set([...post.viewerReactions, type])]
          : post.viewerReactions.filter((reaction) => reaction !== type) }
        : post) }))
    } catch (cause) {
      setNotice(localizeCommunityError(cause, locale, t.error))
    } finally {
      setBusy('')
    }
  }

  async function reshare(post: Post) {
    setBusy(`${post.id}:share`)
    try {
      const response = await fetch('/api/community/shares', {
        method: post.viewerShared ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id }),
      })
      const result = await response.json() as { shareCount: number; shared: boolean; error?: string }
      if (!response.ok) throw new Error(result.error ?? t.error)
      setFeed((current) => ({ ...current, posts: current.posts.map((item) => item.id === post.id
        ? { ...item, shareCount: result.shareCount, viewerShared: result.shared }
        : item) }))
    } catch (cause) {
      setNotice(localizeCommunityError(cause, locale, t.error))
    } finally {
      setBusy('')
    }
  }

  async function savePost(post: Post) {
    setBusy(`${post.id}:save`)
    try {
      const response = await fetch('/api/community/bookmarks', {
        method: post.viewerSaved ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id }),
      })
      const result = await response.json() as { saved: boolean; error?: string }
      if (!response.ok) throw new Error(result.error ?? t.error)
      setFeed((current) => ({ ...current, posts: current.posts.map((item) => item.id === post.id ? { ...item, viewerSaved: result.saved } : item) }))
    } catch (cause) {
      setNotice(localizeCommunityError(cause, locale, t.error))
    } finally {
      setBusy('')
    }
  }

  async function toggleTopic(category: string) {
    const isFollowed = feed.followedTopics.includes(category)
    setBusy(`topic:${category}`)
    try {
      const response = await fetch('/api/community/topics', {
        method: isFollowed ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category }),
      })
      const result = await response.json() as { followed: boolean; category: string; error?: string }
      if (!response.ok) throw new Error(result.error ?? t.error)
      setFeed((current) => ({ ...current, followedTopics: result.followed
        ? [...new Set([...current.followedTopics, category])]
        : current.followedTopics.filter((item) => item !== category) }))
      void loadRef.current()
    } catch (cause) {
      setNotice(localizeCommunityError(cause, locale, t.error))
    } finally {
      setBusy('')
    }
  }

  async function submitCase(event: FormEvent<HTMLFormElement>, postId: string, type: 'REPORT' | 'APPEAL') {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(`case:${postId}`)
    setNotice('')
    try {
      const response = await fetch('/api/community/cases', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, type, reason: form.get('reason'), details: form.get('details') }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setNotice(type === 'REPORT' ? t.reportSent : t.appealSent)
      setSubmittedCases((current) => new Set(current).add(`${type}:${postId}`))
      formElement.reset()
    } catch (cause) {
      setNotice(localizeCommunityError(cause, locale, t.error))
    } finally {
      setBusy('')
    }
  }

  return <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
    <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)_16rem] xl:gap-8">
    <aside className="hidden lg:block">
      <section className="glass sticky top-6 overflow-hidden rounded-2xl border border-white/10">
        <div className="h-16 bg-gradient-to-r from-blue-500/40 via-indigo-500/30 to-[#FF6821]/30" />
        <div className="px-4 pb-4">
          <span aria-hidden="true" className="-mt-7 flex size-14 items-center justify-center rounded-full border-4 border-[#08055f] bg-blue-300/20 text-xl font-bold text-blue-100">{viewer.username.slice(0, 1).toUpperCase()}</span>
          <h2 className="mt-3 truncate font-semibold text-white">@{viewer.username}</h2>
          <p className="mt-2 min-h-10 text-xs leading-5 text-slate-400">{viewer.bio || (locale === 'hi' ? 'अपनी सुरक्षा सीख और उपयोगी कदम साझा करें।' : 'Share what you learn and the safety steps that help.')}</p>
          {!viewer.emailVerified && <p className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/[.06] p-2 text-xs leading-5 text-amber-100">{locale === 'hi' ? 'ईमेल सत्यापित करें ताकि आप समुदाय में पोस्ट कर सकें।' : 'Verify your email to post in the community.'} <Link className="underline" href={`/${locale}/profile`}>{locale === 'hi' ? 'प्रोफ़ाइल' : 'Profile'}</Link></p>}
          <Link href={`/${locale}/members/${encodeURIComponent(viewer.username)}`} className="mt-4 block border-t border-white/[.08] pt-3 text-xs font-semibold text-blue-200 hover:text-white">{locale === 'hi' ? 'सार्वजनिक प्रोफ़ाइल देखें' : 'View your public profile'} <span aria-hidden="true">→</span></Link>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[.08] pt-3 text-center">
            <div><p className="text-lg font-semibold text-white">{formatIndiaNumber(viewer.actionCount, locale)}</p><p className="text-[11px] text-slate-500">{locale === 'hi' ? 'सुरक्षा कदम' : 'Safety actions'}</p></div>
            <div><p className="text-lg font-semibold text-white">{formatIndiaNumber(viewer.streak, locale)}</p><p className="text-[11px] text-slate-500">{locale === 'hi' ? 'दिन की लकीर' : 'Day streak'}</p></div>
          </div>
        </div>
      </section>
    </aside>

    <div className="min-w-0">
    <section className="mt-3 max-w-3xl space-y-3" aria-label={t.title}>
      <h1 className="sr-only">{t.title}</h1>
      <div className="glass flex overflow-hidden rounded-2xl border border-white/10" role="group" aria-label={locale === 'hi' ? 'फ़ीड चुनें' : 'Choose a feed'}>
        <button type="button" aria-pressed={feedMode === 'for-you'} onClick={() => switchFeedMode('for-you')} className={`min-h-11 flex-1 border-b-2 px-5 text-sm font-semibold transition ${feedMode === 'for-you' ? 'border-[#FF6821] text-white' : 'border-transparent text-slate-400 hover:text-white'}`}>{locale === 'hi' ? 'आपके लिए' : 'For you'}</button>
        <button type="button" aria-pressed={feedMode === 'network'} onClick={() => switchFeedMode('network')} className={`min-h-11 flex-1 border-b-2 px-5 text-sm font-semibold transition ${feedMode === 'network' ? 'border-[#FF6821] text-white' : 'border-transparent text-slate-400 hover:text-white'}`}>{locale === 'hi' ? 'फ़ॉलो किए गए विषय' : 'Network'}</button>
      </div>
      <div className="glass overflow-hidden rounded-2xl border border-white/10 shadow-[0_16px_48px_rgba(3,3,60,.18)]">
        <div className="flex gap-3 p-4 sm:p-5">
          <Link href={`/${locale}/profile`} aria-label={locale === 'hi' ? 'अपनी प्रोफ़ाइल खोलें' : 'Open your profile'} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-300/30 to-[#FF6821]/30 text-base font-bold text-white ring-1 ring-white/15">{viewer.username.slice(0, 1).toUpperCase()}</Link>
          <button type="button" disabled={!viewer.emailVerified} onClick={() => openStoryComposer()} className="flex min-h-11 min-w-0 flex-1 items-center rounded-full border border-white/15 bg-black/15 px-5 text-left text-sm text-slate-300 transition hover:border-blue-200/40 hover:bg-white/[.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821] disabled:cursor-not-allowed disabled:opacity-50">{locale === 'hi' ? 'पोस्ट लिखें…' : 'Start a post'}</button>
        </div>
        <div className="flex border-t border-white/[.08] px-2 py-1.5 sm:px-4">
          <button type="button" disabled={!viewer.emailVerified} onClick={() => openStoryComposer(true)} className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold text-slate-300 transition hover:bg-white/[.05] hover:text-white disabled:opacity-50"><span aria-hidden="true" className="text-blue-200">▧</span>{locale === 'hi' ? 'तस्वीर' : 'Photo'}</button>
          <button type="button" disabled={!viewer.emailVerified} onClick={() => setQuickActionsOpen(true)} className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold text-slate-300 transition hover:bg-white/[.05] hover:text-white disabled:opacity-50"><span aria-hidden="true" className="text-emerald-200">✓</span>{locale === 'hi' ? 'सुरक्षा कदम' : 'Safety action'}</button>
          <button type="button" disabled={!viewer.emailVerified} onClick={() => openStoryComposer()} className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold text-slate-300 transition hover:bg-white/[.05] hover:text-white disabled:opacity-50"><span aria-hidden="true" className="text-[#FF9B68]">✎</span>{locale === 'hi' ? 'कहानी' : 'Write a story'}</button>
        </div>
      </div>
      {composerOpen && <div id="community-composer" className="glass rounded-2xl border border-white/10 p-4 shadow-[0_16px_48px_rgba(3,3,60,.18)] sm:p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div><h2 className="font-semibold text-white">{locale === 'hi' ? 'सुरक्षा कहानी लिखें' : 'Create a safety story'}</h2><p className="mt-1 text-xs leading-5 text-slate-400">{locale === 'hi' ? 'कहानी तुरंत समुदाय फ़ीड में दिखेगी।' : 'Your story appears in the community feed right away.'}</p></div>
            <button type="button" onClick={() => setComposerOpen(false)} aria-label={locale === 'hi' ? 'कंपोज़र बंद करें' : 'Close composer'} className="flex size-9 shrink-0 items-center justify-center rounded-full text-lg text-slate-400 hover:bg-white/[.08] hover:text-white">×</button>
          </div>
          <form className="space-y-4" onSubmit={submitStory}>
            <label className="block text-sm font-medium text-slate-200">{locale === 'hi' ? 'विषय' : 'Topic'}
              <select name="category" defaultValue="OTHER" disabled={busy === 'story'} className="mt-2 min-h-11 w-full rounded-xl border border-white/15 bg-[#07038D] px-3 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821] disabled:opacity-60">
                {ScamCategoryValues.map((category) => <option key={category} value={category}>{categoryNames[category][locale === 'hi' ? 1 : 0]}</option>)}
              </select>
            </label>
            <TextArea id="community-story" label={locale === 'hi' ? 'क्या हुआ?' : 'What happened?'} value={storyText} onChange={setStoryText} minLength={1} maxLength={2000} disabled={busy === 'story'} error={piiWarning.field === 'story' ? (locale === 'hi' ? 'संपर्क जानकारी हटाएँ।' : 'Remove contact details from this field.') : undefined} placeholder={locale === 'hi' ? 'जैसे: मुझे बैंक होने का दावा करने वाला संदिग्ध संदेश मिला…' : 'For example: I received a suspicious message claiming to be from my bank…'} />
            <TextArea id="community-action" label={locale === 'hi' ? 'आपने क्या कदम उठाया? (वैकल्पिक)' : 'What safety step did you take? (optional)'} value={actionText} onChange={setActionText} minLength={0} maxLength={500} required={false} disabled={busy === 'story'} error={piiWarning.field === 'actionTaken' ? (locale === 'hi' ? 'संपर्क जानकारी हटाएँ।' : 'Remove contact details from this field.') : undefined} placeholder={locale === 'hi' ? 'जैसे: मैंने लिंक नहीं खोला और आधिकारिक ऐप से पुष्टि की।' : 'For example: I did not open the link and verified through the official app.'} rows={3} />
            <details className="rounded-xl border border-blue-300/15 bg-blue-300/[.04] px-3 py-2.5">
              <summary className="cursor-pointer text-xs font-semibold text-blue-100">{locale === 'hi' ? 'सुरक्षित तरीके से साझा करने के सुझाव' : 'Tips for sharing safely'}</summary>
              <p className="mt-2 text-xs leading-5 text-slate-300">{t.privacy} {t.dataTip}</p>
            </details>
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="community-post-image" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/12 px-3 text-xs font-semibold text-slate-200 transition hover:border-blue-200/35 hover:bg-white/[.04]">
                <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none"><rect x="2.5" y="3" width="15" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.4"/><circle cx="7" cy="8" r="1.5" stroke="currentColor" strokeWidth="1.4"/><path d="m4 15 4-4 2.5 2.5 2-2L16 15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
                {locale === 'hi' ? 'तस्वीर जोड़ें' : 'Add a photo'}
                <input id="community-post-image" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy === 'story'} aria-describedby="community-image-help" onChange={(event) => { const file = event.target.files?.[0] ?? null; setNotice(''); const allowed = !file || ['image/jpeg', 'image/png', 'image/webp'].includes(file.type); if (file && file.size > 5 * 1024 * 1024) setNotice(locale === 'hi' ? 'चित्र 5 MB से छोटा होना चाहिए।' : 'Image must be 5 MB or smaller.'); else if (file && !allowed) setNotice(locale === 'hi' ? 'JPEG, PNG या WebP चित्र चुनें।' : 'Choose a JPEG, PNG, or WebP image.'); else if (file) { if (uploadedImageId) void fetch(`/api/community/media/${uploadedImageId}`, { method: 'DELETE' }); setUploadedImageId(null); setImageAlt(''); chooseImage(file) } event.target.value = '' }} className="sr-only" />
              </label>
              {imageFile && <><span className="max-w-full truncate text-xs text-slate-300">{imageFile.name} · {(imageFile.size / (1024 * 1024)).toFixed(1)} MB</span><button type="button" disabled={busy === 'story'} onClick={removeCurrentImage} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-slate-400 underline decoration-white/20 underline-offset-2 hover:text-white disabled:opacity-50">{locale === 'hi' ? 'तस्वीर हटाएँ' : 'Remove photo'}</button></>}
              <span id="community-image-help" className="text-xs text-slate-500">{locale === 'hi' ? 'JPEG, PNG या WebP · 5 MB तक' : 'JPEG, PNG, or WebP · up to 5 MB'}</span>
            </div>
            {imageFile && <label className="block text-sm font-medium text-slate-200">{locale === 'hi' ? 'तस्वीर का विवरण' : 'Describe the photo'}<input id="community-image-alt" name="imageAlt" maxLength={160} required value={imageAlt} disabled={busy === 'story'} aria-invalid={piiWarning.field === 'imageAlt'} aria-describedby={`${piiWarning.field === 'imageAlt' ? 'community-image-alt-error ' : ''}community-image-alt-count`} onChange={(event) => setImageAlt(event.target.value)} placeholder={locale === 'hi' ? 'तस्वीर में क्या दिखता है?' : 'What does the photo show?'} className="mt-2 min-h-11 w-full rounded-xl border border-white/15 bg-[#07038D]/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821] disabled:opacity-60" />{piiWarning.field === 'imageAlt' && <span id="community-image-alt-error" className="mt-1 block text-xs text-amber-200">{locale === 'hi' ? 'संपर्क जानकारी हटाएँ।' : 'Remove contact details from this field.'}</span>}<span id="community-image-alt-count" className="mt-1 block text-right text-xs tabular-nums text-slate-500">{imageAlt.length}/160</span></label>}
            {imagePreview && <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/20"><Image src={imagePreview} alt={imageAlt || ''} width={960} height={640} unoptimized className="max-h-72 w-full object-contain" /><p className="border-t border-white/[.08] px-3 py-2 text-xs text-slate-400">{locale === 'hi' ? 'पोस्ट में तस्वीर का पूर्वावलोकन' : 'Photo preview for your post'}</p></div>}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>{locale === 'hi' ? 'ड्राफ़्ट यहीं रहेगा जब तक आप पोस्ट या हटाएँ नहीं।' : 'Your draft stays here until you post it or close this page.'}</span>
              {!piiWarning.clean && <span role="alert" className="text-amber-200">{locale === 'hi' ? 'संपर्क जानकारी हटाएँ' : `Remove contact details from ${piiWarning.field === 'actionTaken' ? 'the safety step' : piiWarning.field === 'imageAlt' ? 'the photo description' : 'your message'}.`}</span>}
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-white/[.08] pt-4 sm:flex-row sm:justify-end">
              <button type="button" disabled={busy === 'story'} onClick={() => setComposerOpen(false)} className="min-h-11 rounded-xl px-4 text-sm font-semibold text-slate-300 hover:bg-white/[.05] hover:text-white disabled:opacity-50">{locale === 'hi' ? 'बंद करें' : 'Close draft'}</button>
              <button disabled={busy === 'story' || !storyText.trim() || (Boolean(imageFile) && !imageAlt.trim()) || !piiWarning.clean} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#FF6821] px-5 text-sm font-bold text-[#07038D] transition hover:bg-[#ff8145] disabled:cursor-not-allowed disabled:opacity-50">
                {busy === 'story' && <LoadingChakra size={18} label={t.submitting} className="mr-2" />}{busy === 'story' ? t.submitting : t.submit}
              </button>
            </div>
          </form>
        </div>}
      {notice && <p role="status" className="rounded-xl border border-blue-300/20 bg-blue-300/10 px-4 py-3 text-sm text-blue-100">{notice}</p>}

      <div>
        <section id="feed-posts" className="mt-4 space-y-4" aria-label={t.title}>
          {loading && feed.posts.length === 0 && <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-slate-400"><LoadingChakra label={t.loading} size={48} />{t.loading}</div>}
          {error && <div role="alert" className="rounded-xl border border-red-300/20 bg-red-400/10 p-4 text-sm text-red-100">{error}<button className="ml-3 underline" onClick={() => void load()}>{locale === 'hi' ? 'फिर प्रयास करें' : 'Retry'}</button></div>}
          {!loading && !error && feed.posts.length === 0 && <div className="glass rounded-2xl border border-white/10 p-8 text-center"><p className="text-sm text-slate-300">{feedMode === 'for-you' ? t.noStories : feed.followedTopics.length
            ? locale === 'hi' ? 'आपके फ़ॉलो किए गए विषयों पर अभी कोई कहानी नहीं है।' : 'No stories from your followed topics yet.'
            : locale === 'hi' ? 'नेटवर्क फ़ीड बनाने के लिए कहानियों पर विषय फ़ॉलो करें।' : 'Follow topics on stories to build your Network feed.'}</p>{feedMode === 'network' && <button type="button" onClick={() => switchFeedMode('for-you')} className="mt-3 text-sm font-semibold text-[#FF9B68] hover:text-white">{locale === 'hi' ? 'आपके लिए फ़ीड देखें →' : 'Explore For you →'}</button>}</div>}
          {feed.posts.map((post) => <article key={post.id} className="glass overflow-hidden rounded-2xl border border-white/10 transition-colors hover:border-white/[.16]">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
              <div className="flex min-w-0 items-center gap-3">
                <Link href={`/${locale}/members/${encodeURIComponent(post.authorUsername)}`} aria-label={`${locale === 'hi' ? 'प्रोफ़ाइल देखें' : 'View profile'}: @${post.authorUsername}`} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-300/35 via-indigo-400/20 to-[#FF6821]/35 text-sm font-bold text-white ring-1 ring-white/15">{post.displayName.slice(0, 1).toUpperCase()}</Link>
                <div className="min-w-0"><h3 className="truncate font-semibold text-white">{post.displayName}</h3><Link href={`/${locale}/members/${encodeURIComponent(post.authorUsername)}`} className="mt-0.5 inline-flex max-w-full truncate text-xs font-medium text-blue-200 hover:text-white">@{post.authorUsername}</Link><p className="mt-1 truncate text-xs text-slate-500">{post.where} · {formatIndiaDate(post.createdAt, locale)}</p></div>
              </div>
              <span className="shrink-0 rounded-full border border-blue-300/20 bg-blue-300/[.06] px-3 py-1 text-xs font-medium text-blue-200">{categoryNames[post.category]?.[locale === 'hi' ? 1 : 0] ?? post.category}</span>
            </div>
            {post.status === 'LIMITED' && <p className="mx-5 mt-4 rounded-lg border border-amber-300/20 bg-amber-300/[.06] p-3 text-xs text-amber-100 sm:mx-6">{t.limited}{post.moderatorNote ? ` — ${post.moderatorNote}` : ''}</p>}
            <p className="px-5 pt-4 text-[15px] leading-7 text-slate-200 sm:px-6">{post.story}</p>
            {post.imageUrl && <Image src={post.imageUrl} alt={post.imageAlt || (locale === 'hi' ? 'सदस्य द्वारा साझा की गई तस्वीर' : 'Image shared by a member')} width={1200} height={800} unoptimized className="mt-4 max-h-[520px] w-full border-y border-white/10 bg-black/20 object-contain" loading="lazy" />}
            {post.actionTaken && <p className="mx-5 mt-4 rounded-xl border border-emerald-300/15 bg-emerald-300/[.04] p-3.5 text-sm leading-6 text-slate-300 sm:mx-6"><strong className="text-emerald-200">{locale === 'hi' ? 'सुरक्षा कदम: ' : 'Safety step: '}</strong>{post.actionTaken}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[.07] px-5 py-4 sm:px-6">
              {reactionTypes.map((type, index) => {
                const selected = post.viewerReactions.includes(type)
                return <button key={type} type="button" aria-pressed={selected} disabled={!!busy} onClick={() => void react(post.id, type)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition ${selected ? 'border-blue-300/40 bg-blue-300/15 text-blue-100' : 'border-white/10 text-slate-300 hover:border-white/30'} disabled:opacity-70`}>
                  {t.reactions[index]} · {post.reactions[type]}
                </button>
              })}
              <button type="button" aria-pressed={post.viewerShared} disabled={!!busy} onClick={() => void reshare(post)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${post.viewerShared ? 'border-[#FF6821]/40 bg-[#FF6821]/15 text-[#FF6821]' : 'border-white/10 text-slate-300 hover:border-[#FF6821]/35 hover:text-white'} disabled:opacity-60`}>
                {busy === `${post.id}:share` ? t.loading : `${post.viewerShared ? '✓ ' : '↗ '}${post.viewerShared ? t.reposted : t.repost} · ${post.shareCount}`}
              </button>
              <button type="button" aria-pressed={post.viewerSaved} disabled={!!busy} onClick={() => void savePost(post)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${post.viewerSaved ? 'border-emerald-300/40 bg-emerald-300/10 text-emerald-100' : 'border-white/10 text-slate-300 hover:border-emerald-300/30 hover:text-white'} disabled:opacity-60`}>{busy === `${post.id}:save` ? t.loading : post.viewerSaved ? `✓ ${t.unsave}` : `＋ ${t.save}`}</button>
              <button type="button" aria-pressed={feed.followedTopics.includes(post.category)} disabled={!!busy} onClick={() => void toggleTopic(post.category)} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:border-blue-300/30 hover:text-white disabled:opacity-60">{busy === `topic:${post.category}` ? t.loading : feed.followedTopics.includes(post.category) ? `✓ ${t.unfollow}` : `＋ ${t.follow}`}</button>
            </div>
            {post.status === 'LIMITED' && <CaseForm post={post} type="APPEAL" t={t} busy={busy} onSubmit={submitCase} locale={locale} submitted={submittedCases.has(`APPEAL:${post.id}`)} />}
            {post.status === 'VISIBLE' && <CaseForm post={post} type="REPORT" t={t} busy={busy} onSubmit={submitCase} locale={locale} submitted={submittedCases.has(`REPORT:${post.id}`)} />}
          </article>)}
          {feed.nextCursor && <button disabled={loading} onClick={() => void load(feed.nextCursor ?? undefined)} className="inline-flex w-full items-center justify-center rounded-lg border border-white/15 py-3 text-sm text-slate-300 hover:bg-white/[.04] disabled:opacity-50">{loading && <LoadingChakra size={18} label={t.loading} className="mr-2" />}{loading ? t.loading : t.loadMore}</button>}
        </section>
      </div>
    </section>
    </div>
    <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
      <section className="glass rounded-2xl border border-white/10 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-white">{locale === 'hi' ? 'सुरक्षित रहें' : 'Stay safer online'}</h2>
        <p className="mt-2 text-xs leading-5 text-slate-400">{locale === 'hi' ? 'संदिग्ध संदेश मिला? कोई लिंक न खोलें। पहले आधिकारिक माध्यम से पुष्टि करें।' : 'Received a suspicious message? Do not open its links. Verify through an official channel first.'}</p>
        <Link href={`/${locale}/report-help`} className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-[#FF6821] px-3 text-sm font-semibold text-[#07038D] hover:bg-[#ff8145]">{locale === 'hi' ? 'धोखाधड़ी में मदद पाएँ' : 'Get help with a scam'} <span aria-hidden="true" className="ml-2">→</span></Link>
      </section>
      <section className="glass rounded-2xl border border-white/10 p-4 sm:p-5" aria-labelledby="stats-title">
        <h2 id="stats-title" className="mb-3 text-sm font-semibold text-white">{t.stats}</h2>
        <div className="grid grid-cols-3 gap-2"><Stat label={t.totalActions} value={stats?.totalActions} locale={locale} /><Stat label={t.stories} value={stats?.communityStories} locale={locale} /><Stat label={t.active} value={stats?.activeContributorsToday} locale={locale} /></div>
      </section>
      <section className="glass rounded-2xl border border-white/10 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-white">{locale === 'hi' ? 'आपके लिए' : 'Useful for you'}</h2>
        <nav className="mt-3 space-y-1" aria-label={locale === 'hi' ? 'सुरक्षा संसाधन' : 'Safety resources'}>
          <SidebarLink href={`/${locale}/scam-library`} label={locale === 'hi' ? 'धोखाधड़ी सुरक्षा गाइड' : 'Scam safety guides'} />
          <SidebarLink href={`/${locale}/events`} label={locale === 'hi' ? 'साइबर सुरक्षा अपडेट' : 'Cybersecurity updates'} />
          <SidebarLink href={`/${locale}/resources`} label={locale === 'hi' ? 'विश्वसनीय संसाधन' : 'Trusted resources'} />
          <SidebarLink href={`/${locale}/terms`} label={locale === 'hi' ? 'समुदाय के नियम' : 'Community guidelines'} />
        </nav>
      </section>
      <p className="px-2 text-[11px] leading-5 text-slate-500">{locale === 'hi' ? 'CyberRakshak एक स्वतंत्र जागरूकता समुदाय है, सरकारी सेवा नहीं।' : 'CyberRakshak is an independent awareness community, not a government service.'}</p>
    </aside>
    </div>
    <div className="fixed bottom-20 right-4 z-[60] flex flex-col items-end gap-3 md:bottom-6 md:right-6">
      {quickActionsOpen && <section id="community-quick-actions" aria-label={locale === 'hi' ? 'त्वरित कार्य' : 'Quick actions'} className="w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-[#08055f]/95 p-4 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-white">{locale === 'hi' ? 'आप क्या करना चाहेंगे?' : 'What would you like to do?'}</h2><button type="button" onClick={() => setQuickActionsOpen(false)} aria-label={locale === 'hi' ? 'बंद करें' : 'Close'} className="flex size-8 items-center justify-center rounded-full text-lg text-slate-400 hover:bg-white/10 hover:text-white">×</button></div>
        <div className="space-y-2">
          <button type="button" disabled={!viewer.emailVerified} onClick={() => openStoryComposer()} className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-white/10 px-3 text-left text-sm font-medium text-white transition hover:border-[#FF6821]/40 hover:bg-white/[.05] disabled:opacity-50"><span className="text-lg text-[#FF9B68]">✎</span>{locale === 'hi' ? 'कहानी साझा करें' : 'Share a story'}</button>
          <button type="button" disabled={!viewer.emailVerified} onClick={() => openStoryComposer(true)} className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-white/10 px-3 text-left text-sm font-medium text-white transition hover:border-[#FF6821]/40 hover:bg-white/[.05] disabled:opacity-50"><span className="text-lg text-blue-200">▧</span>{locale === 'hi' ? 'तस्वीर साझा करें' : 'Share a photo'}</button>
          <div className="rounded-xl border border-white/10 p-3">
            <label className="block text-xs font-medium text-slate-300">{locale === 'hi' ? 'सुरक्षा कदम दर्ज करें' : 'Record a safety action'}<select value={actionChoice} onChange={(event) => setActionChoice(event.target.value as typeof actionChoice)} disabled={!viewer.emailVerified || !!busy} className="mt-2 min-h-10 w-full rounded-lg border border-white/15 bg-[#07038D] px-2.5 text-sm text-white"><option value="">{locale === 'hi' ? 'एक कदम चुनें' : 'Choose an action'}</option>{actions.map((type, index) => <option key={type} value={type}>{t.actionNames[index]}</option>)}</select></label>
            <button type="button" disabled={!viewer.emailVerified || !actionChoice || !!busy} onClick={() => { if (actionChoice) void recordAction(actionChoice) }} className="mt-2 min-h-10 w-full rounded-lg bg-emerald-300/15 px-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-300/25 disabled:opacity-45">{busy && actionChoice === busy ? t.loading : locale === 'hi' ? 'कदम दर्ज करें' : 'Record action'}</button>
          </div>
          {!viewer.emailVerified && <p className="text-xs leading-5 text-amber-100">{locale === 'hi' ? 'पोस्ट करने से पहले ईमेल सत्यापित करें।' : 'Verify your email to post or record actions.'} <Link href={`/${locale}/verify-email`} className="underline">{locale === 'hi' ? 'सत्यापित करें' : 'Verify email'}</Link></p>}
          <Link href={`/${locale}/profile`} onClick={() => setQuickActionsOpen(false)} className="block rounded-lg px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-white/[.05]">{locale === 'hi' ? 'अपनी प्रोफ़ाइल खोलें →' : 'Open your profile →'}</Link>
        </div>
      </section>}
      <button type="button" aria-label={quickActionsOpen ? (locale === 'hi' ? 'त्वरित कार्य बंद करें' : 'Close quick actions') : (locale === 'hi' ? 'त्वरित कार्य खोलें' : 'Open quick actions')} aria-expanded={quickActionsOpen} onClick={() => setQuickActionsOpen((open) => !open)} className="flex size-14 items-center justify-center rounded-full bg-[#FF6821] text-3xl font-light text-[#07038D] shadow-[0_8px_28px_rgba(255,104,33,.35)] transition hover:scale-105 hover:bg-[#ff8145] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{quickActionsOpen ? '×' : '+'}</button>
    </div>
  </main>
}

function SidebarLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} className="flex min-h-10 items-center justify-between rounded-lg px-2 text-xs text-slate-300 transition hover:bg-white/[.05] hover:text-white">{label}<span aria-hidden="true" className="text-blue-200">→</span></Link>
}

function CaseForm({ post, type, t, busy, onSubmit, locale, submitted }: {
  post: Post; type: 'REPORT' | 'APPEAL'; t: typeof strings.en | typeof strings.hi; busy: string;
  onSubmit: (event: FormEvent<HTMLFormElement>, postId: string, type: 'REPORT' | 'APPEAL') => void; locale: Locale; submitted: boolean
}) {
  const label = type === 'REPORT' ? t.report : t.appeal
  return <details className="mt-4 rounded-lg border border-white/10 px-4 py-3">
    <summary className="cursor-pointer text-xs font-medium text-slate-400">{label}</summary>
    {submitted ? <p role="status" className="mt-3 text-sm text-emerald-200">{type === 'REPORT' ? t.reportSent : t.appealSent}</p> :
    <form className="mt-3 space-y-3" onSubmit={(event) => onSubmit(event, post.id, type)}>
      <select name="reason" required className="w-full rounded-lg border border-white/15 bg-[#07038D] px-3 py-2 text-sm text-white">
        {type === 'REPORT' ? <>
          <option value="SPAM">{locale === 'hi' ? 'स्पैम या प्रचार' : 'Spam or promotion'}</option>
          <option value="PERSONAL_INFORMATION">{locale === 'hi' ? 'व्यक्तिगत जानकारी' : 'Personal information'}</option>
          <option value="HARASSMENT">{locale === 'hi' ? 'उत्पीड़न या धमकी' : 'Harassment or threats'}</option>
          <option value="MISLEADING">{locale === 'hi' ? 'भ्रामक सामग्री' : 'Misleading content'}</option>
          <option value="OTHER">{locale === 'hi' ? 'अन्य चिंता' : 'Other concern'}</option>
        </> : <>
          <option value="DISAGREE_DECISION">{locale === 'hi' ? 'निर्णय से असहमत' : 'I disagree with the decision'}</option>
          <option value="MISSING_CONTEXT">{locale === 'hi' ? 'संदर्भ छूट गया' : 'Important context was missing'}</option>
          <option value="OTHER">{locale === 'hi' ? 'अन्य' : 'Other'}</option>
        </>}
      </select>
      <textarea name="details" maxLength={1000} rows={3} aria-label={t.caseDetails} placeholder={t.caseDetails} className="w-full rounded-lg border border-white/15 bg-[#07038D]/70 px-3 py-2 text-sm text-white" />
      <button disabled={busy === `case:${post.id}`} className="rounded-lg border border-blue-300/25 px-3 py-2 text-xs font-semibold text-blue-100 disabled:opacity-50">{busy === `case:${post.id}` ? t.loading : t.sendCase}</button>
    </form>}
  </details>
}

function localizeCommunityError(cause: unknown, locale: Locale, fallback: string) {
  const message = cause instanceof Error ? cause.message : ''
  if (locale === 'en') return message || fallback
  if (/[\u0900-\u097F]/.test(message)) return message
  const translations: Record<string, string> = {
    'Sign in to record a safety action.': 'सुरक्षा गतिविधि दर्ज करने के लिए साइन इन करें।',
    'Sign in to share a story.': 'कहानी साझा करने के लिए साइन इन करें।',
    'Sign in to react to a story.': 'प्रतिक्रिया देने के लिए साइन इन करें।',
    'Sign in to reshare a story.': 'कहानी दोबारा साझा करने के लिए साइन इन करें।',
    'Request could not be verified.': 'अनुरोध की पुष्टि नहीं हो सकी। पेज रीफ़्रेश करके फिर कोशिश करें।',
    'Please remove phone numbers, emails, UPI IDs, and links before sharing.': 'साझा करने से पहले फ़ोन नंबर, ईमेल, UPI ID और लिंक हटाएँ।',
    'You are reacting too quickly. Try again shortly.': 'आप बहुत जल्दी प्रतिक्रिया दे रहे हैं। थोड़ी देर बाद फिर कोशिश करें।',
    'You are resharing too quickly. Try again shortly.': 'आप बहुत जल्दी दोबारा साझा कर रहे हैं। थोड़ी देर बाद फिर कोशिश करें।',
    'You have reached today’s story limit.': 'आज की कहानी साझा करने की सीमा पूरी हो गई है।',
    'You have reached the story limit. Try again later.': 'कहानी साझा करने की सीमा पूरी हो गई है। बाद में फिर कोशिश करें।',
    'Unable to load community stories right now.': 'अभी समुदाय की कहानियाँ लोड नहीं हो सकीं। फिर कोशिश करें।',
    'Unable to save your reaction right now.': 'अभी आपकी प्रतिक्रिया सेव नहीं हो सकी। फिर कोशिश करें।',
    'Unable to update your reshare right now.': 'अभी रीशेयर अपडेट नहीं हो सका। फिर कोशिश करें।',
    'Unable to submit your story right now.': 'अभी कहानी भेजी नहीं जा सकी। फिर कोशिश करें।',
  }
  return translations[message] ?? fallback
}

function TextArea({ id, label, value, onChange, minLength, maxLength, required = minLength > 0, placeholder, rows = 4, disabled = false, error }: { id: string; label: string; value: string; onChange: (value: string) => void; minLength: number; maxLength: number; required?: boolean; placeholder?: string; rows?: number; disabled?: boolean; error?: string }) {
  const errorId = `${id}-error`
  return <div>
    <label htmlFor={id} className="block text-sm font-medium text-slate-200">{label}</label>
    <textarea id={id} required={required} minLength={minLength} maxLength={maxLength} placeholder={placeholder} value={value} disabled={disabled} aria-invalid={Boolean(error)} aria-describedby={`${error ? `${errorId} ` : ''}${id}-count`} onChange={(event) => onChange(event.target.value)} rows={rows}
      className={`mt-2 w-full resize-y rounded-xl border bg-[#07038D]/70 px-3 py-3 text-sm leading-6 text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821] disabled:opacity-60 ${error ? 'border-amber-300/50' : 'border-white/15'}`} />
    <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
      {error ? <p id={errorId} className="text-amber-200">{error}</p> : <span aria-hidden="true" />}
      <span id={`${id}-count`} className={`shrink-0 tabular-nums ${value.length >= maxLength ? 'text-amber-200' : 'text-slate-500'}`}>{value.length}/{maxLength}</span>
    </div>
  </div>
}

function Stat({ label, value, locale }: { label: string; value?: number; locale: Locale }) {
  return <div className="glass rounded-xl p-3 sm:p-4"><p className="text-xl font-bold text-white">{value !== undefined ? formatIndiaNumber(value, locale) : '—'}</p><p className="mt-1 text-[11px] leading-4 text-slate-400 sm:text-xs">{label}</p></div>
}
