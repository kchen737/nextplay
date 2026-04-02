import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { Task, TaskStatus } from '../types/task'
import { SortableTaskCard } from './SortableTaskCard'

type Props = {
  columnId: TaskStatus
  title: string
  tasks: Task[]
  onOpenTask: (task: Task) => void
  onAddClick: () => void
}

export function BoardColumn({
  columnId,
  title,
  tasks,
  onOpenTask,
  onAddClick,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: columnId,
    data: { type: 'column', columnId },
  })

  const ids = tasks.map((t) => t.id)

  return (
    <div
      className={`board-column ${isOver ? 'board-column-over' : ''}`}
      ref={setNodeRef}
    >
      <header className="board-column-header">
        <h2 className="board-column-title">{title}</h2>
        <span className="board-column-count">{tasks.length}</span>
      </header>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="board-column-scroll">
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onOpen={onOpenTask} />
          ))}
        </div>
      </SortableContext>
      <button type="button" className="board-add-card" onClick={onAddClick}>
        Add task
      </button>
    </div>
  )
}
