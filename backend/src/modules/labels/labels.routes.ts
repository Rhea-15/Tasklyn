import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { requireProjectMember } from '../../middleware/authorize.js'
import { validate } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { projectParamsSchema } from '../projects/projects.schema.js'
import * as labelsController from './labels.controller.js'
import { createLabelSchema, labelParamsSchema } from './labels.schema.js'

export const labelsRouter = Router({ mergeParams: true })

labelsRouter.use(authenticate)

labelsRouter.get(
  '/',
  validate({ params: projectParamsSchema }),
  requireProjectMember(),
  asyncHandler(labelsController.listLabels),
)

labelsRouter.post(
  '/',
  validate({ params: projectParamsSchema, body: createLabelSchema }),
  requireProjectMember('OWNER'),
  asyncHandler(labelsController.createLabel),
)

labelsRouter.delete(
  '/:labelId',
  validate({ params: labelParamsSchema }),
  requireProjectMember('OWNER'),
  asyncHandler(labelsController.deleteLabel),
)

