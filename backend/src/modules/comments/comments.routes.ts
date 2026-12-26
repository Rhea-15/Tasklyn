import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { requireProjectMember } from '../../middleware/authorize.js'
import { validate } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { issueParamsSchema } from '../issues/issues.schema.js'
import * as commentsController from './comments.controller.js'
import {
  commentParamsSchema,
  createCommentSchema,
  updateCommentSchema,
} from './comments.schema.js'

export const commentsRouter = Router({ mergeParams: true })

commentsRouter.use(authenticate)

commentsRouter.get(
  '/',
  validate({ params: issueParamsSchema }),
  requireProjectMember(),
  asyncHandler(commentsController.listComments),
)

commentsRouter.post(
  '/',
  validate({ params: issueParamsSchema, body: createCommentSchema }),
  requireProjectMember(),
  asyncHandler(commentsController.createComment),
)

commentsRouter.patch(
  '/:commentId',
  validate({ params: commentParamsSchema, body: updateCommentSchema }),
  requireProjectMember(),
  asyncHandler(commentsController.updateComment),
)

commentsRouter.delete(
  '/:commentId',
  validate({ params: commentParamsSchema }),
  requireProjectMember(),
  asyncHandler(commentsController.deleteComment),
)

