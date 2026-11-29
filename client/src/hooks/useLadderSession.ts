import { useOutletContext } from 'react-router'
import type { HealthCheck, HealthGoalId } from '../types/health'
import type { DailyQuoteState } from '../types/quote'
import type { TaskLadder } from '../types/task'
import type { useProgress } from './useProgress'

type TaskDraftKey = `create:${TaskLadder}` | `rename:${string}`

export interface LadderSession {
  today: string
  sessionStartedOn: string
  progress: ReturnType<typeof useProgress>
  taskDrafts: Partial<Record<TaskDraftKey, string>>
  setTaskDraft: (key: TaskDraftKey, draft: string | undefined) => void
  healthChecks: readonly HealthCheck[]
  toggleHealthGoal: (goalId: HealthGoalId) => void
  quoteState: DailyQuoteState
  revealQuote: () => Promise<void>
}

export function useLadderSession() {
  return useOutletContext<LadderSession>()
}
