import { useEffect, useState, type ReactNode } from 'react'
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
import { useDailyResource } from '../hooks/useDailyResource'
import type { LadderSession } from '../hooks/useLadderSession'
import { useProgress } from '../hooks/useProgress'
import { healthResource, quoteResource } from '../utils/dailyLadderApi'
import './AuthRoutes.css'

export function AuthSessionBoundary() {
  const { isLoading, sessionError, retrySession } = useAuth()
  const context = useOutletContext<LadderRouteContext>()

  if (isLoading || sessionError) {
    return (
      <RoutePanel
        title={
          isLoading
            ? 'Checking your session…'
            : 'Could not restore your session'
        }
        busy={isLoading}
        progressive
      >
        {sessionError && (
          <>
            <p role="alert">{sessionError}</p>
            <button
              className="route-panel__retry"
              type="button"
              onClick={retrySession}
            >
              Try again
            </button>
          </>
        )}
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
  confirmation: string | undefined
  confirmAction: (message: string) => void
}

const cardConfirmations = {
  create: 'Card created.',
  rename: 'Card renamed.',
  delete: 'Card deleted.',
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
    <AccountLadderSession key={userId} context={context} />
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

function AccountLadderSession({ context }: { context: LadderRouteContext }) {
  const { pathname } = useLocation()
  const isHome = useMatch('/') !== null
  const isLifePath = useMatch('/life') !== null
  const isLife = isHome || isLifePath
  const isHealth = useMatch('/health') !== null
  const [confirmation, setConfirmation] = useState<{ message: string }>()

  useEffect(() => {
    if (!confirmation) return
    const timer = window.setTimeout(() => {
      setConfirmation((current) =>
        current === confirmation ? undefined : current,
      )
    }, 3000)
    return () => window.clearTimeout(timer)
  }, [confirmation])

  function confirmAction(message: string) {
    setConfirmation({ message })
  }

  const progress = useProgress(
    isLife || isHealth || /^\/(?:activities|learning)\/?$/iu.test(pathname)
      ? pathname
      : null,
    (change) =>
      confirmAction(
        change.kind === 'check'
          ? change.checked
            ? 'Card marked complete.'
            : 'Card marked incomplete.'
          : cardConfirmations[change.kind],
      ),
  )
  const health = useDailyResource(
    healthResource,
    isLife || isHealth ? pathname : null,
    progress.snapshot,
    progress.refresh,
    () => confirmAction('Health goal updated.'),
  )
  const quote = useDailyResource(
    quoteResource,
    isLife ? pathname : null,
    progress.snapshot,
    progress.refresh,
  )
  const [taskDrafts, setTaskDrafts] = useState<LadderSession['taskDrafts']>({})

  const ladderSession: LadderSession = {
    progress,
    taskDrafts,
    setTaskDraft: (key, draft) =>
      setTaskDrafts((drafts) => ({ ...drafts, [key]: draft })),
    health,
    quote,
  }

  return (
    <Outlet
      context={{
        ...context,
        account: {
          ladderSession,
          confirmation: confirmation?.message,
          confirmAction,
        },
      }}
    />
  )
}

function PrivateLayout({
  account: { ladderSession, confirmation, confirmAction },
  logout,
  onLogout,
}: {
  account: AccountLadderState
  logout: LogoutState
  onLogout: () => void
}) {
  const { updateDisplayName } = useAuth()
  const { snapshot, readError, notice, refresh, retryRead } =
    ladderSession.progress
  const { pathname } = useLocation()
  const isSigningOut = logout.status === 'pending'

  async function saveDisplayName(name: string) {
    const error = await updateDisplayName(name)
    if (error === null) confirmAction('Name updated.')
    return error
  }

  return (
    <div className="private-route">
      <Header
        sectionNavigation={<LadderSelector />}
        onDisplayNameChange={saveDisplayName}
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
      {!snapshot ? (
        <RoutePanel
          key={pathname}
          title={readError ? 'Could not load progress' : 'Loading progress…'}
          busy={!readError}
          progressive
        >
          {readError && (
            <button
              className="route-panel__retry"
              type="button"
              onClick={retryRead}
            >
              Try again
            </button>
          )}
        </RoutePanel>
      ) : (
        <>
          {(readError || notice) && (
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
      <div className="private-route__confirmation" role="status">
        {confirmation}
      </div>
    </div>
  )
}
