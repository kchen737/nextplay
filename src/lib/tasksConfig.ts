/** Set to true in .env.local after adding optional integer `position` column for persisted card order. */
export const TASKS_HAS_POSITION =
  import.meta.env.VITE_TASKS_HAS_POSITION === 'true'
