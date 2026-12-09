'use client'

import Image from 'next/image'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { filterFields } from '@/lib/content-filter'
import { categoryNames } from '@/lib/content/categories'
import { ScamCategoryValues } from '@/lib/validation/schemas/community'

type Locale = 'en' | 'hi'
type PostedStory = { id: string; category: string; story: string; actionTaken: string; status: string; moderatorNote: string | null; imageId: string | null; imageAlt: string | null; createdAt: string }
const copy = {
  en: { title: 'Share with the community', intro: 'Your story will appear in the community feed as soon as you post it.', category: 'Choose a topic', story: 'Your story', placeholder: 'What happened? Share only the details that could help someone else stay safe.', action: 'What did you do next? (optional)', actionPlaceholder: 'For example: blocked the sender or reported the message.', photo: 'Add a photo (optional)', photoHint: 'JPEG, PNG, or WebP · up to 5 MB', alt: 'Describe the photo', submit: 'Share story', posting: 'Sharing…', privacy: 'Keep personal details private. Don’t include phone numbers, email addresses, payment IDs, links, or screenshots with identifying information.', success: 'Your story is live in the community.', error: 'We couldn’t share your story. Please try again.', removePhoto: 'Remove photo', contact: 'Remove contact details from your story or photo description.', count: 'characters' },
  hi: { title: 'समुदाय के साथ साझा करें', intro: 'पोस्ट करते ही आपकी कहानी समुदाय फ़ीड में दिखाई देगी।', category: 'विषय चुनें', story: 'आपकी कहानी', placeholder: 'क्या हुआ? केवल वही जानकारी साझा करें जो किसी और को सुरक्षित रहने में मदद करे।', action: 'इसके बाद आपने क्या किया? (वैकल्पिक)', actionPlaceholder: 'उदाहरण: भेजने वाले को ब्लॉक किया या संदेश की रिपोर्ट की।', photo: 'तस्वीर जोड़ें (वैकल्पिक)', photoHint: 'JPEG, PNG या WebP · अधिकतम 5 MB', alt: 'तस्वीर का विवरण दें', submit: 'कहानी साझा करें', posting: 'साझा हो रही है…', privacy: 'निजी जानकारी न दें। फ़ोन नंबर, ईमेल, भुगतान ID, लिंक या पहचान वाली जानकारी के स्क्रीनशॉट शामिल न करें।', success: 'आपकी कहानी समुदाय में साझा हो गई है।', error: 'कहानी साझा नहीं हो सकी। कृपया फिर कोशिश करें।', removePhoto: 'तस्वीर हटाएँ', contact: 'कहानी या तस्वीर के विवरण से संपर्क जानकारी हटाएँ।', count: 'अक्षर' },
} as const

