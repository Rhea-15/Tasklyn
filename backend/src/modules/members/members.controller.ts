import type { Request, Response } from 'express'
import { prisma } from '../../config/database.js'
import { unassignMemberIssuesTx } from '../../services/issue.service.js'
import { badRequest, conflict, notFound } from '../../utils/errors.js'

export async function listMembers(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const members = await prisma.projectMember.findMany({
    where: { projectId },
    orderBy: { joinedAt: 'asc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  })
  res.status(200).json({ members })
}

export async function addMember(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const { email, role } = req.body as { email: string; role: 'OWNER' | 'MEMBER' }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true },
  })
  if (!user) {
    throw notFound(`No registered user found with email ${email}`)
  }

  const existing = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: user.id } },
  })
  if (existing) {
    throw conflict('User is already a member of this project')
  }

  const member = await prisma.projectMember.create({
    data: { projectId, userId: user.id, role },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  })

  res.status(201).json({ member })
}

export async function updateMemberRole(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const userId = String(req.params.userId)
  const { role } = req.body as { role: 'OWNER' | 'MEMBER' }

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  })
  if (!membership) {
    throw notFound('Project member not found')
  }

  if (membership.role === 'OWNER' && role === 'MEMBER') {
    const ownerCount = await prisma.projectMember.count({
      where: { projectId, role: 'OWNER' },
    })
    if (ownerCount <= 1) {
      throw badRequest('Cannot demote the last project owner')
    }
  }

  const updated = await prisma.projectMember.update({
    where: { projectId_userId: { projectId, userId } },
    data: { role },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  })

  res.status(200).json({ member: updated })
}

export async function removeMember(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const userId = String(req.params.userId)
  const actorId = req.user!.id

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  })
  if (!membership) {
    throw notFound('Project member not found')
  }

  if (membership.role === 'OWNER') {
    const ownerCount = await prisma.projectMember.count({
      where: { projectId, role: 'OWNER' },
    })
    if (ownerCount <= 1) {
      throw badRequest('Cannot remove the last project owner')
    }
  }

  await prisma.$transaction(async (tx) => {
    await unassignMemberIssuesTx(tx, projectId, userId, actorId)
    await tx.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    })
  })

  res.status(204).send()
}
