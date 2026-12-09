import { auth } from '@/auth'
import { AccountFrame } from '@/components/auth/account-frame'
import { Suspense } from 'react'
import { LoadingPage } from '@/components/shared/loading-chakra'

export default function PublicLayout({ children, params }: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  return <Suspense fallback={<LoadingPage label="Loading CyberRakshak…" />}><AuthenticatedPublicShell params={params}>{children}</AuthenticatedPublicShell></Suspense>
}

async function AuthenticatedPublicShell({ children, params }: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const [{ locale }, session] = await Promise.all([params, auth()])
  if (!session?.user?.id) return children
  return <AccountFrame locale={locale} username={session.user.username} email={session.user.email ?? ''} role={session.user.role}>{children}</AccountFrame>
}
