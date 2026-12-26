import type { IssueStatus } from '@prisma/client'
import { badRequest } from '../utils/errors.js'

const ALLOWED_TRANSITIONS: Record<IssueStatus, IssueStatus> = {
  OPEN: 'IN_PROGRESS',
  IN_PROGRESS: 'IN_REVIEW',
  IN_REVIEW: 'CLOSED',
  CLOSED: 'OPEN',
}

export function getNextAllowedStatus(currentStatus: IssueStatus): IssueStatus {
  return ALLOWED_TRANSITIONS[currentStatus]
}

export function validateStatusTransition(
  currentStatus: IssueStatus,
  requestedStatus: IssueStatus,
): void {
  if (currentStatus === requestedStatus) {
    throw badRequest(
      `Issue is already in ${currentStatus} status. Next allowed status is ${ALLOWED_TRANSITIONS[currentStatus]}.`,
    )
  }

  const expectedNext = ALLOWED_TRANSITIONS[currentStatus]
  if (expectedNext !== requestedStatus) {
    throw badRequest(
      `Invalid status transition from ${currentStatus} to ${requestedStatus}. Allowed transition: ${currentStatus} -> ${expectedNext}.`,
    )
  }
}

