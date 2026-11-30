import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * 14 px busy indicator for a button that is waiting on the API. The label keeps
 * carrying the meaning; the icon only confirms that the click landed.
 */
export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      aria-hidden="true"
      className={cn("size-3.5 animate-spin motion-reduce:animate-none", className)}
    />
  )
}
