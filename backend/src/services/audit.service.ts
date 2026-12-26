import { Prisma } from '@prisma/client'

export interface HistoryChangeInput {
  field: 'title' | 'description' | 'type' | 'status' | 'priority' | 'assignee' | 'labels' | 'dueDate'
  oldValue: Prisma.InputJsonValue | null
  newValue: Prisma.InputJsonValue | null
}

function areJsonValuesEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
}

export async function recordIssueHistory(
  tx: Prisma.TransactionClient,
  issueId: string,
  actorId: string,
  changes: HistoryChangeInput[],
) {
  const meaningful = changes.filter((c) => !areJsonValuesEqual(c.oldValue, c.newValue))
  if (meaningful.length === 0) {
    return []
  }

  await tx.issueHistory.createMany({
    data: meaningful.map((c) => ({
      issueId,
      actorId,
      field: c.field,
      oldValue: c.oldValue === null ? Prisma.JsonNull : c.oldValue,
      newValue: c.newValue === null ? Prisma.JsonNull : c.newValue,
    })),
  })

  return meaningful
}

export async function getFormattedIssueHistory(
  db: Prisma.TransactionClient | typeof import('../config/database.js').prisma,
  issueId: string,
) {
  const entries = await db.issueHistory.findMany({
    where: { issueId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: {
      actor: {
        select: { id: true, name: true, email: true },
      },
    },
  })

  // Collect all user IDs referenced in assignee history to resolve display names
  const assigneeIds = new Set<string>()
  const labelIds = new Set<string>()

  for (const entry of entries) {
    if (entry.field === 'assignee') {
      if (typeof entry.oldValue === 'string') assigneeIds.add(entry.oldValue)
      if (typeof entry.newValue === 'string') assigneeIds.add(entry.newValue)
    } else if (entry.field === 'labels') {
      if (Array.isArray(entry.oldValue)) {
        for (const v of entry.oldValue) {
          if (typeof v === 'string') labelIds.add(v)
        }
      }
      if (Array.isArray(entry.newValue)) {
        for (const v of entry.newValue) {
          if (typeof v === 'string') labelIds.add(v)
        }
      }
    }
  }

  const [users, labels] = await Promise.all([
    assigneeIds.size > 0
      ? db.user.findMany({
          where: { id: { in: Array.from(assigneeIds) } },
          select: { id: true, name: true },
        })
      : Promise.resolve([]),
    labelIds.size > 0
      ? db.label.findMany({
          where: { id: { in: Array.from(labelIds) } },
          select: { id: true, name: true },
        })
      : Promise.resolve([]),
  ])

  const userMap = new Map(users.map((u) => [u.id, u.name]))
  const labelMap = new Map(labels.map((l) => [l.id, l.name]))

  const resolveDisplay = (field: string, value: unknown): string => {
    if (value === null || value === undefined) {
      if (field === 'assignee') return 'Unassigned'
      if (field === 'dueDate') return 'No due date'
      return 'None'
    }
    if (field === 'assignee' && typeof value === 'string') {
      return userMap.get(value) ?? value
    }
    if (field === 'labels' && Array.isArray(value)) {
      if (value.length === 0) return 'None'
      return value
        .map((id) => (typeof id === 'string' ? (labelMap.get(id) ?? id) : String(id)))
        .join(', ')
    }
    if (field === 'dueDate' && typeof value === 'string') {
      return value.slice(0, 10)
    }
    return String(value)
  }

  return entries.map((e) => ({
    id: e.id,
    issueId: e.issueId,
    actorId: e.actorId,
    actor: e.actor,
    field: e.field,
    oldValue: e.oldValue,
    newValue: e.newValue,
    oldDisplay: resolveDisplay(e.field, e.oldValue),
    newDisplay: resolveDisplay(e.field, e.newValue),
    createdAt: e.createdAt,
  }))
}
