import { cloneElement, isValidElement, useId } from "react"
import type { ComponentProps, ReactNode } from "react"
import { CircleAlert } from "lucide-react"

import { cn } from "@/lib/utils"

/* White control plate: mono data, 10 px corners, orange focus signal. */
export const controlClass =
  "h-11 w-full rounded-[10px] border border-border bg-card px-3 font-mono text-sm text-foreground outline-none transition-[border-color,background-color] duration-150 placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-background-raised disabled:opacity-60 aria-invalid:border-destructive"

export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClass, className)} {...props} />
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(controlClass, "pr-8", className)} {...props}>
      {children}
    </select>
  )
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  const reactId = useId()
  const hintId = `${htmlFor}-hint-${reactId}`
  const errorId = `${htmlFor}-error-${reactId}`
  const describedBy = error ? errorId : hint ? hintId : undefined

  // Attach the visible error/hint to the control even when the caller only
  // supplied plain children. Server field errors then reach screen readers.
  let control = children
  if (isValidElement<{ "aria-describedby"?: string; "aria-invalid"?: boolean | "true" | "false" }>(children)) {
    const existing = children.props["aria-describedby"]
    const ids = [existing, describedBy].filter(Boolean).join(" ")
    control = cloneElement(children, {
      "aria-describedby": ids || undefined,
      "aria-invalid": error ? true : children.props["aria-invalid"],
    })
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="tech-label block">
        {label}
      </label>
      {control}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) {
    return null
  }
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-[10px] border border-occupied-border bg-occupied-surface px-3 py-2 text-sm text-occupied-ink"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}
