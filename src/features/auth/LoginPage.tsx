import { useEffect, useState } from "react"
import { Navigate, useLocation, useNavigate } from "react-router"
import { useMutation } from "@tanstack/react-query"

import { Eye, EyeOff } from "lucide-react"

import { ApiError } from "@/api/client"
import { LoadingBar } from "@/components/LoadingBar"
import { Spinner } from "@/components/Spinner"
import { RobowareMark } from "@/components/RobowareMark"
import { Button } from "@/components/ui/button"
import { ErrorBanner, Field, TextInput } from "@/components/ui/field"
import { useAuth } from "@/features/auth/session"
import { Splash } from "@/app/guards"
import { ThemeToggle } from "@/app/ThemeToggle"

/**
 * Operator sign-in. The page is a light chassis plate with a dot-matrix
 * backdrop; the card is the only white surface and the carbon band is the
 * terminal face. Two fields, one action.
 */
export function LoginPage() {
  const { status, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? "/"

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [slow, setSlow] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const mutation = useMutation({
    mutationFn: () => login(username, password),
    retry: 0,
    onSuccess: () => navigate(from, { replace: true }),
    onError: (cause) => {
      if (cause instanceof ApiError) {
        setError(
          cause.code === "INVALID_CREDENTIALS"
            ? "Invalid username or password."
            : cause.message,
        )
        return
      }
      setError("Could not reach the server. Check that the API is running.")
    },
  })

  useEffect(() => {
    if (!mutation.isPending) {
      return
    }
    // Free-tier APIs can take a minute to wake; say so instead of looking dead.
    const timer = window.setTimeout(() => setSlow(true), 4000)
    return () => {
      window.clearTimeout(timer)
      setSlow(false)
    }
  }, [mutation.isPending])

  if (status === "loading") {
    return <Splash />
  }
  if (status === "authenticated") {
    return <Navigate to={from} replace />
  }

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#E9EDF2] dark:bg-[#07090D]">
      {/* A quiet dot field and a warm signal bloom behind the card. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-30 dark:opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in srgb, var(--muted-foreground) 38%, transparent) 1.1px, transparent 1.1px)",
            backgroundSize: "24px 24px",
            maskImage:
              "radial-gradient(ellipse 82% 74% at 50% 48%, black 5%, rgba(0,0,0,0.5) 52%, transparent 88%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 82% 74% at 50% 48%, black 5%, rgba(0,0,0,0.5) 52%, transparent 88%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 44% 38% at 50% 46%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 72%)",
          }}
        />
      </div>

      <header className="relative z-10 h-14 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <span className="flex min-w-0 items-center gap-2.5">
            <RobowareMark />
            <span className="truncate text-sm font-bold tracking-tight text-foreground">
              ROBOWARE
            </span>
          </span>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="tech-label whitespace-nowrap text-muted-strong">
              <span className="hidden sm:inline">OPERATOR TERMINAL </span>
              <span className="text-muted-foreground">
                <span className="hidden sm:inline">// </span>SEC-01
              </span>
            </span>
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 pt-4 pb-16">
        <div className="w-full max-w-[420px]">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_40px_-12px_rgba(15,23,42,0.18)] ring-1 ring-black/[0.03] dark:shadow-[0_12px_48px_-12px_rgba(0,0,0,0.55)] dark:ring-white/[0.04]">
            <div className="relative flex h-14 items-center justify-between border-b border-border bg-muted/60 px-5 dark:bg-[#181C24]">
              <LoadingBar active={mutation.isPending} />
              <span className="tech-label text-muted-strong">SECURE ACCESS</span>
              <span className="flex items-center gap-2" aria-hidden="true">
                <span className="h-px w-6 bg-border-strong" />
                <span className="size-1.5 rounded-full bg-accent" />
              </span>
            </div>

            <div className="p-6 sm:p-7">
              <h1 className="text-[26px] leading-tight font-semibold tracking-tight text-foreground">
                Sign in
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Authenticate to open the floor map and telemetry.
              </p>

              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault()
                  setError(null)
                  mutation.mutate()
                }}
              >
                <Field label="Username" htmlFor="login-username">
                  <TextInput
                    id="login-username"
                    name="username"
                    autoComplete="username"
                    autoFocus
                    required
                    spellCheck={false}
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="h-11 font-mono"
                  />
                </Field>

                <Field label="Password" htmlFor="login-password">
                  <div className="relative">
                    <TextInput
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="h-11 pr-11 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      aria-controls="login-password"
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-[10px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </Field>

                <ErrorBanner message={error} />

                <Button
                  type="submit"
                  variant="login"
                  className="w-full hover:opacity-100"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? <Spinner /> : null}
                  {mutation.isPending ? "Signing in…" : "Sign in"}
                </Button>

                {slow ? (
                  <p
                    role="status"
                    className="flex items-start gap-2 rounded-[10px] border border-border bg-background-raised px-3 py-2 text-[11px] leading-relaxed text-muted-strong"
                  >
                    <span className="live-dot mt-1 shrink-0" aria-hidden="true" />
                    Waking the server… the first request can take up to a minute.
                  </p>
                ) : null}
              </form>
            </div>

            <div className="border-t border-border px-6 py-3 text-center text-[11px] text-muted-foreground">
              Access is role-gated on the API.
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
