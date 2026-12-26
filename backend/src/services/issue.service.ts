import type { IssuePriority, IssueStatus, IssueType, Prisma } from '@prisma/client'
import { prisma } from '../config/database.js'
import { badRequest, conflict, forbidden, notFound } from '../utils/errors.js'
import { getFormattedIssueHistory, recordIssueHistory, type HistoryChangeInput } from './audit.service.js'
import { createNotificationsTx } from './notification.service.js'
import { validateStatusTransition } from './workflow.service.js'

const issueInclude = {
  assignee: { select: { id: true, name: true, email: true } },
  createdBy: { select: { id: true, name: true, email: true } },
  labels: {
    include: {
      label: { select: { id: true, name: true, colour: true } },
    },
  },
} satisfies Prisma.IssueInclude

function formatIssue(issue: Prisma.IssueGetPayload<{ include: typeof issueInclude }>) {
  return {
    id: issue.id,
    projectId: issue.projectId,
    identifier: issue.identifier,
    title: issue.title,
    description: issue.description,
    descriptionImages: issue.descriptionImages ?? undefined,
    type: issue.type,
    status: issue.status,
    priority: issue.priority,
    assigneeId: issue.assigneeId,
    assignee: issue.assignee,
    createdById: issue.createdById,
    createdBy: issue.createdBy,
    labels: issue.labels.map((il) => il.label),
    dueDate: issue.dueDate,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  }
}

async function validateAssigneeInProject(
  tx: Prisma.TransactionClient,
  projectId: string,
  assigneeId: string | null | undefined,
) {
  if (!assigneeId) return
  const membership = await tx.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: assigneeId } },
  })
  if (!membership) {
    throw badRequest('Assignee must be a member of this project')
  }
}

async function validateLabelsInProject(
  tx: Prisma.TransactionClient,
  projectId: string,
  labelIds: string[] | undefined,
): Promise<string[]> {
  if (!labelIds || labelIds.length === 0) return []
  const uniqueIds = Array.from(new Set(labelIds))
  const found = await tx.label.findMany({
    where: { projectId, id: { in: uniqueIds } },
    select: { id: true },
  })
  if (found.length !== uniqueIds.length) {
    throw badRequest('All labels must belong to this project')
  }
  return uniqueIds
}

export interface CreateIssueInput {
  projectId: string
  actorId: string
  title: string
  description?: string
  descriptionImages?: Record<string, string>
  type: IssueType
  priority: IssuePriority
  assigneeId?: string | null
  labelIds?: string[]
  dueDate?: Date | null
}

export async function createIssue(input: CreateIssueInput) {
  return prisma.$transaction(async (tx) => {
    await validateAssigneeInProject(tx, input.projectId, input.assigneeId)
    const validLabelIds = await validateLabelsInProject(tx, input.projectId, input.labelIds)

    const updatedProject = await tx.project.update({
      where: { id: input.projectId },
      data: { nextIssueNumber: { increment: 1 } },
      select: { identifier: true, nextIssueNumber: true },
    })

    const identifier = `${updatedProject.identifier}-${updatedProject.nextIssueNumber}`

    const issue = await tx.issue.create({
      data: {
        projectId: input.projectId,
        identifier,
        title: input.title,
        description: input.description ?? '',
        descriptionImages: input.descriptionImages ?? undefined,
        type: input.type,
        status: 'OPEN',
        priority: input.priority,
        assigneeId: input.assigneeId ?? null,
        createdById: input.actorId,
        dueDate: input.dueDate ?? null,
        labels: validLabelIds.length
          ? {
              create: validLabelIds.map((labelId) => ({ labelId })),
            }
          : undefined,
      },
      include: issueInclude,
    })

    if (input.assigneeId && input.assigneeId !== input.actorId) {
      const actor = await tx.user.findUnique({
        where: { id: input.actorId },
        select: { name: true },
      })
      await createNotificationsTx(tx, {
        recipientIds: [input.assigneeId],
        actorId: input.actorId,
        issueId: issue.id,
        type: 'ASSIGNMENT',
        message: `${actor?.name ?? 'A teammate'} assigned ${issue.identifier}: ${issue.title} to you.`,
      })
    }

    return formatIssue(issue)
  })
}

