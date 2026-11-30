import { useEffect, useRef, useState } from "react"
import { Moon, Sun } from "lucide-react"

import { cn } from "@/lib/utils"

const STORAGE_KEY = "warehouse.theme"
type Theme = "light" | "dark"

function initialTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

/**
 * Two-position hardware switch. Sun and Moon are equal segments; the raised
 * thumb marks the live position and the label states the action.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const transitionTimer = useRef<number | undefined>(undefined)
  const frame = useRef<number | undefined>(undefined)
  const isDark = theme === "dark"

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle("dark", isDark)
    root.style.colorScheme = isDark ? "dark" : "light"
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", isDark ? "#090B0E" : "#F2F3F5")
  }, [isDark])

  // Follow the OS only until the operator makes an explicit choice.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = (event: MediaQueryListEvent) => {
      try {
        if (window.localStorage.getItem(STORAGE_KEY)) {
          return
        }
      } catch {
        // Storage can be blocked; keep following the OS in this session.
      }
      setTheme(event.matches ? "dark" : "light")
    }
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [])

  const toggle = () => {
    const next: Theme = isDark ? "light" : "dark"
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Storage can be blocked; the switch still works for this session.
    }
    const root = document.documentElement
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTheme(next)
      return
    }
    // Arm the colour transition on one frame, swap the palette on the next.
    // Changing both in the same frame leaves the browser nothing to
    // interpolate from, so the page used to snap instead of fade.
    root.classList.add("theme-transitioning")
    window.clearTimeout(transitionTimer.current)
    window.cancelAnimationFrame(frame.current ?? 0)
    frame.current = window.requestAnimationFrame(() => {
      frame.current = window.requestAnimationFrame(() => {
        setTheme(next)
        transitionTimer.current = window.setTimeout(
          () => root.classList.remove("theme-transitioning"),
          300,
        )
      })
    })
  }

  // Leaving mid-switch must not strand the class on <html>.
  useEffect(
    () => () => {
      window.clearTimeout(transitionTimer.current)
      window.cancelAnimationFrame(frame.current ?? 0)
      document.documentElement.classList.remove("theme-transitioning")
    },
    [],
  )

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="press group relative grid h-[34px] w-[66px] shrink-0 grid-cols-2 items-center rounded-[8px] border border-border/60 bg-muted/70 p-1 after:absolute after:-inset-[5px] after:content-[''] hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1 left-1 h-6 w-7 rounded-[5px] border border-border/60 bg-background shadow-xs transition-all duration-[240ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none dark:border-white/10 dark:bg-[#222731]",
          isDark && "translate-x-7",
        )}
      />
      <span className="relative z-10 grid h-6 w-7 place-items-center">
        <Sun
          className={cn(
            "size-3.5 transition-colors",
            isDark ? "text-muted-foreground" : "text-[#FF5500]",
          )}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </span>
      <span className="relative z-10 grid h-6 w-7 place-items-center">
        <Moon
          className={cn(
            "size-3.5 transition-colors",
            isDark ? "text-[#FF5500]" : "text-muted-foreground",
          )}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </span>
    </button>
  )
}
