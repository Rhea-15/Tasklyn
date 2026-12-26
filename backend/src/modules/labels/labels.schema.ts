import { z } from 'zod'

export const labelParamsSchema = z.object({
  projectId: z.string().min(1),
  labelId: z.string().min(1),
})

export const createLabelSchema = z.object({
  name: z.string().trim().min(1, 'Label name is required').max(40),
  colour: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Colour must be a 6-digit hex code')
    .optional()
    .default('#244d3b'),
})

