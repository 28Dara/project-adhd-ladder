import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthApiError } from '../utils/authApi'
import {
  changeCard,
  getProgress,
  type CardChange,
  type ProgressSnapshot,
} from '../utils/progressApi'
import { useAuth } from './useAuth'

const readFailure = 'Could not refresh your progress. Try again.'

export function useProgress(
  route: string | null,
  onWriteSuccess: (change: CardChange) => void,
) {
  const { requestAuthenticated } = useAuth()
  const [snapshot, setSnapshot] = useState<ProgressSnapshot | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const current = useRef<ProgressSnapshot | null>(null)
  const scope = useRef<AbortController | null>(null)
  const readVersion = useRef(0)
  const saving = useRef(false)
  const requiresRefresh = useRef(false)
  const uncertainCreates = useRef(new Map<string, Set<string>>())

  useEffect(() => {
    const controller = new AbortController()
    scope.current = controller
    return () => controller.abort()
  }, [requestAuthenticated])

  const accept = useCallback((next: ProgressSnapshot) => {
    const previous = current.current
    if (
      previous &&
      (next.revision < previous.revision ||
        next.activeDate < previous.activeDate)
    ) {
      return previous
    }
    if (previous && next.dayToken !== previous.dayToken)
      uncertainCreates.current.clear()
    current.current = next
    setSnapshot(next)
    return next
  }, [])

  const refresh = useCallback(async () => {
    const signal = scope.current?.signal
    if (!signal || signal.aborted) return null
    const version = ++readVersion.current
    try {
      const next = await getProgress(requestAuthenticated, signal)
      if (signal.aborted) return null
      const confirmed = accept(next)
      if (version === readVersion.current) {
        requiresRefresh.current = false
        setReadError(null)
      }
      return confirmed
    } catch {
      if (!signal.aborted && version === readVersion.current)
        setReadError(readFailure)
      return null
    }
  }, [accept, requestAuthenticated])

  useEffect(() => {
    if (!route) return
    const load = () => {
      void refresh()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    load()
    window.addEventListener('focus', load)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('focus', load)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [route, refresh])

  async function mutate(change: CardChange): Promise<boolean> {
    const signal = scope.current?.signal
    const source = current.current
    if (!signal || signal.aborted || !source || saving.current) return false
    if (requiresRefresh.current) {
      setNotice('Refresh progress before making another change.')
      return false
    }

    const create = change.kind === 'create' ? change : null
    const titleKey = create?.title.trim().toUpperCase()
    const key = create && `${source.dayToken}:${create.ladder}:${titleKey}`
    const existingIds = key && uncertainCreates.current.get(key)
    function foundCreatedCard(
      next: ProgressSnapshot | null,
      before: Set<string>,
    ) {
      return Boolean(
        next &&
        create &&
        next[create.ladder].cards.some(
          (card) =>
            !before.has(card.id) && card.title.toUpperCase() === titleKey,
        ),
      )
    }
    if (key && existingIds) {
      const found = foundCreatedCard(source, existingIds)
      setNotice(
        found
          ? null
          : 'This creation is still unconfirmed. Refresh progress to check its result.',
      )
      return found
    }

    saving.current = true
    setIsSaving(true)
    setNotice(null)
    try {
      const confirmed = await changeCard(
        requestAuthenticated,
        change,
        source.dayToken,
        signal,
      )
      if (signal.aborted) return false
      accept(confirmed)
      setReadError(null)
      onWriteSuccess(change)
      return true
    } catch (error) {
      if (
        signal.aborted ||
        (error instanceof DOMException && error.name === 'AbortError')
      )
        return false
      const status = error instanceof AuthApiError ? error.status : undefined
      const dayChanged =
        error instanceof AuthApiError && error.code === 'DAY_CHANGED'
      const uncertain = status === undefined || status >= 500 || status === 408
      let before: Set<string> | undefined
      if (
        uncertain &&
        create &&
        key &&
        current.current?.dayToken === source.dayToken
      ) {
        before = new Set(source[create.ladder].cards.map(({ id }) => id))
        uncertainCreates.current.set(key, before)
      }
      if (uncertain || dayChanged || status === 404 || status === 409) {
        requiresRefresh.current = true
        const updated = await refresh()
        if (signal.aborted) return false
        if (before && foundCreatedCard(updated, before)) return true
      }
      setNotice(
        dayChanged
          ? 'The day changed. Review your progress before submitting again.'
          : uncertain
            ? 'The change could not be confirmed. Check your refreshed progress before trying again.'
            : 'The change was not accepted. Check your progress and try again.',
      )
      return false
    } finally {
      if (!signal.aborted) {
        saving.current = false
        setIsSaving(false)
      }
    }
  }

  function retryRead() {
    setReadError(null)
    void refresh()
  }

  return { snapshot, readError, notice, isSaving, refresh, retryRead, mutate }
}
