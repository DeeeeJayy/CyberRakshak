import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { AccountFrame } from '@/components/auth/account-frame'
import { Suspense } from 'react'
import { LoadingPage } from '@/components/shared/loading-chakra'

export default async function DashboardLayout({
  children, params,
}: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  return <Suspense fallback={<LoadingPage label="Loading your account…" />}><AuthenticatedShell params={params}>{children}</AuthenticatedShell></Suspense>
}

async function AuthenticatedShell({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const [{ locale }, session] = await Promise.all([params, auth()])
  if (!session?.user?.id) redirect(`/${locale}/login`)
  return <AccountFrame locale={locale} username={session.user.username} email={session.user.email ?? ''} role={session.user.role}>{children}</AccountFrame>
}
