import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { formatIndiaDate } from '@/lib/utils/format'

export default async function MemberPage({ params }: { params: Promise<{ locale: string; username: string }> }) {
  const { locale, username } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  const session = await auth()
  if (!session?.user?.id) notFound()
  const member = await prisma.user.findFirst({
    where: { username: { equals: username, mode: 'insensitive' }, status: 'ACTIVE' },
    select: { id: true, username: true, title: true, createdAt: true, profile: { select: { bio: true, userType: true, preferredLanguage: true } }, posts: { where: { status: 'VISIBLE' }, orderBy: { createdAt: 'desc' }, take: 30, select: { id: true, displayName: true, category: true, where: true, story: true, actionTaken: true, imageId: true, imageAlt: true, createdAt: true } } },
  })
  if (!member) notFound()
  const hi = locale === 'hi'
  return <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
    <Link href={`/${locale}/community`} className="text-sm font-medium text-blue-200 hover:text-white">← {hi ? 'समुदाय फ़ीड' : 'Community feed'}</Link>
    <header className="glass mt-6 rounded-2xl border border-white/10 p-6 sm:p-8">
      <div className="flex items-center gap-4"><span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-blue-300/15 text-xl font-bold text-blue-100">{member.username.slice(0, 1).toUpperCase()}</span><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-200">{hi ? 'सदस्य प्रोफ़ाइल' : 'Member profile'}</p><h1 className="mt-1 text-2xl font-bold text-white">@{member.username}</h1></div></div>
      {member.profile?.userType && <p className="mt-5 text-sm text-slate-300">{member.profile.userType.replaceAll('_', ' ').toLowerCase()}</p>}
      {member.profile?.bio && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{member.profile.bio}</p>}
      <p className="mt-4 text-xs text-slate-500">{hi ? 'सदस्य बने' : 'Member since'} {formatIndiaDate(member.createdAt, locale)}</p>
    </header>
    <section className="mt-8 space-y-4" aria-labelledby="member-posts-title">
      <h2 id="member-posts-title" className="text-xl font-semibold text-white">{hi ? 'सार्वजनिक पोस्ट' : 'Public posts'} <span className="ml-2 text-sm font-normal text-slate-400">{member.posts.length}</span></h2>
      {!member.posts.length && <p className="glass rounded-xl p-6 text-sm text-slate-400">{hi ? 'इस सदस्य की अभी कोई सार्वजनिक पोस्ट नहीं है।' : 'This member has no public posts yet.'}</p>}
      {member.posts.map((post) => <article key={post.id} className="glass rounded-2xl border border-white/10 p-5 sm:p-6">
        <div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-semibold text-white">{post.displayName}</h3><p className="mt-1 text-xs text-slate-500">{post.where} · {formatIndiaDate(post.createdAt, locale)}</p></div><span className="rounded-full border border-blue-300/20 px-3 py-1 text-xs text-blue-200">{post.category.replaceAll('_', ' ')}</span></div>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-200">{post.story}</p>
        {post.imageId && <Image src={`/api/community/media/${post.imageId}`} alt={post.imageAlt || (hi ? 'सदस्य द्वारा साझा की गई तस्वीर' : 'Image shared by this member')} width={1200} height={800} unoptimized className="mt-4 max-h-[480px] w-full rounded-xl border border-white/10 bg-black/20 object-contain" loading="lazy" />}
        {post.actionTaken && <p className="mt-4 rounded-lg bg-white/[.04] p-3 text-sm text-slate-300"><strong className="text-blue-200">{hi ? 'कदम: ' : 'Action: '}</strong>{post.actionTaken}</p>}
      </article>)}
    </section>
  </main>
}
