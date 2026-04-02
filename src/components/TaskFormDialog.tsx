import { useEffect, useId, useState } from 'react'
import type { CreateTaskInput } from '../hooks/useTasks'
import {
  COLUMN_LABELS,
  COLUMN_ORDER,
  PRIORITY_LABELS,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../types/task'

type Mode = { type: 'create'; status: TaskStatus } | { type: 'edit'; task: Task }

type Props = {
  open: boolean
  mode: Mode | null
  onClose: () => void
  onCreate: (input: CreateTaskInput) => Promise<void>
  onSave: (
    id: string,
    patch: Partial<
      Pick<
        Task,
        'title' | 'description' | 'status' | 'priority' | 'due_date' | 'assignee_id'
      >
    >
  ) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

function parseDueDate(isoOrEmpty: string): string | null {
  const t = isoOrEmpty.trim()
  if (!t) return null
  return t
}

export function TaskFormDialog({
  open,
  mode,
  onClose,
  onCreate,
  onSave,
  onDelete,
}: Props) {
  const titleId = useId()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TaskStatus>('todo')
  const [priority, setPriority] = useState<TaskPriority>('normal')
  const [dueDate, setDueDate] = useState('')
  const [assigneeId, setAssigneeId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !mode) return
    if (mode.type === 'edit') {
      setTitle(mode.task.title)
      setDescription(mode.task.description ?? '')
      setStatus(mode.task.status)
      setPriority(mode.task.priority)
      setDueDate(mode.task.due_date ? mode.task.due_date.slice(0, 10) : '')
      setAssigneeId(mode.task.assignee_id ?? '')
    } else {
      setTitle('')
      setDescription('')
      setStatus(mode.status)
      setPriority('normal')
      setDueDate('')
      setAssigneeId('')
    }
    setError(null)
  }, [open, mode])

  if (!open || !mode) return null

  const currentMode: Mode = mode

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const t = title.trim()
    if (!t) {
      setError('Title is required')
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (currentMode.type === 'create') {
        await onCreate({
          title: t,
          description: description.trim() || null,
          status,
          priority,
          due_date: parseDueDate(dueDate),
          assignee_id: assigneeId.trim() || null,
        })
      } else {
        await onSave(currentMode.task.id, {
          title: t,
          description: description.trim() || null,
          status,
          priority,
          due_date: parseDueDate(dueDate),
          assignee_id: assigneeId.trim() || null,
        })
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (currentMode.type !== 'edit') return
    if (!confirm('Delete this task?')) return
    setBusy(true)
    setError(null)
    try {
      await onDelete(currentMode.task.id)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="dialog-header">
            <h2 id={titleId}>
              {currentMode.type === 'create' ? 'New task' : 'Edit task'}
            </h2>
            <button
              type="button"
              className="dialog-close"
              onClick={onClose}
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <div className="dialog-body">
            <label className="field">
              <span>Title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
                placeholder="What needs to be done?"
              />
            </label>
            <label className="field">
              <span>Description</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Optional details…"
              />
            </label>
            <label className="field">
              <span>Column</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                {COLUMN_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {COLUMN_LABELS[id]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                {(['low', 'normal', 'high'] as const).map((id) => (
                  <option key={id} value={id}>
                    {PRIORITY_LABELS[id]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Due date</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Assignee ID (optional)</span>
              <input
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                placeholder="UUID of assignee user"
                autoComplete="off"
              />
            </label>
            {error ? <p className="field-error">{error}</p> : null}
          </div>
          <div className="dialog-footer">
            {currentMode.type === 'edit' ? (
              <button
                type="button"
                className="btn-danger"
                onClick={handleDelete}
                disabled={busy}
              >
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="dialog-actions">
              <button type="button" className="btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy
                  ? 'Saving…'
                  : currentMode.type === 'create'
                    ? 'Create'
                    : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
