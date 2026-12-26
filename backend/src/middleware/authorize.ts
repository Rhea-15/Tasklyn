import type { ProjectRole } from '@prisma/client'
import type { NextFunction, Request, Response } from 'express'
import { prisma } from '../config/database.js'
import { forbidden, notFound, unauthorized } from '../utils/errors.js'

export function requireProjectMember(requiredRole?: ProjectRole) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw unauthorized('Authentication required')
      }

      const projectId = String(req.params.projectId || '')
      if (!projectId) {
        throw notFound('Project ID is required')
      }

      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { id: true },
      })

      if (!project) {
        throw notFound('Project not found')
      }

      const membership = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId: req.user.id,
          },
        },
      })

      if (!membership) {
        throw forbidden('You are not a member of this project')
      }

      if (requiredRole === 'OWNER' && membership.role !== 'OWNER') {
        throw forbidden('Only project owners can perform this action')
      }

      req.projectMembership = membership
      next()
    } catch (err) {
      next(err)
    }
  }
}
