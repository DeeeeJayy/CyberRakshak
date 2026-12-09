import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import argon2 from 'argon2'
import { prisma } from '@/lib/db/prisma'
import { loginSchema } from '@/lib/validation/schemas/auth'
import { checkNamedRateLimit } from '@/lib/rate-limit'
import { auditLog } from '@/lib/security/audit'
import { hashIdentifier } from '@/lib/auth/tokens'
import { getClientIp } from '@/lib/auth/ip'

const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60
const SESSION_REFRESH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

const dummyHash = argon2.hash('CyberRakshak-invalid-login-dummy-password', {
  type: argon2.argon2id,
})

const googleProviders = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  ? [Google({ clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET })]
  : []

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Container/reverse-proxy deployments explicitly opt in via AUTH_TRUST_HOST.
  // Host validation must be handled by the trusted proxy or deployment edge.
  trustHost: process.env.NODE_ENV !== 'production' || process.env.AUTH_TRUST_HOST === 'true',
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt', maxAge: SESSION_MAX_AGE_SECONDS },
  cookies: {
    sessionToken: {
      name: process.env.NODE_ENV === 'production' ? '__Secure-authjs.session-token' : 'authjs.session-token',
      options: { httpOnly: true, sameSite: 'strict', path: '/', secure: process.env.NODE_ENV === 'production' },
    },
  },
  pages: { signIn: '/en/login' },
  providers: [
    ...googleProviders,
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const ip = getClientIp(request)
        const emailKey = parsed.data.email
        const [ipLimit, userLimit] = await Promise.all([
          checkNamedRateLimit('loginIp', `login:ip:${hashIdentifier(ip)}`),
          checkNamedRateLimit('loginUser', `login:user:${hashIdentifier(emailKey)}`),
        ])
        if (!ipLimit.allowed || !userLimit.allowed) return null

        const user = await prisma.user.findUnique({ where: { email: emailKey } })
        const hash = user?.passwordHash ?? await dummyHash
        const valid = await argon2.verify(hash, parsed.data.password).catch(() => false)

        if (!user || !valid || user.status !== 'ACTIVE' || user.deletedAt) {
          await auditLog({ action: 'USER_LOGIN_FAILED', resource: 'user', ipHash: ip })
          return null
        }

        await auditLog({ actorId: user.id, action: 'USER_LOGIN', resource: 'user', ipHash: ip })
        return { id: user.id, name: user.username, email: user.email, role: user.role }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true

      const email = user.email?.trim().toLowerCase()
      const googleProfile = profile as { email_verified?: boolean } | undefined
      if (!email || googleProfile?.email_verified !== true) return false

      try {
        const providerAccountId = account.providerAccountId
        const linkedAccount = await prisma.account.findUnique({
          where: { provider_providerAccountId: { provider: 'google', providerAccountId } },
          select: { userId: true },
        })
        const dbUser = linkedAccount
          ? await prisma.user.findUnique({ where: { id: linkedAccount.userId } })
          : await prisma.user.findUnique({ where: { email } })

        if (!dbUser || dbUser.status !== 'ACTIVE' || dbUser.deletedAt || dbUser.email.toLowerCase() !== email) return false

        await prisma.$transaction(async (tx) => {
          const existing = await tx.account.findUnique({
            where: { provider_providerAccountId: { provider: 'google', providerAccountId } },
            select: { userId: true },
          })
          if (existing && existing.userId !== dbUser.id) throw new Error('Google account is already linked to a different user.')
          if (!existing) await tx.account.create({
            data: { userId: dbUser.id, type: 'oauth', provider: 'google', providerAccountId },
          })
          if (!dbUser.emailVerified) await tx.user.update({ where: { id: dbUser.id }, data: { emailVerified: new Date() } })
        })
        await auditLog({ actorId: dbUser.id, action: 'GOOGLE_ACCOUNT_LINKED', resource: 'account', metadata: { provider: 'google' } })
        return true
      } catch {
        return false
      }
    },
    async jwt({ token, user, account }) {
      if (user?.id) {
        token.authTime = Date.now()
        let userId = user.id
        if (account?.provider === 'google') {
          const linkedAccount = await prisma.account.findUnique({
            where: { provider_providerAccountId: { provider: 'google', providerAccountId: account.providerAccountId } },
            select: { userId: true },
          })
          if (!linkedAccount) return {}
          userId = linkedAccount.userId
        }
        const dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, username: true, email: true, emailVerified: true, role: true, status: true, deletedAt: true } })
        if (!dbUser || dbUser.status !== 'ACTIVE' || dbUser.deletedAt) return {}
        const sessionId = crypto.randomUUID()
        await prisma.session.create({
          data: { sessionToken: sessionId, userId: dbUser.id, expires: new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000) },
        })
        token.sub = dbUser.id
        token.name = dbUser.username
        token.email = dbUser.email
        token.verifiedAt = dbUser.emailVerified?.toISOString()
        token.sid = sessionId
        token.role = dbUser.role
      } else if (token.sid && token.sub) {
        const record = await prisma.session.findUnique({
          where: { sessionToken: String(token.sid) },
          include: { user: { select: { role: true, status: true, deletedAt: true, emailVerified: true } } },
        })
        const now = new Date()
        if (!record || record.expires <= now || record.user.status !== 'ACTIVE' || record.user.deletedAt) return {}
        // Auth.js refreshes the JWT expiry as the session is read. Keep the
        // revocation row's expiry rolling too, or active users are logged out
        // 30 days after their first sign-in despite using the app.
        if (record.expires.getTime() - now.getTime() < SESSION_REFRESH_WINDOW_MS) {
          const refreshed = await prisma.session.updateMany({
            where: { id: record.id, expires: { gt: now } },
            data: { expires: new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000) },
          })
          if (refreshed.count !== 1) return {}
        }
        token.role = record.user.role
        token.verifiedAt = record.user.emailVerified?.toISOString()
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token.sub && token.sid) {
        session.user.id = token.sub
        session.user.username = String(token.name ?? 'member')
        session.user.email = typeof token.email === 'string' ? token.email : ''
        session.user.name = typeof token.name === 'string' ? token.name : null
        session.user.role = String(token.role ?? 'USER')
        session.user.authTime = Number(token.authTime ?? 0)
        session.user.emailVerified = typeof token.verifiedAt === 'string' ? new Date(token.verifiedAt) : null
      }
      return session
    },
  },
  events: {
    async signOut(message) {
      if ('token' in message && message.token?.sid) {
        await prisma.session.deleteMany({ where: { sessionToken: String(message.token.sid) } })
      }
    },
  },
})
