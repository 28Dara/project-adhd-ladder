import { useContext } from 'react'
import { CurrentUserContext } from '../context/authContextValue'

export function useAuth() {
  const auth = useContext(CurrentUserContext)

  if (!auth) {
    throw new Error('useAuth must be used within AuthProvider')
  }

  return auth
}
