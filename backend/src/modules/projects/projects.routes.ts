import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../../config/env.js'
import { authenticate } from '../../middleware/authenticate.js'
import { requireProjectMember } from '../../middleware/authorize.js'
import { validate } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/async-handler.js'
import * as projectsController from './projects.controller.js'
import {
  createProjectSchema,
  joinProjectSchema,
  projectParamsSchema,
  updateProjectSchema,
} from './projects.schema.js'

const joinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many join attempts. Please try again later.',
    },
  },
})

export const projectsRouter = Router()

projectsRouter.use(authenticate)

projectsRouter.get('/', asyncHandler(projectsController.listProjects))
projectsRouter.post('/', validate({ body: createProjectSchema }), asyncHandler(projectsController.createProject))
projectsRouter.post('/join', joinLimiter, validate({ body: joinProjectSchema }), asyncHandler(projectsController.joinProject))

projectsRouter.get(
  '/:projectId',
  validate({ params: projectParamsSchema }),
  requireProjectMember(),
  asyncHandler(projectsController.getProject),
)

projectsRouter.patch(
  '/:projectId',
  validate({ params: projectParamsSchema, body: updateProjectSchema }),
  requireProjectMember('OWNER'),
  asyncHandler(projectsController.updateProject),
)

projectsRouter.delete(
  '/:projectId',
  validate({ params: projectParamsSchema }),
  requireProjectMember('OWNER'),
  asyncHandler(projectsController.deleteProject),
)

projectsRouter.get(
  '/:projectId/dashboard',
  validate({ params: projectParamsSchema }),
  requireProjectMember(),
  asyncHandler(projectsController.getProjectDashboard),
)

