import { useState, type ReactNode } from 'react'
import { Navigate, Outlet, useMatch, useOutletContext } from 'react-router'
import Header from '../components/Header/Header'
import LadderSelector from '../components/LadderSelector/LadderSelector'
import RoutePanel from '../components/RoutePanel/RoutePanel'
import { createExampleTaskData } from '../config/exampleTasks'
import { useAuth } from '../hooks/useAuth'
import { useDailyQuote } from '../hooks/useDailyQuote'
import type { LadderSession } from '../hooks/useLadderSession'
import { useLocalDateKey } from '../hooks/useLocalDateKey'
import type { HealthCheck } from '../types/health'
import type { Task } from '../types/task'
import { isTaskCompleted, updateTaskCompletion } from '../utils/taskCompletions'
import { addTask, archiveTask, renameTaskTitle } from '../utils/tasks'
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
  displayName: string | undefined
  setDisplayName: (name: string) => void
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
  const [displayName, setDisplayName] = useState<string>()
  const { dateKey: today, syncDate } = useLocalDateKey()
  const [sessionStartedOn] = useState(today)
  const [taskData, setTaskData] = useState(() =>
    createExampleTaskData(userId, new Date()),
  )
  const [taskDrafts, setTaskDrafts] = useState<LadderSession['taskDrafts']>({})
  const [healthChecks, setHealthChecks] = useState<readonly HealthCheck[]>([])
  const { quoteState, revealQuote } = useDailyQuote(today, syncDate)

  const ladderSession: LadderSession = {
    today,
    sessionStartedOn,
    taskData,
    createTask: (ladder, title) => {
      const task: Task = {
        id: crypto.randomUUID(),
        user_id: userId,
        ladder,
        title,
        created_at: new Date().toISOString(),
        archived_at: null,
      }
      setTaskData((data) => addTask(data, task))
    },
    renameTask: (taskId, title) => {
      const date = syncDate()
      setTaskData((data) => renameTaskTitle(data, userId, taskId, title, date))
    },
    archiveTask: (taskId) => {
      const now = new Date()
      syncDate(now)
      setTaskData((data) => archiveTask(data, userId, taskId, now))
    },
    toggleTaskCompleted: (taskId) => {
      const date = syncDate()
      setTaskData((data) =>
        updateTaskCompletion(
          data,
          taskId,
          date,
          !isTaskCompleted(data.completions, taskId, date),
        ),
      )
    },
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
        account: { ladderSession, displayName, setDisplayName },
      }}
    />
  )
}

function PrivateLayout({
  account: { ladderSession, displayName, setDisplayName },
  logout,
  onLogout,
}: {
  account: AccountLadderState
  logout: LogoutState
  onLogout: () => void
}) {
  const isSigningOut = logout.status === 'pending'

  return (
    <div className="private-route">
      <Header
        sectionNavigation={<LadderSelector />}
        displayName={displayName}
        onDisplayNameChange={setDisplayName}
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
      <Outlet context={ladderSession} />
    </div>
  )
}
