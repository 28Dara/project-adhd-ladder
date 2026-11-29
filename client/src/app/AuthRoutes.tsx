import { useState, type ReactNode } from 'react'
import {
  Navigate,
  Outlet,
  useLocation,
  useMatch,
  useOutletContext,
} from 'react-router'
import Header from '../components/Header/Header'
import LadderSelector from '../components/LadderSelector/LadderSelector'
import RoutePanel from '../components/RoutePanel/RoutePanel'
import { useAuth } from '../hooks/useAuth'
import { useDailyQuote } from '../hooks/useDailyQuote'
import type { LadderSession } from '../hooks/useLadderSession'
import { useLocalDateKey } from '../hooks/useLocalDateKey'
import { useProgress } from '../hooks/useProgress'
import type { HealthCheck } from '../types/health'
import './AuthRoutes.css'

export function AuthSessionBoundary() {
  const { isLoading, sessionError, retrySession } = useAuth()
  const context = useOutletContext<LadderRouteContext>()

  if (isLoading) return <RoutePanel title="Checking your session…" busy />

  if (sessionError) {
    return (
      <RoutePanel title="Could not restore your session">
        <p role="alert">{sessionError}</p>
        <button
          className="route-panel__retry"
          type="button"
          onClick={retrySession}
        >
          Try again
        </button>
      </RoutePanel>
    )
  }

  return <Outlet context={context} />
}

export function GuestRoute() {
  const { session } = useAuth()
  return session ? <Navigate to="/life" replace /> : <Outlet />
}

type LogoutState =
  | { status: 'idle' | 'pending' | 'succeeded' }
  | { status: 'failed'; message: string }

interface AccountLadderState {
  ladderSession: LadderSession
}

interface LadderRouteContext {
  account?: AccountLadderState
  logout: LogoutState
  onLogout: () => void
}

export function LadderSessionBoundary() {
  const { session, signOut } = useAuth()
  const userId = session?.user.id
  const isHome = useMatch('/') !== null
  const isAbout = useMatch('/about') !== null
  const [previousUserId, setPreviousUserId] = useState(userId)
  // Logout may still be pending after the account state has unmounted.
  const [logout, setLogout] = useState<LogoutState>({ status: 'idle' })

  const isNewAccount = userId !== undefined && userId !== previousUserId
  if (userId !== previousUserId) setPreviousUserId(userId)
  if (
    logout.status !== 'idle' &&
    (isNewAccount ||
      isAbout ||
      (isHome && !userId && logout.status !== 'pending'))
  ) {
    setLogout({ status: 'idle' })
  }

  async function handleLogout() {
    if (logout.status === 'pending') return

    const attempt: LogoutState = { status: 'pending' }
    setLogout(attempt)
    const error = await signOut()
    setLogout((current) => {
      if (current !== attempt) return current
      return error
        ? { status: 'failed', message: error }
        : { status: 'succeeded' }
    })
  }

  const context = { logout, onLogout: handleLogout }

  return userId ? (
    <AccountLadderSession key={userId} userId={userId} context={context} />
  ) : (
    <Outlet context={context} />
  )
}

export function ProtectedRoute({ publicHome }: { publicHome: ReactNode }) {
  const { account, logout, onLogout } = useOutletContext<LadderRouteContext>()
  const isHome = useMatch('/') !== null
  const isSigningOut = logout.status === 'pending'

  if (logout.status === 'succeeded' && !isHome) {
    return <Navigate to="/" replace />
  }

  if (!account) {
    // The auth event can arrive before the logout promise settles.
    if (isSigningOut) return <RoutePanel title="Logging out…" busy />
    if (!isHome) return <Navigate to="/login" replace />

    return publicHome
  }

  return <PrivateLayout account={account} logout={logout} onLogout={onLogout} />
}

function AccountLadderSession({
  userId,
  context,
}: {
  userId: string
  context: LadderRouteContext
}) {
  const { dateKey: today, syncDate } = useLocalDateKey()
  const [sessionStartedOn] = useState(today)
  const { pathname } = useLocation()
  const progress = useProgress(
    /^\/(?:activities|learning|life)?\/?$/iu.test(pathname) ? pathname : null,
  )
  const [taskDrafts, setTaskDrafts] = useState<LadderSession['taskDrafts']>({})
  const [healthChecks, setHealthChecks] = useState<readonly HealthCheck[]>([])
  const { quoteState, revealQuote } = useDailyQuote(today, syncDate)

  const ladderSession: LadderSession = {
    today,
    sessionStartedOn,
    progress,
    taskDrafts,
    setTaskDraft: (key, draft) =>
      setTaskDrafts((drafts) => ({ ...drafts, [key]: draft })),
    healthChecks,
    toggleHealthGoal: (goalId) => {
      const date = syncDate()
      setHealthChecks((checks) => {
        const current = checks.find((check) => check.date === date)

        if (current) {
          return checks.map((check) =>
            check === current
              ? { ...check, [goalId]: !current[goalId] }
              : check,
          )
        }

        const newCheck = {
          user_id: userId,
          date,
          nutrition: false,
          sleep: false,
          movement: false,
          [goalId]: true,
        }
        return [...checks, newCheck]
      })
    },
    quoteState,
    revealQuote,
  }

  return (
    <Outlet
      context={{
        ...context,
        account: { ladderSession },
      }}
    />
  )
}

function PrivateLayout({
  account: { ladderSession },
  logout,
  onLogout,
}: {
  account: AccountLadderState
  logout: LogoutState
  onLogout: () => void
}) {
  const { updateDisplayName } = useAuth()
  const isHealth = useMatch('/health') !== null
  const { snapshot, readError, notice, refresh } = ladderSession.progress
  const isSigningOut = logout.status === 'pending'

  return (
    <div className="private-route">
      <Header
        sectionNavigation={<LadderSelector />}
        onDisplayNameChange={updateDisplayName}
        navigation={
          <button
            className="site-header__control site-header__control--filled private-route__logout"
            type="button"
            disabled={isSigningOut}
            onClick={onLogout}
          >
            {isSigningOut ? 'Logging out…' : 'Log out'}
          </button>
        }
      />
      {logout.status === 'failed' && (
        <p className="private-route__logout-error" role="alert">
          {logout.message}
        </p>
      )}
      {!isHealth && !snapshot ? (
        <RoutePanel
          title={readError ? 'Could not load progress' : 'Loading progress…'}
          busy={!readError}
        >
          {readError && (
            <button
              className="route-panel__retry"
              type="button"
              onClick={refresh}
            >
              Try again
            </button>
          )}
        </RoutePanel>
      ) : (
        <>
          {!isHealth && (readError || notice) && (
            <div className="private-route__logout-error">
              <p role="alert">{notice ?? readError}</p>
              {readError && notice && <p>{readError}</p>}
              <button
                className="route-panel__retry"
                type="button"
                onClick={refresh}
              >
                Refresh progress
              </button>
            </div>
          )}
          <Outlet context={ladderSession} />
        </>
      )}
    </div>
  )
}
