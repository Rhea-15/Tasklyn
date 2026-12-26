import { Router } from 'express'
import { prisma } from '../config/database.js'
import { authRouter } from '../modules/auth/auth.routes.js'
import { commentsRouter } from '../modules/comments/comments.routes.js'
import { issuesRouter } from '../modules/issues/issues.routes.js'
import { labelsRouter } from '../modules/labels/labels.routes.js'
import { membersRouter } from '../modules/members/members.routes.js'
import { notificationsRouter } from '../modules/notifications/notifications.routes.js'
import { projectsRouter } from '../modules/projects/projects.routes.js'
import { savedFiltersRouter } from '../modules/saved-filters/saved-filters.routes.js'

export const apiRouter = Router()

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() })
})

apiRouter.get('/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.status(200).json({ status: 'ready', database: 'connected' })
  } catch {
    res.status(503).json({ status: 'unavailable', database: 'disconnected' })
  }
})

apiRouter.use('/auth', authRouter)
apiRouter.use('/projects', projectsRouter)
apiRouter.use('/projects/:projectId/members', membersRouter)
apiRouter.use('/projects/:projectId/labels', labelsRouter)
apiRouter.use('/projects/:projectId/issues', issuesRouter)
apiRouter.use('/projects/:projectId/issues/:issueId/comments', commentsRouter)
apiRouter.use('/projects/:projectId/saved-filters', savedFiltersRouter)
apiRouter.use('/notifications', notificationsRouter)
