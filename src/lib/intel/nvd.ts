import { cacheLife } from 'next/cache'
import { connection } from 'next/server'

export type RecentCve = {
  id: string
  publishedAt: string
  description: string
  score: number | null
  severity: string | null
}
export type RecentCveFeed = { items: RecentCve[]; checkedAt: string; available: boolean; stale: boolean }

type NvdMetric = { cvssData?: { baseScore?: number; baseSeverity?: string } }
type NvdCve = {
  id?: string
  published?: string
  descriptions?: { lang: string; value: string }[]
  metrics?: {
    cvssMetricV40?: NvdMetric[]
    cvssMetricV31?: NvdMetric[]
    cvssMetricV30?: NvdMetric[]
    cvssMetricV2?: NvdMetric[]
  }
}

type NvdResponse = { vulnerabilities?: { cve?: NvdCve }[] }

/** Fetch a small, recent NVD slice; cache keys roll every 15 minutes. */
export async function getRecentCves(): Promise<RecentCveFeed> {
  // The rolling query window depends on wall-clock time. Defer it until a
  // request is being rendered instead of evaluating Date.now() at build time.
  await connection()
  const interval = 15 * 60 * 1000
  const end = Math.floor(Date.now() / interval) * interval
  const endDate = new Date(end).toISOString()
  const startDate = new Date(end - 7 * 24 * 60 * 60 * 1000).toISOString()
  const feed = await getCachedRecentCves(startDate, endDate)
  return { ...feed, stale: !feed.available || Date.now() - new Date(feed.checkedAt).getTime() > 30 * 60 * 1000 }
}

async function getCachedRecentCves(startDate: string, endDate: string): Promise<RecentCveFeed> {
  'use cache'
  cacheLife('minutes')

  const url = new URL('https://services.nvd.nist.gov/rest/json/cves/2.0')
  url.searchParams.set('pubStartDate', startDate)
  url.searchParams.set('pubEndDate', endDate)
  url.searchParams.set('resultsPerPage', '8')

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`NVD returned ${response.status}`)
    const payload = await response.json() as NvdResponse
    const items = (payload.vulnerabilities ?? []).flatMap(({ cve }) => {
      if (!cve?.id || !cve.published) return []
      const metric = cve.metrics?.cvssMetricV40?.[0]
        ?? cve.metrics?.cvssMetricV31?.[0]
        ?? cve.metrics?.cvssMetricV30?.[0]
        ?? cve.metrics?.cvssMetricV2?.[0]
      return [{
        id: cve.id,
        publishedAt: cve.published,
        description: cve.descriptions?.find((item) => item.lang === 'en')?.value ?? 'No English description is available in the NVD record.',
        score: typeof metric?.cvssData?.baseScore === 'number' ? metric.cvssData.baseScore : null,
        severity: metric?.cvssData?.baseSeverity ?? null,
      }]
    })
    return { items, checkedAt: new Date().toISOString(), available: true, stale: false }
  } catch (error) {
    console.error('[intel/nvd] Unable to load recent CVEs', error)
    return { items: [], checkedAt: new Date().toISOString(), available: false, stale: true }
  }
}
