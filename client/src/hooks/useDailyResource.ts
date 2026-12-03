import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthApiError } from '../utils/authApi'
import type { DailyResource } from '../utils/dailyLadderApi'
import type { ProgressSnapshot } from '../utils/progressApi'
import { useAuth } from './useAuth'

function hasExpired(
  value: { expiresAt?: string } | null | undefined,
  now: number,
) {
  return Boolean(value?.expiresAt && Date.parse(value.expiresAt) <= now)
}

export function useDailyResource<
  T extends { date: string; dayToken?: string; expiresAt?: string } | null,
  Change,
>(
  resource: DailyResource<T, Change>,
  route: string | null,
  progress: Pick<ProgressSnapshot, 'activeDate' | 'dayToken'> | null,
  refreshProgress: () => Promise<ProgressSnapshot | null>,
  onWriteSuccess?: () => void,
) {
  const { requestAuthenticated } = useAuth()
  const date = progress?.activeDate
  const token = progress?.dayToken
  const [confirmed, setConfirmed] = useState<{ token: string; value: T }>()
  const [readError, setReadError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [pending, setPending] = useState<{
    token: string
    route: string
    id: symbol
  }>()
  const current = useRef<{
    controller: AbortController
    order: number
    saving: boolean
  } | null>(null)

  const matchesDay = useCallback(
    (value: T) =>
      value === null ||
      (value.date === date && (!value.dayToken || value.dayToken === token)),
    [date, token],
  )

  const invalidateExpired = useCallback(() => {
    const now = Date.now()
    setConfirmed((entry) => (hasExpired(entry?.value, now) ? undefined : entry))
  }, [])

  const refresh = useCallback(async () => {
    const scope = current.current
    if (
      !scope ||
      !token ||
      !route ||
      scope.saving ||
      scope.controller.signal.aborted
    )
      return
    invalidateExpired()
    const { signal } = scope.controller
    const order = ++scope.order
    try {
      const value = await resource.read(requestAuthenticated, signal)
      if (signal.aborted || order !== scope.order) return
      if (hasExpired(value, Date.now())) {
        invalidateExpired()
        setReadError(`Could not load ${resource.label}. Try again.`)
        return
      }
      if (!matchesDay(value)) {
        setConfirmed(undefined)
        const latest = await refreshProgress()
        if (
          !signal.aborted &&
          order === scope.order &&
          (!latest || latest.dayToken === token)
        ) {
          setReadError(`Could not synchronize ${resource.label}. Try again.`)
        }
        return
      }
      setConfirmed({ token, value })
      setReadError(undefined)
    } catch {
      if (!signal.aborted && order === scope.order) {
        setReadError(`Could not load ${resource.label}. Try again.`)
      }
    }
  }, [
    invalidateExpired,
    matchesDay,
    refreshProgress,
    requestAuthenticated,
    resource,
    route,
    token,
  ])

  useEffect(() => {
    if (!route || !token) return
    const controller = new AbortController()
    current.current = { controller, order: 0, saving: false }
    const load = () => {
      void refresh()
    }
    const timer = window.setTimeout(load, 0)
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    window.addEventListener('focus', load)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      window.removeEventListener('focus', load)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [route, token, refresh])

  async function mutate(change: Change) {
    const scope = current.current
    if (
      !scope ||
      !token ||
      !route ||
      scope.saving ||
      scope.controller.signal.aborted
    )
      return
    const { signal } = scope.controller
    scope.saving = true
    scope.order += 1
    const id = Symbol()
    setPending({ token, route, id })
    setNotice(undefined)
    try {
      const value = await resource.write(
        requestAuthenticated,
        signal,
        token,
        change,
      )
      if (signal.aborted) return
      if (!matchesDay(value) || hasExpired(value, Date.now()))
        throw new AuthApiError(409, 'DAY_CHANGED')
      setConfirmed({ token, value })
      setReadError(undefined)
      onWriteSuccess?.()
      void refreshProgress()
    } catch (error) {
      if (signal.aborted) return
      const changed =
        error instanceof AuthApiError && error.code === 'DAY_CHANGED'
      setNotice(
        changed
          ? 'The day changed. Review the updated state before trying again.'
          : error instanceof AuthApiError && error.status === 502
            ? 'The quote provider is unavailable. Try again.'
            : `Could not confirm ${resource.label}. Try again.`,
      )
      if (changed) setConfirmed(undefined)
      await refreshProgress()
      if (!signal.aborted) {
        scope.saving = false
        await refresh()
      }
    } finally {
      scope.saving = false
      setPending((value) => (value?.id === id ? undefined : value))
    }
  }

  const value = confirmed?.token === token ? confirmed?.value : undefined
  const expiresAt = value?.expiresAt
  useEffect(() => {
    if (!route || !expiresAt) return
    // Expire the visible quote even if the revalidation fails.
    const timer = window.setTimeout(
      () => {
        invalidateExpired()
        void refreshProgress()
        void refresh()
      },
      Math.max(0, Date.parse(expiresAt) - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [expiresAt, invalidateExpired, refresh, refreshProgress, route])

  function retryRead() {
    setReadError(undefined)
    void refresh()
  }

  return {
    value,
    readError,
    notice,
    isSaving: Boolean(
      pending && pending.token === token && pending.route === route,
    ),
    refresh,
    retryRead,
    mutate,
  }
}