export function ProfileStoryComposer({ locale, username, disabled, onPosted }: { locale: Locale; username: string; disabled: boolean; onPosted: (post: PostedStory) => void }) {
  const t = copy[locale]
  const [story, setStory] = useState('')
  const [actionTaken, setActionTaken] = useState('')
  const [category, setCategory] = useState('OTHER')
  const [image, setImage] = useState<File | null>(null)
  const [imageAlt, setImageAlt] = useState('')
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [failed, setFailed] = useState(false)
  const previewRef = useRef('')
  const warning = useMemo(() => filterFields({ story, actionTaken, imageAlt }), [story, actionTaken, imageAlt])

  useEffect(() => () => { if (previewRef.current) URL.revokeObjectURL(previewRef.current) }, [])

  function chooseImage(file: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = file ? URL.createObjectURL(file) : ''
    setPreview(previewRef.current)
    setImage(file)
    if (!file) setImageAlt('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setNotice('')
    setFailed(false)
    let imageId: string | undefined
    try {
      if (image) {
        const upload = await fetch('/api/community/media', { method: 'POST', headers: { 'Content-Type': image.type }, body: image })
        const result = await upload.json()
        if (!upload.ok) throw new Error(result.error)
        imageId = result.imageId
      }
      const response = await fetch('/api/community/posts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: username, category, story, actionTaken, language: locale, imageId, imageAlt: image ? imageAlt : undefined }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      onPosted({ ...result.post, moderatorNote: null })
      setStory('')
      setActionTaken('')
      setCategory('OTHER')
      chooseImage(null)
      setNotice(t.success)
    } catch (error) {
      setFailed(true)
      setNotice(error instanceof Error ? error.message : t.error)
      if (imageId) void fetch(`/api/community/media/${imageId}`, { method: 'DELETE' }).catch(() => undefined)
    } finally {
      setBusy(false)
    }
  }

  return <section className="glass mt-6 rounded-2xl border border-[#FF6821]/25 p-5 sm:p-7" aria-labelledby="profile-compose-title">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="profile-compose-title" className="text-xl font-semibold text-white">{t.title}</h2><p className="mt-1 text-sm leading-6 text-slate-300">{t.intro}</p></div><span className="rounded-full border border-emerald-300/20 bg-emerald-300/[.07] px-3 py-1 text-xs font-medium text-emerald-200">{locale === 'hi' ? 'तुरंत साझा' : 'Instant sharing'}</span></div>
    <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-4">
      <label className="block text-sm font-medium text-slate-200">{t.category}<select value={category} onChange={(event) => setCategory(event.target.value)} disabled={busy || disabled} className="mt-2 min-h-11 w-full rounded-xl border border-white/15 bg-[#07038D] px-3 py-2.5 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821] disabled:opacity-60">{ScamCategoryValues.map((value) => <option key={value} value={value}>{categoryNames[value][locale === 'en' ? 0 : 1]}</option>)}</select></label>
      <label className="block text-sm font-medium text-slate-200">{t.story}<textarea value={story} onChange={(event) => setStory(event.target.value)} maxLength={2000} required rows={5} disabled={busy || disabled} placeholder={t.placeholder} aria-describedby="profile-story-count profile-story-privacy" className="mt-2 w-full rounded-xl border border-white/15 bg-[#07038D]/70 px-3.5 py-3 text-sm leading-6 text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821] disabled:opacity-60" /><span id="profile-story-count" className="mt-1 block text-right text-xs tabular-nums text-slate-500">{story.length}/2000 {t.count}</span></label>
      <label className="block text-sm font-medium text-slate-200">{t.action}<textarea value={actionTaken} onChange={(event) => setActionTaken(event.target.value)} maxLength={500} rows={2} disabled={busy || disabled} placeholder={t.actionPlaceholder} className="mt-2 w-full rounded-xl border border-white/15 bg-[#07038D]/70 px-3 py-2.5 text-sm leading-6 text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821] disabled:opacity-60" /></label>
      <label className="block text-sm font-medium text-slate-200">{t.photo}<span className="mt-2 block text-xs font-normal text-slate-400">{t.photoHint}</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || disabled} onChange={(event) => chooseImage(event.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm text-slate-300 file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:font-semibold file:text-white hover:file:bg-white/15 disabled:opacity-60" /></label>
      {preview && <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/20"><Image src={preview} alt={imageAlt} width={960} height={640} unoptimized className="max-h-72 w-full object-contain" /><button type="button" onClick={() => chooseImage(null)} disabled={busy} className="absolute right-2 top-2 rounded-lg bg-[#07038D]/90 px-3 py-2 text-xs font-semibold text-white">{t.removePhoto}</button></div>}
      {image && <label className="block text-sm font-medium text-slate-200">{t.alt}<input value={imageAlt} onChange={(event) => setImageAlt(event.target.value)} maxLength={160} required disabled={busy || disabled} className="mt-2 min-h-11 w-full rounded-xl border border-white/15 bg-[#07038D]/70 px-3 py-2.5 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]" /></label>}
      <p id="profile-story-privacy" className="text-xs leading-5 text-slate-400">{t.privacy}</p>
      {!warning.clean && <p role="alert" className="text-sm text-amber-200">{t.contact}</p>}
      {notice && <p role={failed ? 'alert' : 'status'} className={`text-sm ${failed ? 'text-rose-200' : 'text-emerald-100'}`}>{notice}</p>}
      {disabled && <p className="text-sm text-amber-200">{locale === 'hi' ? 'कहानी साझा करने से पहले ईमेल सत्यापित करें।' : 'Verify your email before sharing a story.'}</p>}
      <button type="submit" disabled={busy || disabled || !story.trim() || !warning.clean || Boolean(image && !imageAlt.trim())} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#FF6821] px-5 text-sm font-bold text-[#07038D] transition hover:bg-[#ff8145] disabled:cursor-not-allowed disabled:opacity-50">{busy ? t.posting : t.submit}</button>
    </form>
  </section>
}
