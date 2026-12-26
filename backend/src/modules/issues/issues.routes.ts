import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { requireProjectMember } from '../../middleware/authorize.js'
import { validate } from '../../middleware/validate.js'
import { asyncHandler } from '../../utils/async-handler.js'
import { projectParamsSchema } from '../projects/projects.schema.js'
import * as historyController from '../history/history.controller.js'
import * as issuesController from './issues.controller.js'
import {
  createIssueSchema,
  issueParamsSchema,
  listIssuesQuerySchema,
  transitionIssueSchema,
  updateIssueSchema,
} from './issues.schema.js'

export const issuesRouter = Router({ mergeParams: true })

issuesRouter.use(authenticate)

issuesRouter.get(
  '/',
  validate({ params: projectParamsSchema, query: listIssuesQuerySchema }),
  requireProjectMember(),
  asyncHandler(issuesController.listIssues),
)

issuesRouter.post(
  '/',
  validate({ params: projectParamsSchema, body: createIssueSchema }),
  requireProjectMember(),
  asyncHandler(issuesController.createIssue),
)

issuesRouter.get(
  '/:issueId',
  validate({ params: issueParamsSchema }),
  requireProjectMember(),
  asyncHandler(issuesController.getIssue),
)

issuesRouter.patch(
  '/:issueId',
  validate({ params: issueParamsSchema, body: updateIssueSchema }),
  requireProjectMember(),
  asyncHandler(issuesController.updateIssue),
)

issuesRouter.post(
  '/:issueId/transition',
  validate({ params: issueParamsSchema, body: transitionIssueSchema }),
  requireProjectMember(),
  asyncHandler(issuesController.transitionIssue),
)

issuesRouter.delete(
  '/:issueId',
  validate({ params: issueParamsSchema }),
  requireProjectMember(),
  asyncHandler(issuesController.deleteIssue),
)

issuesRouter.get(
  '/:issueId/history',
  validate({ params: issueParamsSchema }),
  requireProjectMember(),
  asyncHandler(historyController.getIssueHistory),
)

