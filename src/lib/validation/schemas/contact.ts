import * as z from 'zod'

export const contactRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).optional().default(''),
  topic: z.string().trim().min(2).max(80),
  message: z.string().trim().min(20).max(3000),
}).strip()

export const contactRequestUpdateSchema = z.object({
  requestId: z.string().min(8).max(64),
  status: z.enum(['CONTACTED', 'RESOLVED']),
}).strip()
