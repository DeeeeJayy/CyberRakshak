import { getPageMetadata } from '@/lib/seo'
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return getPageMetadata(locale, 'community')
}

import { notFound } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { CommunityExperience } from '@/components/community/community-experience'

export default async function CommunityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (locale !== 'en' && locale !== 'hi') notFound()
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) notFound()
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      username: true,
      emailVerified: true,
      actionCount: true,
      streak: true,
      profile: { select: { bio: true } },
    },
  })
  if (!user) notFound()
  return <CommunityExperience locale={locale} viewer={{
    username: user.username,
    emailVerified: Boolean(user.emailVerified),
    actionCount: user.actionCount,
    streak: user.streak,
    bio: user.profile?.bio ?? null,
  }} />
}
