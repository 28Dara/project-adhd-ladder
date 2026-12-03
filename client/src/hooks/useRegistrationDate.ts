import { useAuth } from './useAuth'

export function useRegistrationDate() {
  const { user } = useAuth()
  if (!user) throw new Error('A verified account is required.')
  const registeredAt = new Date(user.createdAt)
  const timeZone = user.timeZone
  return {
    date: new Intl.DateTimeFormat('sv-SE', { timeZone }).format(registeredAt),
    label: new Intl.DateTimeFormat('en-US', {
      timeZone,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(registeredAt),
  }
}
