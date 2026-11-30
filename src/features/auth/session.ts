import { createContext, useContext } from "react"

import type { SessionUser } from "@/api/client"

export type Status = "loading" | "anonymous" | "authenticated"

export type Session = {
  status: Status
  user: SessionUser | null
  login: (username: string, password: string) => Promise<SessionUser>
  logout: () => Promise<void>
}

export const AuthContext = createContext<Session | null>(null)

export function useAuth(): Session {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider")
  }
  return context
}
