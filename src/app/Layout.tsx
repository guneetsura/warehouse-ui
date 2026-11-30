import { NavLink, Outlet } from "react-router"
import { Activity, LogOut, Map as MapIcon, Truck, Users, Warehouse } from "lucide-react"
import type { ComponentType } from "react"

import { useAuth } from "@/features/auth/AuthProvider"
import type { Role } from "@/api/client"
import { cn } from "@/lib/utils"

type NavItem = {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  roles: Role[]
}

const ALL: Role[] = ["ADMIN", "AUDITOR", "TECHNICIAN"]

const NAV: NavItem[] = [
  { to: "/", label: "Map", icon: MapIcon, roles: ALL },
  { to: "/shuttle", label: "Shuttle", icon: Truck, roles: ALL },
  { to: "/dashboard", label: "Dashboard", icon: Activity, roles: ["ADMIN", "AUDITOR"] },
  { to: "/users", label: "Users", icon: Users, roles: ["ADMIN"] },
]

export function Layout() {
  const { user, logout } = useAuth()
  const items = user ? NAV.filter((item) => item.roles.includes(user.role)) : []

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <NavLink to="/" className="flex items-center gap-2 font-semibold">
            <Warehouse className="size-5" aria-hidden="true" />
            <span>Warehouse</span>
          </NavLink>

          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors",
                    isActive
                      ? "bg-muted font-medium text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {user?.username}
            </span>
            <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">
              {user?.role}
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 md:pb-10">
        <Outlet />
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background md:hidden"
        aria-label="Main"
      >
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          {items.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex flex-col items-center gap-0.5 py-2 text-xs",
                    isActive ? "font-medium text-foreground" : "text-muted-foreground",
                  )
                }
              >
                <Icon className="size-5" aria-hidden="true" />
                {item.label}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
