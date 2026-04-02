import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  type DragOverEvent,
  type DragStartEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CreateTaskInput } from '../hooks/useTasks'
import {
  COLUMN_LABELS,
  COLUMN_ORDER,
  type Task,
  type TaskStatus,
} from '../types/task'
import { BoardColumn } from './BoardColumn'
import { TaskFormDialog } from './TaskFormDialog'

type Props = {
  board: Record<TaskStatus, Task[]>
  loading: boolean
  onPersist: (next: Record<TaskStatus, Task[]>) => void
  onCreate: (
    input: CreateTaskInput
  ) => Promise<{ error?: string; ok?: true }>
  onSave: (
    id: string,
    patch: Partial<
      Pick<
        Task,
        'title' | 'description' | 'status' | 'priority' | 'due_date' | 'assignee_id'
      >
    >
  ) => Promise<{ error?: string }>
  onDelete: (id: string) => Promise<{ error?: string; ok?: true }>
}

function cloneBoard(src: Record<TaskStatus, Task[]>): Record<TaskStatus, Task[]> {
  const next = {} as Record<TaskStatus, Task[]>
  for (const c of COLUMN_ORDER) {
    next[c] = src[c].map((t) => ({ ...t }))
  }
  return next
}

function findColumnForTask(
  board: Record<TaskStatus, Task[]>,
  taskId: string
): TaskStatus | undefined {
  for (const col of COLUMN_ORDER) {
    if (board[col].some((t) => t.id === taskId)) return col
  }
  return undefined
}

function findColumnForOver(
  board: Record<TaskStatus, Task[]>,
  overId: string
): { column: TaskStatus; insertBeforeIndex: number | null } | null {
  if (COLUMN_ORDER.includes(overId as TaskStatus)) {
    const col = overId as TaskStatus
    return { column: col, insertBeforeIndex: null }
  }
  for (const col of COLUMN_ORDER) {
    const idx = board[col].findIndex((t) => t.id === overId)
    if (idx !== -1) return { column: col, insertBeforeIndex: idx }
  }
  return null
}

export function KanbanBoard({
  board,
  loading,
  onPersist,
  onCreate,
  onSave,
  onDelete,
}: Props) {
  const boardRef = useRef(board)
  useLayoutEffect(() => {
    boardRef.current = board
  }, [board])

  const [local, setLocal] = useState<Record<TaskStatus, Task[]> | null>(null)
  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [dragging, setDragging] = useState(false)
  const [dialog, setDialog] = useState<
    | { type: 'create'; status: TaskStatus }
    | { type: 'edit'; task: Task }
    | null
  >(null)

  const view = dragging && local ? local : board

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  )

  const taskMap = useMemo(() => {
    const m = new Map<string, Task>()
    for (const col of COLUMN_ORDER) {
      for (const t of view[col]) m.set(t.id, t)
    }
    return m
  }, [view])

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const id = String(event.active.id)
      const t = taskMap.get(id)
      if (t) {
        setLocal(cloneBoard(boardRef.current))
        setActiveTask(t)
        setDragging(true)
      }
    },
    [taskMap]
  )

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    if (activeId === overId) return

    setLocal((prev) => {
      const base = prev ?? cloneBoard(boardRef.current)
      const activeCol = findColumnForTask(base, activeId)
      const overInfo = findColumnForOver(base, overId)
      if (!activeCol || !overInfo) return prev ?? base

      if (activeCol === overInfo.column) {
        const list = base[activeCol]
        const oldIndex = list.findIndex((t) => t.id === activeId)
        let newIndex: number
        if (overId === activeCol) {
          newIndex = list.length - 1
        } else {
          newIndex = list.findIndex((t) => t.id === overId)
        }
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return base
        return {
          ...base,
          [activeCol]: arrayMove(list, oldIndex, newIndex),
        }
      }

      const from = [...base[activeCol]]
      const aIdx = from.findIndex((t) => t.id === activeId)
      if (aIdx < 0) return base
      const [moved] = from.splice(aIdx, 1)
      const destCol = overInfo.column
      const to = [...base[destCol]]
      const updated = { ...moved, status: destCol }

      if (overInfo.insertBeforeIndex === null) {
        to.push(updated)
      } else {
        const insertAt = overInfo.insertBeforeIndex
        to.splice(insertAt, 0, updated)
      }

      return {
        ...base,
        [activeCol]: from,
        [destCol]: to,
      }
    })
  }, [])

  const handleDragEnd = useCallback(
    () => {
      setActiveTask(null)
      setDragging(false)
      setLocal((prev) => {
        if (prev) void onPersist(cloneBoard(prev))
        return null
      })
    },
    [onPersist]
  )

  const handleDragCancel = useCallback(() => {
    setActiveTask(null)
    setDragging(false)
    setLocal(null)
  }, [])

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="board-wrap">
          {loading ? (
            <p className="board-loading">Loading your board…</p>
          ) : (
            <div className="board-grid">
              {COLUMN_ORDER.map((columnId) => (
                <BoardColumn
                  key={columnId}
                  columnId={columnId}
                  title={COLUMN_LABELS[columnId]}
                  tasks={view[columnId]}
                  onOpenTask={(task) => setDialog({ type: 'edit', task })}
                  onAddClick={() =>
                    setDialog({ type: 'create', status: columnId })
                  }
                />
              ))}
            </div>
          )}
        </div>
        <DragOverlay dropAnimation={null}>
          {activeTask ? (
            <div className="task-card task-card-overlay">
              <div className="task-card-drag" aria-hidden>
                ⋮⋮
              </div>
              <div className="task-card-body">
                <span className="task-card-title">{activeTask.title}</span>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <TaskFormDialog
        open={dialog !== null}
        mode={
          dialog === null
            ? null
            : dialog.type === 'create'
              ? { type: 'create', status: dialog.status }
              : { type: 'edit', task: dialog.task }
        }
        onClose={() => setDialog(null)}
        onCreate={async (input) => {
          const r = await onCreate(input)
          if (r.error) throw new Error(r.error)
        }}
        onSave={async (id, patch) => {
          const r = await onSave(id, patch)
          if (r.error) throw new Error(r.error)
        }}
        onDelete={async (id) => {
          const r = await onDelete(id)
          if (r.error) throw new Error(r.error)
        }}
      />
    </>
  )
}
