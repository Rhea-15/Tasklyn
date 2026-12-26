import type { NotificationType, Prisma } from '@prisma/client'
import { prisma } from '../config/database.js'
import { notFound } from '../utils/errors.js'

interface CreateNotificationsInput {
  recipientIds: string[]
  actorId: string
  issueId: string
  commentId?: string
  type: NotificationType
  message: string
}

export async function createNotificationsTx(
  tx: Prisma.TransactionClient,
  input: CreateNotificationsInput,
) {
  const uniqueRecipients = Array.from(new Set(input.recipientIds)).filter(
    (id) => id && id !== input.actorId,
  )

  if (uniqueRecipients.length === 0) {
    return []
  }

  // If commentId is null, unique constraint (recipientId, commentId, type) doesn't block multiples in SQL NULLs,
  // so we still deduplicate recipientIds above before inserting.
  await tx.notification.createMany({
    data: uniqueRecipients.map((recipientId) => ({
      recipientId,
      actorId: input.actorId,
      issueId: input.issueId,
      commentId: input.commentId ?? null,
      type: input.type,
      message: input.message,
    })),
    skipDuplicates: true,
  })

  return uniqueRecipients
}

export async function listUserNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { recipientId: userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 50,
    include: {
      actor: { select: { id: true, name: true, email: true } },
      issue: {
        select: {
          id: true,
          identifier: true,
          title: true,
          projectId: true,
        },
      },
    },
  })
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, recipientId: userId },
  })
  if (!existing) {
    throw notFound('Notification not found')
  }

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  })
}

export async function markAllNotificationsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: { recipientId: userId, isRead: false },
    data: { isRead: true },
  })
  return { updatedCount: result.count }
}

