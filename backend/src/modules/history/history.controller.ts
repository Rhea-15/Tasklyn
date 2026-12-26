import type { Request, Response } from 'express'
import { prisma } from '../../config/database.js'
import { getFormattedIssueHistory } from '../../services/audit.service.js'
import { notFound } from '../../utils/errors.js'

export async function getIssueHistory(req: Request, res: Response) {
  const projectId = String(req.params.projectId)
  const issueId = String(req.params.issueId)

  const issue = await prisma.issue.findFirst({
    where: { id: issueId, projectId },
    select: { id: true },
  })
  if (!issue) {
    throw notFound('Issue not found in this project')
  }

  const history = await getFormattedIssueHistory(prisma, issue.id)
  res.status(200).json({ history })
}
