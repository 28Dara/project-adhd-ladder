import { useOutletContext } from 'react-router'
import type { TaskLadder } from '../types/task'
import type {
  HealthToday,
  HealthGoalChange,
  QuoteToday,
} from '../utils/dailyLadderApi'
import type { useDailyResource } from './useDailyResource'
import type { useProgress } from './useProgress'

type TaskDraftKey = `create:${TaskLadder}` | `rename:${string}`

export interface LadderSession {
  progress: ReturnType<typeof useProgress>
  taskDrafts: Partial<Record<TaskDraftKey, string>>
  setTaskDraft: (key: TaskDraftKey, draft: string | undefined) => void
  health: ReturnType<typeof useDailyResource<HealthToday, HealthGoalChange>>
  quote: ReturnType<typeof useDailyResource<QuoteToday | null, void>>
}

export function useLadderSession() {
  return useOutletContext<LadderSession>()
}
