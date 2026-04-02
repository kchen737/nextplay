import type { TaskPriority, TaskStatus } from './database'

export type { TaskPriority, TaskStatus }

export interface Task {
  id: string
  user_id: string
  title: string
  description: string | null
  status: TaskStatus
  created_at: string
  priority: TaskPriority
  due_date: string | null
  assignee_id: string | null
  /** Present when DB has `position` column (see VITE_TASKS_HAS_POSITION). */
  position?: number
}

export const COLUMN_ORDER: TaskStatus[] = [
  'todo',
  'in_progress',
  'in_review',
  'done',
]

export const COLUMN_LABELS: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
}

const STATUS_SET = new Set<string>(COLUMN_ORDER)

export function normalizeTaskStatus(raw: string): TaskStatus {
  if (STATUS_SET.has(raw)) return raw as TaskStatus
  return 'todo'
}

export function normalizeTaskPriority(raw: string | null | undefined): TaskPriority {
  if (raw === 'low' || raw === 'high' || raw === 'normal') return raw
  return 'normal'
}

export function rowToTask(row: Record<string, unknown>): Task {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title),
    description: row.description != null ? String(row.description) : null,
    status: normalizeTaskStatus(String(row.status ?? 'todo')),
    created_at: String(row.created_at),
    priority: normalizeTaskPriority(
      row.priority != null ? String(row.priority) : null
    ),
    due_date: row.due_date != null ? String(row.due_date) : null,
    assignee_id: row.assignee_id != null ? String(row.assignee_id) : null,
    position:
      typeof row.position === 'number' ? row.position : undefined,
  }
}
