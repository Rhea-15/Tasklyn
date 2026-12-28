import { z } from 'zod'

export const issueParamsSchema = z.object({
  projectId: z.string().min(1),
  issueId: z.string().min(1),
})

const dueDateSchema = z
  .string()
  .trim()
  .refine((val) => !val || !Number.isNaN(Date.parse(val)), 'Invalid due date')
  .nullable()
  .optional()

const DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i

const descriptionImagesSchema = z
  .record(
    z.string().min(1).max(64),
    z
      .string()
      .max(750_000, 'Each image must be 512 KB or smaller')
      .regex(DATA_IMAGE_RE, 'Only PNG, JPEG, GIF, and WebP base64 images are allowed'),
  )
  .refine((obj) => Object.keys(obj).length <= 10, {
    message: 'Maximum 10 images per issue description',
  })
  .nullable()
  .optional()

export const createIssueSchema = z.object({
  title: z.string().trim().min(1, 'Issue title is required').max(140),
  description: z.string().max(20000).optional().default(''),
  descriptionImages: descriptionImagesSchema,
  type: z.enum(['BUG', 'TASK']).optional().default('TASK'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional().default('MEDIUM'),
  assigneeId: z.string().min(1).nullable().optional(),
  labelIds: z.array(z.string().min(1)).optional().default([]),
  dueDate: dueDateSchema,
})

export const updateIssueSchema = z
  .object({
    title: z.string().trim().min(1, 'Issue title cannot be empty').max(140).optional(),
    description: z.string().max(20000).optional(),
    descriptionImages: descriptionImagesSchema,
    type: z.enum(['BUG', 'TASK']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    assigneeId: z.string().min(1).nullable().optional(),
    labelIds: z.array(z.string().min(1)).optional(),
    dueDate: dueDateSchema,
    expectedUpdatedAt: z.string().datetime().optional(),
  })
  .strict('Status cannot be updated directly via PATCH; use /transition')

export const transitionIssueSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'CLOSED']),
})

export const listIssuesQuerySchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  assigneeId: z.string().min(1).optional(),
  labelId: z.string().min(1).optional(),
  type: z.enum(['BUG', 'TASK']).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

