import { Suspense } from "react"
import { useIsFetching } from "@tanstack/react-query"
import { NavLink, Outlet, useLocation } from "react-router"
import { Activity, LogOut, Map as MapIcon, Truck, Users } from "lucide-react"
import type { ComponentType } from "react"

import type { Role } from "@/api/client"
import { LoadingBar } from "@/components/LoadingBar"
import { RobowareMark } from "@/components/RobowareMark"
import { useAuth } from "@/features/auth/session"
import { cn } from "@/lib/utils"

import { ThemeToggle } from "./ThemeToggle"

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
  const location = useLocation()
  // Only a query that has never resolved counts: the 3 s map poll stays quiet.
  const pending = useIsFetching({
    predicate: (query) => query.state.status === "pending",
  })
  const items = user ? NAV.filter((item) => item.roles.includes(user.role)) : []

  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 h-14 border-b border-border bg-card/95 backdrop-blur">
        <LoadingBar active={pending > 0} />
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-2 px-4 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
              <RobowareMark />
              <span className="text-sm font-bold tracking-tight text-foreground">
                ROBOWARE
              </span>
            </NavLink>
          </div>

          <nav
            aria-label="Main"
            className="hidden shrink-0 items-center gap-1 justify-self-center rounded-[8px] border border-border/60 bg-muted/70 p-1 md:flex"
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
                      "press relative flex items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] font-medium whitespace-nowrap after:absolute after:-inset-y-2 after:inset-x-0 after:content-[''] lg:px-3",
                      isActive
                        ? "bg-background text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.08)] dark:bg-[#222731] dark:text-white dark:shadow-none"
                        : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className="size-[15px]" aria-hidden="true" />
                      <span>{item.label}</span>
                      {isActive ? (
                        <span
                          className="absolute inset-x-3 bottom-0 h-0.5 bg-[#FF5500]"
                          aria-hidden="true"
                        />
                      ) : null}
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>

          <div className="ml-auto flex min-w-0 items-center gap-2 lg:ml-0 lg:justify-self-end">
            <ThemeToggle />
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <div className="flex min-w-0 items-center gap-2">
              <span className="hidden max-w-24 truncate font-mono text-[13px] text-foreground xl:inline">
                {user?.username}
              </span>
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-none font-medium tracking-[0.06em] text-muted-strong uppercase">
                {user?.role}
              </span>
            </div>
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Sign out"
              title="Sign out"
              className="press relative inline-flex h-8 w-8 shrink-0 items-center justify-center gap-2 rounded-md px-0 text-xs font-medium whitespace-nowrap text-muted-foreground after:absolute after:-inset-2 after:content-[''] hover:bg-red-500/10 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:w-auto lg:px-2.5 dark:hover:text-red-400"
            >
              <LogOut className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:px-6 md:py-7 md:pb-10"
      >
        <Suspense
          fallback={
            <div role="status" className="panel px-4 py-6 text-xs text-muted-foreground">
              Loading module…
            </div>
          }
        >
          {/* Keying on the path replays the 180 ms fade-and-rise per route. */}
          <div key={location.pathname} className="enter-rise">
            <Outlet />
          </div>
        </Suspense>
      </main>

      {/* The mobile tab bar is deliberately the last Main nav in the DOM. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div
          className="mx-auto grid w-full max-w-7xl"
          style={{
            gridTemplateColumns: `repeat(${Math.max(items.length, 1)}, minmax(0, 1fr))`,
          }}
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
                    "press relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold tracking-[0.08em] uppercase",
                    isActive ? "text-primary" : "text-muted-strong",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span
                        className="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon className="size-[18px]" aria-hidden="true" />
                    <span className="max-w-full truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