export interface UpdateIssueInput {
  projectId: string
  issueId: string
  actorId: string
  title?: string
  description?: string
  descriptionImages?: Record<string, string> | null
  type?: IssueType
  priority?: IssuePriority
  assigneeId?: string | null
  labelIds?: string[]
  dueDate?: Date | null
  expectedUpdatedAt?: string
}

export async function updateIssue(input: UpdateIssueInput) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.issue.findFirst({
      where: { id: input.issueId, projectId: input.projectId },
      include: {
        labels: { select: { labelId: true }, orderBy: { labelId: 'asc' } },
      },
    })

    if (!existing) {
      throw notFound('Issue not found in this project')
    }

    if (
      input.expectedUpdatedAt &&
      existing.updatedAt.toISOString() !== input.expectedUpdatedAt
    ) {
      throw conflict(
        'This issue was modified by another teammate. Please refresh to see the latest changes before saving.',
      )
    }

    if (input.assigneeId !== undefined) {
      await validateAssigneeInProject(tx, input.projectId, input.assigneeId)
    }

    let nextLabelIds: string[] | undefined
    if (input.labelIds !== undefined) {
      nextLabelIds = (await validateLabelsInProject(tx, input.projectId, input.labelIds)).sort()
    }

    const oldLabelIds = existing.labels.map((l) => l.labelId).sort()
    const changes: HistoryChangeInput[] = []

    if (input.title !== undefined) {
      changes.push({ field: 'title', oldValue: existing.title, newValue: input.title })
    }
    if (input.description !== undefined) {
      changes.push({ field: 'description', oldValue: existing.description, newValue: input.description })
    }
    if (input.type !== undefined) {
      changes.push({ field: 'type', oldValue: existing.type, newValue: input.type })
    }
    if (input.priority !== undefined) {
      changes.push({ field: 'priority', oldValue: existing.priority, newValue: input.priority })
    }
    if (input.assigneeId !== undefined) {
      changes.push({
        field: 'assignee',
        oldValue: existing.assigneeId,
        newValue: input.assigneeId,
      })
    }
    if (nextLabelIds !== undefined) {
      changes.push({ field: 'labels', oldValue: oldLabelIds, newValue: nextLabelIds })
    }
    if (input.dueDate !== undefined) {
      changes.push({
        field: 'dueDate',
        oldValue: existing.dueDate ? existing.dueDate.toISOString().slice(0, 10) : null,
        newValue: input.dueDate ? input.dueDate.toISOString().slice(0, 10) : null,
      })
    }

    if (nextLabelIds !== undefined) {
      await tx.issueLabel.deleteMany({ where: { issueId: existing.id } })
      if (nextLabelIds.length > 0) {
        await tx.issueLabel.createMany({
          data: nextLabelIds.map((labelId) => ({ issueId: existing.id, labelId })),
        })
      }
    }

    const updated = await tx.issue.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.descriptionImages !== undefined
          ? {
              descriptionImages:
                input.descriptionImages === null ? undefined : input.descriptionImages,
            }
          : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
        ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
      },
      include: issueInclude,
    })

    await recordIssueHistory(tx, existing.id, input.actorId, changes)

    if (
      input.assigneeId &&
      input.assigneeId !== existing.assigneeId &&
      input.assigneeId !== input.actorId
    ) {
      const actor = await tx.user.findUnique({
        where: { id: input.actorId },
        select: { name: true },
      })
      await createNotificationsTx(tx, {
        recipientIds: [input.assigneeId],
        actorId: input.actorId,
        issueId: existing.id,
        type: 'ASSIGNMENT',
        message: `${actor?.name ?? 'A teammate'} assigned ${existing.identifier}: ${updated.title} to you.`,
      })
    }

    const history = await getFormattedIssueHistory(tx, existing.id)
    return { issue: formatIssue(updated), history }
  })
}

