import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: { id: string; username: string; email: string; name: string | null; role: string; authTime: number; emailVerified: Date | null } & Omit<DefaultSession['user'], 'emailVerified'>
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    sid?: string
    role?: string
    authTime?: number
    verifiedAt?: string
  }
}
