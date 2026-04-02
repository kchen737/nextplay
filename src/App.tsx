import './App.css'
import { KanbanBoard } from './components/KanbanBoard'
import { useGuestSession } from './hooks/useGuestSession'
import { useTasks } from './hooks/useTasks'

function App() {
  const session = useGuestSession()
  const userId = session.status === 'ready' ? session.user.id : undefined
  const {
    board,
    loading,
    error,
    createTask,
    updateTask,
    deleteTask,
    setBoardFromDrag,
  } = useTasks(userId)

  if (session.status === 'loading') {
    return (
      <div className="app-shell">
        <p className="app-muted">Starting your session…</p>
      </div>
    )
  }

  if (session.status === 'error') {
    return (
      <div className="app-shell app-error">
        <h1>Could not connect</h1>
        <p>{session.message}</p>
        <p className="app-hint">
          Create a Supabase project, run the SQL in{' '}
          <code>supabase/migrations/</code>, set{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>{' '}
          in <code>.env.local</code>, and enable Anonymous sign-in under
          Authentication → Providers.
        </p>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-brand">
          <h1>Next Play</h1>
          <p className="app-tagline">Kanban for your work</p>
        </div>
        <div className="app-session">
          <span className="guest-pill" title="Stored on this device via Supabase">
            Guest
          </span>
        </div>
      </header>

      {error ? (
        <div className="app-banner app-banner-error" role="alert">
          {error}
        </div>
      ) : null}

      <main className="app-main">
        <KanbanBoard
          board={board}
          loading={loading}
          onPersist={setBoardFromDrag}
          onCreate={createTask}
          onSave={(id, patch) => updateTask(id, patch)}
          onDelete={deleteTask}
        />
      </main>
    </div>
  )
}

export default App
