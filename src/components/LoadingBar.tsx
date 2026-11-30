import { useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

/**
 * A 2 px indeterminate bar pinned to a header edge. It reports work that has
 * no progress of its own: a route loading, or a request in flight.
 *
 * Nothing is rendered for less than `holdMs` (350 ms by default). A local
 * response often settles in 20-40 ms, and a bar that appears for one frame
 * reads as a glitch rather than as feedback.
 */
export function LoadingBar({
  active,
  className,
  holdMs = 350,
}: {
  active: boolean
  className?: string
  holdMs?: number
}) {
  const [visible, setVisible] = useState(active)
  const shownAt = useRef(0)

  useEffect(() => {
    if (active) {
      // A timer, not a synchronous setState: the effect only schedules the
      // reveal, so the commit that starts a request is never re-entered.
      const reveal = window.setTimeout(() => {
        shownAt.current = Date.now()
        setVisible(true)
      }, 0)
      return () => window.clearTimeout(reveal)
    }
    if (!visible) {
      return
    }
    const remaining = Math.max(0, holdMs - (Date.now() - shownAt.current))
    const hide = window.setTimeout(() => setVisible(false), remaining)
    return () => window.clearTimeout(hide)
  }, [active, visible, holdMs])

  return (
    <div
      aria-hidden="true"
      data-loading={visible ? "true" : "false"}
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden",
        className,
      )}
    >
      {visible ? (
        <span className="loading-sweep block h-full w-2/5 bg-[#FF5500] shadow-[0_0_10px_#FF5500]" />
      ) : null}
    </div>
  )
}
