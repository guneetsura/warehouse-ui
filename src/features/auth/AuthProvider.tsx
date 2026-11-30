import { useCallback, useEffect, useMemo, useState } from "react"
import type { ReactNode } from "react"
import { useQueryClient } from "@tanstack/react-query"

import {
  api,
  clearMapCache,
  clearToken,
  getToken,
  loginRequest,
  onUnauthorized,
  storeToken,
  type SessionUser,
} from "@/api/client"
import { AuthContext, type Session, type Status } from "@/features/auth/session"

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<Status>(() => (getToken() ? "loading" : "anonymous"))
  const [user, setUser] = useState<SessionUser | null>(null)

  const forget = useCallback(() => {
    clearToken()
    clearMapCache()
    queryClient.clear()
    setUser(null)
    setStatus("anonymous")
  }, [queryClient])

  useEffect(() => {
    let active = true
    let timer: number | undefined
    if (!getToken()) {
      // No token: the initial state is already "anonymous", so nothing to do.
      return
    }

    // A rejected fetch here is usually a sleeping free-tier server, not a
    // revoked token: retry, and only forget when the API answers 401/403.
    const tryOnce = async (attempt: number) => {
      let data: SessionUser | undefined
      let httpStatus: number | undefined
      try {
        const result = await api.GET("/api/v1/auth/me/")
        data = result.data as SessionUser | undefined
        httpStatus = result.response.status
      } catch {
        httpStatus = undefined
      }
      if (!active) {
        return
      }
      if (data) {
        setUser(data)
        setStatus("authenticated")
        return
      }
      if (httpStatus === 401 || httpStatus === 403) {
        forget()
        return
      }
      if (attempt < 2) {
        timer = window.setTimeout(() => void tryOnce(attempt + 1), 800 * (attempt + 1))
        return
      }
      // Still unreachable. Keep the token so a reload can finish the job, and
      // show the login screen, which carries the "Waking the server" state.
      setStatus("anonymous")
    }

    void tryOnce(0)
    return () => {
      active = false
      if (timer !== undefined) {
        window.clearTimeout(timer)
      }
    }
  }, [forget])

  useEffect(() => onUnauthorized(forget), [forget])

  const login = useCallback(
    async (username: string, password: string) => {
      const response = await loginRequest(username, password)
      storeToken(response.token)
      clearMapCache()
      setUser(response.user)
      setStatus("authenticated")
      return response.user
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      await api.POST("/api/v1/auth/logout/")
    } catch {
      // The local session is dropped either way.
    }
    forget()
  }, [forget])

  const value = useMemo<Session>(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

