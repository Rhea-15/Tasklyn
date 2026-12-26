import type { ApiIssuePriority, ApiIssueStatus, ApiIssueType } from './types/api'

export const stages = ['Open', 'In Progress', 'In Review', 'Closed'] as const
export const priorities = ['Low', 'Medium', 'High', 'Urgent'] as const
export const types = ['Bug', 'Task'] as const

export type Stage = (typeof stages)[number]
export type Priority = (typeof priorities)[number]
export type Kind = (typeof types)[number]

export type DescriptionImages = Record<string, string>
export const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
export const imageSizeLimit = 512 * 1024

export function usedDescriptionImages(
  text: string,
  images?: DescriptionImages,
): DescriptionImages {
  return Object.fromEntries(
    Object.entries(images || {}).filter(([id]) => text.includes(`(attachment:${id})`)),
  )
}

export function exportDescription(text: string, images?: DescriptionImages): string {
  return text.replace(
    /(!\[[^\]\n]*\]\()attachment:([a-z0-9-]+)(\))/gi,
    (match, start, id, end) => {
      const src = images?.[id]
      return src ? `${start}${src}${end}` : match
    },
  )
}

export type Person = { id: string; name: string; email: string; joined?: string }

export type Filters = {
  query: string
  status: string
  priority: string
  assignee: string
  label: string
  type: string
}

export const blank: Filters = {
  query: '',
  status: '',
  priority: '',
  assignee: '',
  label: '',
  type: '',
}

export const stageColors = ['#aab98a', '#8bbdef', '#efa28f', '#65ac92']
export const nextAction = ['Start Progress', 'Move to Review', 'Close Issue', 'Reopen Issue']

export const statusToApi: Record<Stage, ApiIssueStatus> = {
  Open: 'OPEN',
  'In Progress': 'IN_PROGRESS',
  'In Review': 'IN_REVIEW',
  Closed: 'CLOSED',
}

export const apiToStatus: Record<ApiIssueStatus, Stage> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  CLOSED: 'Closed',
}

export const nextApiStatus: Record<ApiIssueStatus, ApiIssueStatus> = {
  OPEN: 'IN_PROGRESS',
  IN_PROGRESS: 'IN_REVIEW',
  IN_REVIEW: 'CLOSED',
  CLOSED: 'OPEN',
}

export const priorityToApi: Record<Priority, ApiIssuePriority> = {
  Low: 'LOW',
  Medium: 'MEDIUM',
  High: 'HIGH',
  Urgent: 'URGENT',
}

export const apiToPriority: Record<ApiIssuePriority, Priority> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
}

export const typeToApi: Record<Kind, ApiIssueType> = {
  Bug: 'BUG',
  Task: 'TASK',
}

export const apiToType: Record<ApiIssueType, Kind> = {
  BUG: 'Bug',
  TASK: 'Task',
}

export const uid = () => globalThis.crypto.randomUUID()

export const date = (v: string | null | undefined) =>
  v
    ? new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(v.length === 10 ? `${v}T12:00:00` : v))
    : 'No due date'

export const exact = (v: string) => new Date(v).toLocaleString()

export function ago(v: string) {
  const m = Math.max(0, Math.floor((Date.now() - new Date(v).getTime()) / 60000))
  return m < 1
    ? 'Just now'
    : m < 60
      ? `${m}m ago`
      : m < 1440
        ? `${Math.floor(m / 60)}h ago`
        : m < 10080
          ? `${Math.floor(m / 1440)}d ago`
          : date(v)
}
