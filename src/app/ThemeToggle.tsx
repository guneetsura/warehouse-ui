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
    setTheme(next)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // The palette swaps instantly. Holding this class for two frames stops
    // tiles and buttons from fading on their own 150 ms hover timers, which
    // made the page look patchy; the thumb opts out and keeps its glide.
    const root = document.documentElement
    root.classList.add("theme-switching")
    window.clearTimeout(transitionTimer.current)
    transitionTimer.current = window.setTimeout(() => {
      window.requestAnimationFrame(() => root.classList.remove("theme-switching"))
    }, 60)
  }

  // Leaving mid-switch must not strand the class on <html>.
  useEffect(
    () => () => {
      window.clearTimeout(transitionTimer.current)
      document.documentElement.classList.remove("theme-switching")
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
        data-no-theme-transition=""
        className={cn(
          "absolute top-1 left-1 h-6 w-7 rounded-[5px] border border-border/60 bg-background shadow-xs transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:border-white/10 dark:bg-[#222731]",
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