export async function transitionIssueStatus(
  projectId: string,
  issueId: string,
  actorId: string,
  requestedStatus: IssueStatus,
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.issue.findFirst({
      where: { id: issueId, projectId },
    })

    if (!existing) {
      throw notFound('Issue not found in this project')
    }

    validateStatusTransition(existing.status, requestedStatus)

    // Optimistic concurrency guard: only update if status hasn't changed concurrently
    const guard = await tx.issue.updateMany({
      where: { id: existing.id, status: existing.status },
      data: { status: requestedStatus, updatedAt: new Date() },
    })

    if (guard.count === 0) {
      throw conflict('Issue status was updated concurrently by another user. Please refresh and try again.')
    }

    await recordIssueHistory(tx, existing.id, actorId, [
      {
        field: 'status',
        oldValue: existing.status,
        newValue: requestedStatus,
      },
    ])

    const updated = await tx.issue.findUniqueOrThrow({
      where: { id: existing.id },
      include: issueInclude,
    })

    if (existing.assigneeId && existing.assigneeId !== actorId) {
      const actor = await tx.user.findUnique({
        where: { id: actorId },
        select: { name: true },
      })
      await createNotificationsTx(tx, {
        recipientIds: [existing.assigneeId],
        actorId,
        issueId: existing.id,
        type: 'STATUS_CHANGE',
        message: `${actor?.name ?? 'A teammate'} moved ${existing.identifier}: ${existing.title} to ${requestedStatus}.`,
      })
    }

    const history = await getFormattedIssueHistory(tx, existing.id)
    return { issue: formatIssue(updated), history }
  })
}

export async function unassignMemberIssuesTx(
  tx: Prisma.TransactionClient,
  projectId: string,
  memberUserId: string,
  actorId: string,
) {
  const assignedIssues = await tx.issue.findMany({
    where: { projectId, assigneeId: memberUserId },
    select: { id: true },
  })

  if (assignedIssues.length === 0) return

  await tx.issue.updateMany({
    where: { projectId, assigneeId: memberUserId },
    data: { assigneeId: null },
  })

  for (const issue of assignedIssues) {
    await recordIssueHistory(tx, issue.id, actorId, [
      { field: 'assignee', oldValue: memberUserId, newValue: null },
    ])
  }
}

export async function deleteIssue(
  projectId: string,
  issueId: string,
  actorId: string,
  isOwner: boolean,
) {
  const existing = await prisma.issue.findFirst({
    where: { id: issueId, projectId },
    select: { id: true, createdById: true },
  })

  if (!existing) {
    throw notFound('Issue not found in this project')
  }

  if (!isOwner && existing.createdById !== actorId) {
    throw forbidden('Only the issue creator or project owner can delete this issue')
  }

  await prisma.issue.delete({ where: { id: existing.id } })
}

export async function getIssueDetail(projectId: string, issueId: string) {
  const issue = await prisma.issue.findFirst({
    where: { id: issueId, projectId },
    include: issueInclude,
  })

  if (!issue) {
    throw notFound('Issue not found in this project')
  }

  const [comments, history] = await Promise.all([
    prisma.comment.findMany({
      where: { issueId: issue.id, deletedAt: null },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
    }),
    getFormattedIssueHistory(prisma, issue.id),
  ])

  return {
    issue: formatIssue(issue),
    comments,
    history,
  }
}

export interface ListIssuesFilter {
  projectId: string
  status?: IssueStatus
  priority?: IssuePriority
  assigneeId?: string
  labelId?: string
  type?: IssueType
  search?: string
  page: number
  limit: number
}

export async function listProjectIssues(filter: ListIssuesFilter) {
  const where: Prisma.IssueWhereInput = {
    projectId: filter.projectId,
    ...(filter.status ? { status: filter.status } : {}),
    ...(filter.priority ? { priority: filter.priority } : {}),
    ...(filter.type ? { type: filter.type } : {}),
    ...(filter.assigneeId
      ? filter.assigneeId === 'unassigned'
        ? { assigneeId: null }
        : { assigneeId: filter.assigneeId }
      : {}),
    ...(filter.labelId
      ? {
          labels: {
            some: { labelId: filter.labelId },
          },
        }
      : {}),
    ...(filter.search
      ? {
          OR: [
            { identifier: { contains: filter.search, mode: 'insensitive' } },
            { title: { contains: filter.search, mode: 'insensitive' } },
            { description: { contains: filter.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  }

  const [totalResults, items] = await Promise.all([
    prisma.issue.count({ where }),
    prisma.issue.findMany({
      where,
      include: issueInclude,
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
      skip: (filter.page - 1) * filter.limit,
      take: filter.limit,
    }),
  ])

  const totalPages = Math.max(1, Math.ceil(totalResults / filter.limit))

  return {
    issues: items.map(formatIssue),
    page: filter.page,
    limit: filter.limit,
    totalResults,
    totalPages,
  }
}

