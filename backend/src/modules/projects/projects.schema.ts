import { z } from 'zod'

export const projectParamsSchema = z.object({
  projectId: z.string().min(1),
})

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(70),
  identifier: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z][A-Z0-9]{1,5}$/,
      'Identifier must be 2-6 uppercase letters/numbers starting with a letter',
    ),
  description: z.string().trim().max(220).optional().default(''),
  memberIds: z.array(z.string().min(1)).optional().default([]),
})

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1, 'Project name cannot be empty').max(70).optional(),
    description: z.string().trim().max(220).optional(),
  })
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: 'At least one field must be provided',
  })

export const joinProjectSchema = z.object({
  projectId: z.string().trim().min(1, 'Project ID is required').max(64),
})

