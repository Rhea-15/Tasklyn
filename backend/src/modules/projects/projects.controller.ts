import type { Request, Response } from 'express'
import { prisma } from '../../config/database.js'
import { getFormattedIssueHistory } from '../../services/audit.service.js'
import { conflict, notFound } from '../../utils/errors.js'

const DEFAULT_LABELS = [
  { name: 'Frontend', colour: '#244d3b' },
  { name: 'Backend', colour: '#366caa' },
  { name: 'Design', colour: '#823e2d' },
  { name: 'Payments', colour: '#92651b' },
  { name: 'Accessibility', colour: '#3c795f' },
  { name: 'QA', colour: '#52645a' },
]

export async function listProjects(req: Request, res: Response) {
  const userId = req.user!.id
  const projects = await prisma.project.findMany({
    where: {
      members: {
        some: { userId },
      },
    },
    orderBy: { createdAt: 'asc' },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        orderBy: { joinedAt: 'asc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      labels: {
        orderBy: { name: 'asc' },
        select: { id: true, name: true, colour: true },
      },
      _count: {
        select: { issues: true },
      },
    },
  })

  res.status(200).json({ projects })
}

export async function createProject(req: Request, res: Response) {
  const userId = req.user!.id
  const { name, identifier, description, memberIds } = req.body as {
    name: string
    identifier: string
    description: string
    memberIds: string[]
  }

  const existing = await prisma.project.findUnique({ where: { identifier } })
  if (existing) {
    throw conflict(`Project identifier "${identifier}" is already in use`)
  }

  const uniqueOtherMembers = Array.from(new Set(memberIds)).filter((id) => id !== userId)

  const project = await prisma.$transaction(async (tx) => {
    const validUsers =
      uniqueOtherMembers.length > 0
        ? await tx.user.findMany({
            where: { id: { in: uniqueOtherMembers } },
            select: { id: true },
          })
        : []

    return tx.project.create({
      data: {
        name,
        identifier,
        description,
        ownerId: userId,
        members: {
          create: [
            { userId, role: 'OWNER' },
            ...validUsers.map((u) => ({ userId: u.id, role: 'MEMBER' as const })),
          ],
        },
        labels: {
          create: DEFAULT_LABELS,
        },
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        labels: {
          select: { id: true, name: true, colour: true },
        },
        _count: { select: { issues: true } },
      },
    })
  })

  res.status(201).json({ project })
}

export async function getProject(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        orderBy: { joinedAt: 'asc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      labels: {
        orderBy: { name: 'asc' },
        select: { id: true, name: true, colour: true },
      },
      _count: { select: { issues: true } },
    },
  })

  if (!project) {
    throw notFound('Project not found')
  }

  res.status(200).json({ project })
}

export async function updateProject(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const { name, description } = req.body as { name?: string; description?: string }

  const project = await prisma.project.update({
    where: { id: projectId },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        orderBy: { joinedAt: 'asc' },
        include: { user: { select: { id: true, name: true, email: true } } },
      },
      labels: {
        orderBy: { name: 'asc' },
        select: { id: true, name: true, colour: true },
      },
      _count: { select: { issues: true } },
    },
  })

  res.status(200).json({ project })
}

export async function deleteProject(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  await prisma.project.delete({ where: { id: projectId } })
  res.status(204).send()
}

export async function joinProject(req: Request, res: Response) {
  const userId = req.user!.id
  const { projectId: rawCode } = req.body as { projectId: string }
  const code = rawCode.trim()

  const found = await prisma.project.findFirst({
    where: {
      OR: [{ identifier: code.toUpperCase() }, { id: code }],
    },
    select: { id: true },
  })

  if (!found) {
    throw notFound(`No project found with ID "${code}"`)
  }

  const existing = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: found.id, userId } },
  })
  if (existing) {
    throw conflict('You are already a member of this project')
  }

  await prisma.projectMember.create({
    data: {
      projectId: found.id,
      userId,
      role: 'MEMBER',
    },
  })

  const project = await prisma.project.findUniqueOrThrow({
    where: { id: found.id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        orderBy: { joinedAt: 'asc' },
        include: { user: { select: { id: true, name: true, email: true } } },
      },
      labels: {
        orderBy: { name: 'asc' },
        select: { id: true, name: true, colour: true },
      },
      _count: { select: { issues: true } },
    },
  })

  res.status(201).json({ project })
}

export async function getProjectDashboard(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const userId = req.user!.id
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const [groupedCounts, addedThisWeek, myIssues, recentHistoryRaw, recentCommentsRaw] =
    await Promise.all([
      prisma.issue.groupBy({
        by: ['status'],
        where: { projectId },
        _count: { _all: true },
      }),
      prisma.issue.count({
        where: { projectId, createdAt: { gte: oneWeekAgo } },
      }),
      prisma.issue.findMany({
        where: { projectId, assigneeId: userId },
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        take: 6,
        include: {
          assignee: { select: { id: true, name: true, email: true } },
          labels: { include: { label: { select: { id: true, name: true, colour: true } } } },
        },
      }),
      prisma.issueHistory.findMany({
        where: { issue: { projectId } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 15,
        include: {
          actor: { select: { id: true, name: true, email: true } },
          issue: { select: { id: true, identifier: true, title: true } },
        },
      }),
      prisma.comment.findMany({
        where: { issue: { projectId }, deletedAt: null },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 15,
        include: {
          author: { select: { id: true, name: true, email: true } },
          issue: { select: { id: true, identifier: true, title: true } },
        },
      }),
    ])

  const counts = {
    OPEN: 0,
    IN_PROGRESS: 0,
    IN_REVIEW: 0,
    CLOSED: 0,
  }
  for (const row of groupedCounts) {
    const c = row._count as { _all?: number } | undefined
    counts[row.status] = c?._all ?? 0
  }

  const totalIssues =
    counts.OPEN + counts.IN_PROGRESS + counts.IN_REVIEW + counts.CLOSED

  // Resolve display names for any history entries
  const historyIds = recentHistoryRaw.map((h) => h.issueId)
  const uniqueIssueIds = Array.from(new Set(historyIds))
  const formattedByIssue = new Map<string, Awaited<ReturnType<typeof getFormattedIssueHistory>>>()
  await Promise.all(
    uniqueIssueIds.map(async (id) => {
      formattedByIssue.set(id, await getFormattedIssueHistory(prisma, id))
    }),
  )

  const historyEvents = recentHistoryRaw.map((h) => {
    const formatted = formattedByIssue.get(h.issueId)?.find((x) => x.id === h.id)
    return {
      id: h.id,
      kind: 'history' as const,
      actor: h.actor,
      issue: h.issue,
      field: h.field,
      oldDisplay: formatted?.oldDisplay ?? String(h.oldValue ?? 'None'),
      newDisplay: formatted?.newDisplay ?? String(h.newValue ?? 'None'),
      createdAt: h.createdAt,
    }
  })

  const commentEvents = recentCommentsRaw.map((c) => ({
    id: c.id,
    kind: 'comment' as const,
    actor: c.author,
    issue: c.issue,
    field: 'comment',
    oldDisplay: '',
    newDisplay: '',
    createdAt: c.createdAt,
  }))

  const recentActivity = [...historyEvents, ...commentEvents]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20)

  res.status(200).json({
    totalIssues,
    addedThisWeek,
    counts,
    myIssues: myIssues.map((i) => ({
      ...i,
      labels: i.labels.map((il) => il.label),
    })),
    recentActivity,
  })
}
