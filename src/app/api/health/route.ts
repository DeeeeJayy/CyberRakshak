import { connection } from 'next/server'
import { prisma } from '@/lib/db/prisma'

/** Minimal readiness probe; does not expose connection details or configuration. */
export async function GET() {
  await connection()
  try {
    await prisma.$queryRaw`SELECT 1`
    return Response.json({ status: 'ok', database: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    console.error('[health] Readiness check failed.')
    return Response.json({ status: 'unavailable', database: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
