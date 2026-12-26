import { describe, expect, it } from 'vitest'
import { getNextAllowedStatus, validateStatusTransition } from '../src/services/workflow.service.js'
import { AppError } from '../src/utils/errors.js'

const ALL_STATUSES = ['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'CLOSED'] as const

const VALID_PAIRS = new Set([
  'OPEN->IN_PROGRESS',
  'IN_PROGRESS->IN_REVIEW',
  'IN_REVIEW->CLOSED',
  'CLOSED->OPEN',
])

describe('workflow.service unit tests', () => {
  it('returns the exact next allowed status for each stage', () => {
    expect(getNextAllowedStatus('OPEN')).toBe('IN_PROGRESS')
    expect(getNextAllowedStatus('IN_PROGRESS')).toBe('IN_REVIEW')
    expect(getNextAllowedStatus('IN_REVIEW')).toBe('CLOSED')
    expect(getNextAllowedStatus('CLOSED')).toBe('OPEN')
  })

  it('accepts only the 4 permitted transitions and rejects all other 12 pairs with 400', () => {
    for (const from of ALL_STATUSES) {
      for (const to of ALL_STATUSES) {
        const key = `${from}->${to}`
        if (VALID_PAIRS.has(key)) {
          expect(() => validateStatusTransition(from, to)).not.toThrow()
        } else {
          expect(() => validateStatusTransition(from, to)).toThrowError(AppError)
          try {
            validateStatusTransition(from, to)
          } catch (err) {
            expect((err as AppError).statusCode).toBe(400)
          }
        }
      }
    }
  })
})

