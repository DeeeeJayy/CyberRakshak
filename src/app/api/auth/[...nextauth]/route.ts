import { handlers } from '@/auth'
import { connection } from 'next/server'
import type { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  await connection()
  return handlers.GET(request)
}

export const POST = handlers.POST
