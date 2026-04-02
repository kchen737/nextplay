import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { TASKS_HAS_POSITION } from '../lib/tasksConfig'
import type { Database } from '../types/database'
import {
  COLUMN_ORDER,
  type Task,
  type TaskStatus,
  rowToTask,
} from '../types/task'

function emptyBoard(): Record<TaskStatus, Task[]> {
  return {
    todo: [],
    in_progress: [],
    in_review: [],
    done: [],
  }
}

function compareWithinColumn(a: Task, b: Task): number {
  if (TASKS_HAS_POSITION) {
    return (a.position ?? 0) - (b.position ?? 0)
  }
  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
}

function groupTasks(rows: Task[]): Record<TaskStatus, Task[]> {
  const board = emptyBoard()
  for (const t of rows) {
    board[t.status].push(t)
  }
  for (const col of COLUMN_ORDER) {
    board[col].sort(compareWithinColumn)
  }
  return board
}

function flattenBoard(board: Record<TaskStatus, Task[]>): Task[] {
  return COLUMN_ORDER.flatMap((c) => board[c])
}

export type CreateTaskInput = {
  title: string
  description?: string | null
  status: TaskStatus
  priority: Task['priority']
  due_date: string | null
  assignee_id: string | null
}

export function useTasks(userId: string | undefined) {
  const [board, setBoard] = useState<Record<TaskStatus, Task[]>>(emptyBoard)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const boardForUi = useMemo(
    () => (userId ? board : emptyBoard()),
    [userId, board]
  )

  const refresh = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError(null)
    let query = supabase.from('tasks').select('*')
    query = TASKS_HAS_POSITION
      ? query.order('position', { ascending: true })
      : query.order('created_at', { ascending: true })

    const { data, error: qErr } = await query

    if (qErr) {
      setError(qErr.message)
      setLoading(false)
      return
    }

    const rows = (data ?? []).map((r) =>
      rowToTask(r as unknown as Record<string, unknown>)
    )
    setBoard(groupTasks(rows))
    setLoading(false)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load tasks from Supabase when guest userId is available
    void refresh()
  }, [userId, refresh])

  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel(`tasks:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void refresh()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userId, refresh])

  const createTask = useCallback(
    async (input: CreateTaskInput) => {
      if (!userId) return { error: 'Not signed in' as const }

      let position = 0
      if (TASKS_HAS_POSITION) {
        const { data: top } = await supabase
          .from('tasks')
          .select('position')
          .eq('status', input.status)
          .order('position', { ascending: false })
          .limit(1)
          .maybeSingle()

        position =
          top && typeof (top as { position?: number }).position === 'number'
            ? (top as { position: number }).position + 1
            : 0
      }

      const row: Database['public']['Tables']['tasks']['Insert'] = {
        user_id: userId,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        status: input.status,
        priority: input.priority,
        due_date: input.due_date || null,
        assignee_id: input.assignee_id?.trim() || null,
        ...(TASKS_HAS_POSITION ? { position } : {}),
      }

      const { error: insErr } = await supabase.from('tasks').insert(row)

      if (insErr) return { error: insErr.message }
      await refresh()
      return { ok: true as const }
    },
    [userId, refresh]
  )

  const updateTask = useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<
          Task,
          | 'title'
          | 'description'
          | 'status'
          | 'position'
          | 'priority'
          | 'due_date'
          | 'assignee_id'
        >
      >
    ) => {
      const { data, error: upErr } = await supabase
        .from('tasks')
        .update(patch)
        .eq('id', id)
        .select()
        .single()

      if (upErr) return { error: upErr.message }
      void refresh()
      return { data: rowToTask(data as unknown as Record<string, unknown>) }
    },
    [refresh]
  )

  const deleteTask = useCallback(async (id: string) => {
    const { error: delErr } = await supabase.from('tasks').delete().eq('id', id)
    if (delErr) return { error: delErr.message }
    setBoard((prev) => {
      const next = emptyBoard()
      for (const col of COLUMN_ORDER) {
        next[col] = prev[col].filter((t) => t.id !== id)
      }
      return next
    })
    return { ok: true as const }
  }, [])

  const persistBoard = useCallback(
    async (next: Record<TaskStatus, Task[]>) => {
      const updates: { id: string; status: TaskStatus; position: number }[] = []
      for (const status of COLUMN_ORDER) {
        next[status].forEach((t, index) => {
          updates.push({ id: t.id, status, position: index })
        })
      }

      if (updates.length === 0) return

      const results = await Promise.all(
        updates.map((u) => {
          const patch: Database['public']['Tables']['tasks']['Update'] = {
            status: u.status,
            ...(TASKS_HAS_POSITION ? { position: u.position } : {}),
          }
          return supabase.from('tasks').update(patch).eq('id', u.id)
        })
      )

      const firstErr = results.find((r) => r.error)?.error
      if (firstErr) {
        setError(firstErr.message)
        void refresh()
        return
      }

      const normalized: Record<TaskStatus, Task[]> = emptyBoard()
      for (const status of COLUMN_ORDER) {
        normalized[status] = next[status].map((t, i) => ({
          ...t,
          status,
          ...(TASKS_HAS_POSITION ? { position: i } : {}),
        }))
      }
      setBoard(normalized)
    },
    [refresh]
  )

  const setBoardFromDrag = useCallback(
    (next: Record<TaskStatus, Task[]>) => {
      void persistBoard(next)
    },
    [persistBoard]
  )

  const tasksFlat = useMemo(() => flattenBoard(boardForUi), [boardForUi])

  return {
    board: boardForUi,
    tasksFlat,
    loading,
    error,
    refresh,
    createTask,
    updateTask,
    deleteTask,
    setBoardFromDrag,
  }
}
