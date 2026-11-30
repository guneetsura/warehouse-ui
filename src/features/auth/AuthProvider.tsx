import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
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

type Status = "loading" | "anonymous" | "authenticated"

type Session = {
  status: Status
  user: SessionUser | null
  login: (username: string, password: string) => Promise<SessionUser>
  logout: () => Promise<void>
}

const AuthContext = createContext<Session | null>(null)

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
    if (!getToken()) {
      // No token: the initial state is already "anonymous", so nothing to do.
      return
    }
    api
      .GET("/api/v1/auth/me/")
      .then(({ data, error }) => {
        if (!active) {
          return
        }
        if (data) {
          setUser(data)
          setStatus("authenticated")
          return
        }
        if (error) {
          // The token is stale, revoked or the user was deactivated.
          forget()
        }
      })
      .catch(() => {
        if (active) {
          forget()
        }
      })
    return () => {
      active = false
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

export function useAuth(): Session {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider")
  }
  return context
}
