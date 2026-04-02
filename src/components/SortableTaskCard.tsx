import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { PRIORITY_LABELS, type Task } from '../types/task'

type Props = {
  task: Task
  onOpen: (task: Task) => void
}

function formatDue(due: string | null): string | null {
  if (!due) return null
  const d = due.slice(0, 10)
  return d
}

export function SortableTaskCard({ task, onOpen }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const due = formatDue(task.due_date)
  const pri = task.priority

  return (
    <div ref={setNodeRef} style={style} className="task-card">
      <button
        type="button"
        className="task-card-drag"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
      >
        ⋮⋮
      </button>
      <button
        type="button"
        className="task-card-body"
        onClick={() => onOpen(task)}
      >
        <span className="task-card-meta">
          <span className={`task-priority task-priority-${pri}`}>
            {PRIORITY_LABELS[pri]}
          </span>
          {due ? <span className="task-due">{due}</span> : null}
        </span>
        <span className="task-card-title">{task.title}</span>
        {task.description ? (
          <span className="task-card-desc">{task.description}</span>
        ) : null}
      </button>
    </div>
  )
}
