export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'

export type TaskPriority = 'low' | 'normal' | 'high'

export interface Database {
  public: {
    Tables: {
      tasks: {
        Row: {
          id: string
          title: string
          status: string
          user_id: string
          created_at: string
          description: string | null
          priority: TaskPriority
          due_date: string | null
          assignee_id: string | null
          position?: number
        }
        Insert: {
          id?: string
          title: string
          status?: string
          user_id?: string
          created_at?: string
          description?: string | null
          priority?: TaskPriority
          due_date?: string | null
          assignee_id?: string | null
          position?: number
        }
        Update: {
          id?: string
          title?: string
          status?: string
          user_id?: string
          created_at?: string
          description?: string | null
          priority?: TaskPriority
          due_date?: string | null
          assignee_id?: string | null
          position?: number
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
