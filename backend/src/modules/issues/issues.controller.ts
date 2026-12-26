import type { IssuePriority, IssueStatus, IssueType } from '@prisma/client'
import type { Request, Response } from 'express'
import * as issueService from '../../services/issue.service.js'

function parseDueDate(raw: string | null | undefined): Date | null | undefined {
  if (raw === undefined) return undefined
  if (raw === null || raw === '') return null
  return new Date(raw.length === 10 ? `${raw}T12:00:00.000Z` : raw)
}

export async function listIssues(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const query = req.query as unknown as {
    status?: IssueStatus
    priority?: IssuePriority
    assigneeId?: string
    labelId?: string
    type?: IssueType
    search?: string
    page: number
    limit: number
  }

  const result = await issueService.listProjectIssues({
    projectId,
    status: query.status,
    priority: query.priority,
    assigneeId: query.assigneeId,
    labelId: query.labelId,
    type: query.type,
    search: query.search || undefined,
    page: query.page,
    limit: query.limit,
  })

  res.status(200).json(result)
}

export async function createIssue(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const actorId = req.user!.id
  const body = req.body as {
    title: string
    description?: string
    descriptionImages?: Record<string, string> | null
    type: IssueType
    priority: IssuePriority
    assigneeId?: string | null
    labelIds?: string[]
    dueDate?: string | null
  }

  const issue = await issueService.createIssue({
    projectId,
    actorId,
    title: body.title,
    description: body.description,
    descriptionImages: body.descriptionImages ?? undefined,
    type: body.type,
    priority: body.priority,
    assigneeId: body.assigneeId ?? null,
    labelIds: body.labelIds,
    dueDate: parseDueDate(body.dueDate),
  })

  res.status(201).json({ issue })
}

export async function getIssue(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)
  const detail = await issueService.getIssueDetail(projectId, issueId)
  res.status(200).json(detail)
}

export async function updateIssue(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)
  const actorId = req.user!.id
  const body = req.body as {
    title?: string
    description?: string
    descriptionImages?: Record<string, string> | null
    type?: IssueType
    priority?: IssuePriority
    assigneeId?: string | null
    labelIds?: string[]
    dueDate?: string | null
    expectedUpdatedAt?: string
  }

  const result = await issueService.updateIssue({
    projectId,
    issueId,
    actorId,
    title: body.title,
    description: body.description,
    descriptionImages: body.descriptionImages,
    type: body.type,
    priority: body.priority,
    assigneeId: body.assigneeId,
    labelIds: body.labelIds,
    dueDate: parseDueDate(body.dueDate),
    expectedUpdatedAt: body.expectedUpdatedAt,
  })

  res.status(200).json(result)
}

export async function transitionIssue(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)
  const actorId = req.user!.id
  const { status } = req.body as { status: IssueStatus }

  const result = await issueService.transitionIssueStatus(
    projectId,
    issueId,
    actorId,
    status,
  )

  res.status(200).json(result)
}

export async function deleteIssue(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)
  const actorId = req.user!.id
  const isOwner = req.projectMembership?.role === 'OWNER'

  await issueService.deleteIssue(projectId, issueId, actorId, isOwner)
  res.status(204).send()
}
