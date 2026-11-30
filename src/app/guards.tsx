import { Navigate, Outlet, useLocation } from "react-router"

import { useAuth } from "@/features/auth/AuthProvider"
import type { Role } from "@/api/client"

export function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6 text-sm text-muted-foreground">
      Loading the warehouse…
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
