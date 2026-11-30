import { cn } from "@/lib/utils"

/**
 * A 2 px indeterminate bar pinned to a header edge. It reports work that has
 * no progress of its own: the first query of a route, or a cold-start sign-in.
 * Reduced motion turns it into a static band instead of sweeping.
 */
export function LoadingBar({
  active,
  className,
}: {
  active: boolean
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      data-loading={active ? "true" : "false"}
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden",
        className,
      )}
    >
      {active ? (
        <span className="loading-sweep block h-full w-2/5 bg-[#FF5500]" />
      ) : null}
    </div>
  )
}