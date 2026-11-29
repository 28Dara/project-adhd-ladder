import { getLocalDateKey } from '../utils/dates'
import { useAuth } from './useAuth'
import { useLadderSession } from './useLadderSession'

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export function useRegistrationDate(calendar: 'account' | 'device' = 'device') {
  const { session } = useAuth()
  const { sessionStartedOn } = useLadderSession()
  const createdAt = session?.user.createdAt
  const registeredAt = createdAt ? new Date(createdAt) : undefined

  if (registeredAt && !Number.isNaN(registeredAt.getTime())) {
    if (calendar === 'account' && session) {
      const timeZone = session.user.timeZone
      return {
        date: new Intl.DateTimeFormat('sv-SE', { timeZone }).format(
          registeredAt,
        ),
        label: new Intl.DateTimeFormat('en-US', {
          timeZone,
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(registeredAt),
        isSimulated: false,
      }
    }
    return {
      date: getLocalDateKey(registeredAt),
      label: dateFormatter.format(registeredAt),
      isSimulated: false,
    }
  }

  const localDate = new Date(`${sessionStartedOn}T12:00:00`)
  return {
    date: sessionStartedOn,
    label: `${dateFormatter.format(localDate)} (simulated)`,
    isSimulated: true,
  }
}
