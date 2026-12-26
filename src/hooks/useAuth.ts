import { useCallback, useEffect, useState } from 'react'
import { authApi } from '../api/auth.api'
import type { ApiUser } from '../types/api'

export function useAuth() {
  const [user, setUser] = useState<ApiUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const { user: current } = await authApi.me()
      setUser(current)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login = useCallback(async (email: string, password: string) => {
    const { user: loggedIn } = await authApi.login({ email, password })
    setUser(loggedIn)
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string, role: 'MEMBER' | 'ADMIN' = 'MEMBER') => {
      const { user: registered } = await authApi.register({ name, email, password, role })
      setUser(registered)
    },
    [],
  )

  const logout = useCallback(async () => {
    await authApi.logout()
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (input: { name?: string; email?: string }) => {
    const { user: updated } = await authApi.updateProfile(input)
    setUser(updated)
    return updated
  }, [])

  return { user, loading, login, register, logout, updateProfile, refresh }
}

