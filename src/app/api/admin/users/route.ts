import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { authError } from '@/lib/auth/http'
import { connection } from 'next/server'

export async function GET() {
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) return authError('Sign in required.', 401)
    if (session.user.role !== 'ADMIN') return authError('Administrator access required.', 403)
    const users = await prisma.user.findMany({
      where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 100,
      select: { id: true, username: true, email: true, role: true, status: true, emailVerified: true, createdAt: true },
    })
    return NextResponse.json({ users }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[admin/users] User list request failed', error)
    return authError('Unable to load users.', 503)
  }
}
