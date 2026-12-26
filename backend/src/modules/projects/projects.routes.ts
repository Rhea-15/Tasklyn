import { Router } from 'express'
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

export const projectsRouter = Router()

projectsRouter.use(authenticate)

projectsRouter.get('/', asyncHandler(projectsController.listProjects))
projectsRouter.post('/', validate({ body: createProjectSchema }), asyncHandler(projectsController.createProject))
projectsRouter.post('/join', validate({ body: joinProjectSchema }), asyncHandler(projectsController.joinProject))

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

