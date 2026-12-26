import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { prisma } from '../../config/database.js'
import { authenticate } from '../../middleware/authenticate.js'
import { requireProjectMember } from '../../middleware/authorize.js'
import { validate } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { notFound } from '../../utils/errors.js'
import { projectParamsSchema } from '../projects/projects.schema.js'

const filterParamsSchema = z.object({
  projectId: z.string().min(1),
  filterId: z.string().min(1),
})

const filterPayloadSchema = z.object({
  query: z.string().optional().default(''),
  status: z.string().optional().default(''),
  priority: z.string().optional().default(''),
  assignee: z.string().optional().default(''),
  label: z.string().optional().default(''),
  type: z.string().optional().default(''),
})

const createSavedFilterSchema = z.object({
  name: z.string().trim().min(1, 'Filter name is required').max(80),
  filters: filterPayloadSchema,
})

const updateSavedFilterSchema = z
  .object({
    name: z.string().trim().min(1, 'Filter name cannot be empty').max(80).optional(),
    filters: filterPayloadSchema.optional(),
  })
  .refine((d) => d.name !== undefined || d.filters !== undefined, {
    message: 'Provide name or filters to update',
  })

export const savedFiltersRouter = Router({ mergeParams: true })

savedFiltersRouter.use(authenticate)

savedFiltersRouter.get(
  '/',
  validate({ params: projectParamsSchema }),
  requireProjectMember(),
  asyncHandler(async (req: Request, res: Response) => {
    const savedFilters = await prisma.savedFilter.findMany({
      where: {
        projectId: String(req.params.projectId),
        userId: req.user!.id,
      },
      orderBy: { createdAt: 'asc' },
    })
    res.status(200).json({ savedFilters })
  }),
)

savedFiltersRouter.post(
  '/',
  validate({ params: projectParamsSchema, body: createSavedFilterSchema }),
  requireProjectMember(),
  asyncHandler(async (req: Request, res: Response) => {
    const { name, filters } = req.body as z.infer<typeof createSavedFilterSchema>
    const savedFilter = await prisma.savedFilter.create({
      data: {
        projectId: String(req.params.projectId),
        userId: req.user!.id,
        name,
        filters,
      },
    })
    res.status(201).json({ savedFilter })
  }),
)

savedFiltersRouter.patch(
  '/:filterId',
  validate({ params: filterParamsSchema, body: updateSavedFilterSchema }),
  requireProjectMember(),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.savedFilter.findFirst({
      where: {
        id: String(req.params.filterId),
        projectId: String(req.params.projectId),
        userId: req.user!.id,
      },
    })
    if (!existing) {
      throw notFound('Saved filter not found')
    }

    const { name, filters } = req.body as z.infer<typeof updateSavedFilterSchema>
    const savedFilter = await prisma.savedFilter.update({
      where: { id: existing.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(filters !== undefined ? { filters } : {}),
      },
    })
    res.status(200).json({ savedFilter })
  }),
)

savedFiltersRouter.delete(
  '/:filterId',
  validate({ params: filterParamsSchema }),
  requireProjectMember(),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.savedFilter.findFirst({
      where: {
        id: String(req.params.filterId),
        projectId: String(req.params.projectId),
        userId: req.user!.id,
      },
    })
    if (!existing) {
      throw notFound('Saved filter not found')
    }

    await prisma.savedFilter.delete({ where: { id: existing.id } })
    res.status(204).send()
  }),
)
