import { useEffect, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

type GuestSessionState =
  | { status: 'loading'; session: null; user: null }
  | { status: 'ready'; session: Session; user: User }
  | { status: 'error'; session: null; user: null; message: string }

export function useGuestSession(): GuestSessionState {
  const [state, setState] = useState<GuestSessionState>({
    status: 'loading',
    session: null,
    user: null,
  })

  useEffect(() => {
    let cancelled = false

    async function ensureGuestSession() {
      const { data: existing, error: sessionError } =
        await supabase.auth.getSession()

      if (cancelled) return

      if (sessionError) {
        setState({
          status: 'error',
          session: null,
          user: null,
          message: sessionError.message,
        })
        return
      }

      if (existing.session?.user) {
        setState({
          status: 'ready',
          session: existing.session,
          user: existing.session.user,
        })
        return
      }

      const { data, error } = await supabase.auth.signInAnonymously()

      if (cancelled) return

      if (error) {
        setState({
          status: 'error',
          session: null,
          user: null,
          message:
            error.message ||
            'Could not start a guest session. Enable Anonymous sign-in in Supabase (Authentication → Providers → Anonymous).',
        })
        return
      }

      if (data.session && data.user) {
        setState({
          status: 'ready',
          session: data.session,
          user: data.user,
        })
      } else {
        setState({
          status: 'error',
          session: null,
          user: null,
          message: 'Anonymous sign-in did not return a session.',
        })
      }
    }

    ensureGuestSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return
      if (session?.user) {
        setState({ status: 'ready', session, user: session.user })
      } else {
        setState({
          status: 'loading',
          session: null,
          user: null,
        })
        void ensureGuestSession()
      }
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  return state
}
