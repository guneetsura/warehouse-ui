import { useEffect, useState } from "react"
import { Navigate, useLocation, useNavigate } from "react-router"
import { useMutation } from "@tanstack/react-query"

import { ApiError } from "@/api/client"
import { Button } from "@/components/ui/button"
import { ErrorBanner, Field, TextInput } from "@/components/ui/field"
import { useAuth } from "@/features/auth/AuthProvider"
import { Splash } from "@/app/guards"

export function LoginPage() {
  const { status, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? "/"

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [slow, setSlow] = useState(false)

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
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-background p-6 shadow-sm">
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight">Warehouse</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to see the floor, the dashboard and the shuttle.
          </p>
        </div>

        <form
          className="space-y-4"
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
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </Field>

          <Field label="Password" htmlFor="login-password">
            <TextInput
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>

          <ErrorBanner message={error} />

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? "Signing in…" : "Sign in"}
          </Button>

          {slow ? (
            <p className="text-center text-xs text-muted-foreground" role="status">
              Waking the server… the first request can take up to a minute.
            </p>
          ) : null}
        </form>
      </div>
    </main>
  )
}
