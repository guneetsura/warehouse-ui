import { useEffect, useState } from "react"
import { Navigate, Outlet, useLocation } from "react-router"

import { useAuth } from "@/features/auth/session"
import type { Role } from "@/api/client"

export function Splash() {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 4000)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div
      role="status"
      className="enter-fade flex min-h-dvh flex-col items-center justify-center gap-2 p-6 text-sm text-muted-foreground"
    >
      <span>Loading the warehouse…</span>
      {slow ? (
        <span className="text-xs">Waking the server; this free tier sleeps when idle.</span>
      ) : null}
    </div>
  )
}

export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === "loading") {
    return <Splash />
  }
  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

// Convenience only: hiding a route never protects data. The API enforces every
// role rule, so a user who forces this route still gets 403 responses.
export function RequireRole({ roles }: { roles: Role[] }) {
  const { user } = useAuth()
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
