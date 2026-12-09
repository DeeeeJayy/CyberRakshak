import { auth } from '@/auth'
import { prisma } from '@/lib/db/prisma'
import { connection } from 'next/server'

export async function GET(request: Request) {
  await connection()
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Sign in required.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })

  const encoder = new TextEncoder()
  let lastVersion = ''
  let shutdown = () => {}
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false
      let timeout: ReturnType<typeof setTimeout> | undefined
      const send = (value: string) => {
        if (!closed) controller.enqueue(encoder.encode(value))
      }
      const heartbeat: ReturnType<typeof setInterval> = setInterval(() => send(': keep-alive\n\n'), 25_000)
      const close = () => {
        if (closed) return
        closed = true
        if (timeout) clearTimeout(timeout)
        clearInterval(heartbeat)
        request.signal.removeEventListener('abort', close)
        try { controller.close() } catch { /* Stream already closed. */ }
      }
      shutdown = close
      request.signal.addEventListener('abort', close, { once: true })
      send('retry: 10000\n: connected\n\n')
      const poll = async () => {
        if (closed) return
        try {
          const stats = await prisma.platformStats.findUnique({ where: { id: 1 }, select: { lastUpdatedAt: true } })
          const version = stats?.lastUpdatedAt.toISOString() ?? ''
          if (lastVersion && version !== lastVersion) send(`event: community-update\ndata: {"changed":true}\n\n`)
          lastVersion = version
        } catch (error) {
          console.error('[community/stream] Update check failed', error)
        }
        // Avoid a 5-second database poll per open client. Jitter spreads load
        // across instances while keeping the feed responsive within ~30-40s.
        if (!closed) timeout = setTimeout(() => { void poll() }, 30_000 + Math.floor(Math.random() * 10_000))
      }
      void poll()
    },
    cancel() {
      shutdown()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'private, no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
