import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError, readJsonBody, sameOrigin } from '@/lib/auth/http'
import { ScamCategoryValues } from '@/lib/validation/schemas/community'
import { requireVerifiedEmail } from '@/lib/auth/verified'

export async function POST(request: NextRequest) {
  return updateTopic(request, true)
}

export async function DELETE(request: NextRequest) {
  return updateTopic(request, false)
}

async function updateTopic(request: NextRequest, shouldFollow: boolean) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    if (!userId) return authError('Sign in to follow community topics.', 401)
    if (shouldFollow) {
      const verificationError = requireVerifiedEmail(session)
      if (verificationError) return verificationError
    }
    if (!sameOrigin(request)) return authError('Request could not be verified.', 403)
    const body = await readJsonBody(request)
    const category = typeof body === 'object' && body !== null && 'category' in body && typeof body.category === 'string' ? body.category : ''
    if (!ScamCategoryValues.includes(category as typeof ScamCategoryValues[number])) return authError('Choose a supported topic.')

    if (shouldFollow) {
      await prisma.topicFollow.upsert({
        where: { userId_category: { userId, category: category as typeof ScamCategoryValues[number] } },
        create: { userId, category: category as typeof ScamCategoryValues[number] },
        update: {},
      })
    } else {
      await prisma.topicFollow.deleteMany({ where: { userId, category: category as typeof ScamCategoryValues[number] } })
    }
    return NextResponse.json({ followed: shouldFollow, category }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[community/topics] Topic follow update failed', error)
    return authError('Unable to update followed topics right now.', 503)
  }
}
