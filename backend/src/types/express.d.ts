import type { ProjectMember } from '@prisma/client'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: 'MEMBER' | 'ADMIN'
  createdAt: Date
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
      projectMembership?: ProjectMember
    }
  }
}

