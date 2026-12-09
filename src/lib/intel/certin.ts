import { cacheLife } from 'next/cache'
import { connection } from 'next/server'

export type CertInStatus = { checkedAt: string; available: boolean; stale: boolean }

export async function getCertInStatus(): Promise<CertInStatus> {
  await connection()
  const status = await getCachedCertInStatus()
  return { ...status, stale: !status.available || Date.now() - new Date(status.checkedAt).getTime() > 24 * 60 * 60 * 1000 }
}

async function getCachedCertInStatus(): Promise<CertInStatus> {
  'use cache'
  cacheLife('hours')
  const urls = [
    'https://www.cert-in.org.in/s2cMainServlet?pageid=PUBWEL03',
    'https://www.cert-in.org.in/s2cMainServlet?pageid=PUBADVLIST02',
  ]
  const responses = await Promise.all(urls.map(async (url) => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8_000) })
      return response.ok
    } catch {
      return false
    }
  }))
  return { checkedAt: new Date().toISOString(), available: responses.every(Boolean), stale: false }
}
