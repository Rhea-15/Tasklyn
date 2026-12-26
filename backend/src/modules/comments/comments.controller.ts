import type { Request, Response } from 'express'
import { prisma } from '../../config/database.js'
import { createNotificationsTx } from '../../services/notification.service.js'
import { forbidden, notFound } from '../../utils/errors.js'

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function findMentionedUserIds(
  content: string,
  members: Array<{ id: string; name: string }>,
): string[] {
  const ids: string[] = []
  for (const member of members) {
    const bracketed = content.includes(`@[${member.name}]`)
    const plainRegex = new RegExp(`(^|\\s)@${escapeRegExp(member.name)}(?=$|[\\s.,!?])`, 'i')
    if (bracketed || plainRegex.test(content)) {
      ids.push(member.id)
    }
  }
  return ids
}

export async function listComments(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)

  const issue = await prisma.issue.findFirst({
    where: { id: issueId, projectId },
    select: { id: true },
  })
  if (!issue) {
    throw notFound('Issue not found in this project')
  }

  const comments = await prisma.comment.findMany({
    where: { issueId: issue.id, deletedAt: null },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
  })

  res.status(200).json({ comments })
}

export async function createComment(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)
  const authorId = req.user!.id
  const { content } = req.body as { content: string }

  const comment = await prisma.$transaction(async (tx) => {
    const issue = await tx.issue.findFirst({
      where: { id: issueId, projectId },
      select: { id: true, identifier: true, title: true },
    })
    if (!issue) {
      throw notFound('Issue not found in this project')
    }

    const projectMembers = await tx.projectMember.findMany({
      where: { projectId },
      include: { user: { select: { id: true, name: true } } },
    })

    const created = await tx.comment.create({
      data: {
        issueId: issue.id,
        authorId,
        content,
      },
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
    })

    // Touch issue updatedAt so activity ordering reflects the new comment
    await tx.issue.update({
      where: { id: issue.id },
      data: { updatedAt: new Date() },
    })

    const mentionedIds = findMentionedUserIds(
      content,
      projectMembers.map((m) => m.user),
    )

    if (mentionedIds.length > 0) {
      await createNotificationsTx(tx, {
        recipientIds: mentionedIds,
        actorId: authorId,
        issueId: issue.id,
        commentId: created.id,
        type: 'MENTION',
        message: `${created.author.name} mentioned you in ${issue.identifier}: ${issue.title}.`,
      })
    }

    return created
  })

  res.status(201).json({ comment })
}

export async function updateComment(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)
  const commentId = String(req.params.commentId)
  const actorId = req.user!.id
  const { content } = req.body as { content: string }

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.comment.findFirst({
      where: { id: commentId, issueId, deletedAt: null, issue: { projectId } },
      include: {
        issue: { select: { id: true, identifier: true, title: true } },
      },
    })
    if (!existing) {
      throw notFound('Comment not found')
    }
    if (existing.authorId !== actorId) {
      throw forbidden('You can only edit your own comments')
    }

    const projectMembers = await tx.projectMember.findMany({
      where: { projectId },
      include: { user: { select: { id: true, name: true } } },
    })

    const prevMentioned = new Set(
      findMentionedUserIds(
        existing.content,
        projectMembers.map((m) => m.user),
      ),
    )
    const nextMentioned = findMentionedUserIds(
      content,
      projectMembers.map((m) => m.user),
    ).filter((id) => !prevMentioned.has(id))

    const saved = await tx.comment.update({
      where: { id: existing.id },
      data: { content },
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
    })

    if (nextMentioned.length > 0) {
      await createNotificationsTx(tx, {
        recipientIds: nextMentioned,
        actorId,
        issueId: existing.issue.id,
        commentId: saved.id,
        type: 'MENTION',
        message: `${saved.author.name} mentioned you in ${existing.issue.identifier}: ${existing.issue.title}.`,
      })
    }

    return saved
  })

  res.status(200).json({ comment: updated })
}

export async function deleteComment(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)
  const commentId = String(req.params.commentId)
  const actorId = req.user!.id

  const existing = await prisma.comment.findFirst({
    where: { id: commentId, issueId, deletedAt: null, issue: { projectId } },
  })
  if (!existing) {
    throw notFound('Comment not found')
  }
  if (existing.authorId !== actorId) {
    throw forbidden('You can only delete your own comments')
  }

  await prisma.comment.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  })

  res.status(204).send()
}
