import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { requireProjectMember } from '../../middleware/authorize.js'
import { validate } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { projectParamsSchema } from '../projects/projects.schema.js'
import * as membersController from './members.controller.js'
import {
  addMemberSchema,
  memberParamsSchema,
  updateMemberRoleSchema,
} from './members.schema.js'

export const membersRouter = Router({ mergeParams: true })

membersRouter.use(authenticate)

membersRouter.get(
  '/',
  validate({ params: projectParamsSchema }),
  requireProjectMember(),
  asyncHandler(membersController.listMembers),
)

membersRouter.post(
  '/',
  validate({ params: projectParamsSchema, body: addMemberSchema }),
  requireProjectMember('OWNER'),
  asyncHandler(membersController.addMember),
)

membersRouter.patch(
  '/:userId',
  validate({ params: memberParamsSchema, body: updateMemberRoleSchema }),
  requireProjectMember('OWNER'),
  asyncHandler(membersController.updateMemberRole),
)

membersRouter.delete(
  '/:userId',
  validate({ params: memberParamsSchema }),
  requireProjectMember('OWNER'),
  asyncHandler(membersController.removeMember),
)

