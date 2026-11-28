// auth/useAuth.ts
import { useCallback, useEffect, useState } from 'react'
import { loadAuthToken, setAuthToken } from '../api/client'

export const DEMO_USERS = [
  { token: 'token-ivan', label: 'Иван' },
  { token: 'token-anna', label: 'Анна' },
  { token: 'token-petr', label: 'Пётр' },
] as const

const KEY = 'skillmatch_token'

export function useAuth() {
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    loadAuthToken()
    setToken(localStorage.getItem(KEY))
  }, [])

  const login = useCallback((t: string) => {
    setAuthToken(t)
    setToken(t)
  }, [])

  const logout = useCallback(() => {
    setAuthToken(null)
    setToken(null)
  }, [])

  const label = DEMO_USERS.find((u) => u.token === token)?.label ?? null

  return { token, label, login, logout }
}