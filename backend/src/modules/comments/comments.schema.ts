import { z } from 'zod'

export const commentParamsSchema = z.object({
  projectId: z.string().min(1),
  issueId: z.string().min(1),
  commentId: z.string().min(1),
})

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comment cannot be empty').max(5000),
})

export const updateCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comment cannot be empty').max(5000),
})

