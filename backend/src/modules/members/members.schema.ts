import { z } from 'zod'

export const memberParamsSchema = z.object({
  projectId: z.string().min(1),
  userId: z.string().min(1),
})

export const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  role: z.enum(['OWNER', 'MEMBER']).optional().default('MEMBER'),
})

export const updateMemberRoleSchema = z.object({
  role: z.enum(['OWNER', 'MEMBER']),
})

