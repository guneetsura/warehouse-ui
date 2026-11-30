import { useEffect, useId, useRef } from "react"
import type { ReactNode } from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

// The element that opened a dialog must get focus back when it closes. A field
// with autoFocus takes focus before the opening effect runs, so remember the
// last focus that landed outside a dialog instead of reading activeElement.
let lastFocusOutsideDialog: HTMLElement | null = null
if (typeof document !== "undefined") {
  document.addEventListener("focusin", (event) => {
    const target = event.target
    if (target instanceof HTMLElement && !target.closest('[role="dialog"]')) {
      lastFocusOutsideDialog = target
    }
  })
}

/**
 * A modal: bottom sheet under 640 px, centred console dialog above it.
 * Escape and a click on the backdrop close it; the page behind is locked and
 * focus is kept inside until the dialog closes.
 *
 * The carbon top rule is the one hardware cue; the console itself is a white
 * telemetry module so form fields stay high-contrast.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) {
      return
    }
    const panel = panelRef.current
    if (!panel) {
      return
    }

    const active = document.activeElement
    const previousFocus =
      lastFocusOutsideDialog ??
      (active instanceof HTMLElement && !panel.contains(active) ? active : null)
    const previousOverflow = document.body.style.overflow
    const previousPadding = document.body.style.paddingRight
    const scrollbar = window.innerWidth - document.documentElement.clientWidth

    // Keep the page width stable when the scrollbar disappears.
    document.body.style.overflow = "hidden"
    if (scrollbar > 0) {
      document.body.style.paddingRight = `${scrollbar}px`
    }

    // A field with autoFocus already owns focus; otherwise focus the panel so
    // aria-labelledby is announced before the first Tab.
    if (!panel.contains(document.activeElement)) {
      panel.focus()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation()
        closeRef.current()
        return
      }
      if (event.key !== "Tab") {
        return
      }
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((element) => element.getClientRects().length > 0)
      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const first = focusable[0]!
      const last = focusable[focusable.length - 1]!
      const active = document.activeElement
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPadding
      if (previousFocus?.isConnected) {
        previousFocus.focus()
      } else {
        // The trigger can disappear when an operation changes the cell.
        document.querySelector<HTMLElement>('button.cell[aria-pressed="true"]')?.focus()
      }
    }
  }, [open])

  if (!open) {
    return null
  }

  return createPortal(
    <div
      className="enter-fade fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] md:items-center md:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className="enter-sheet max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[16px] border border-border bg-card px-5 pt-4 pb-5 shadow-[0_24px_64px_-16px_rgba(16,24,40,0.28)] outline-none md:rounded-[16px] md:px-6 md:py-5"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="tech-label">Command</p>
            <h2
              id={titleId}
              className="mt-1.5 text-lg leading-tight font-semibold tracking-tight text-foreground"
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descriptionId}
                className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
              >
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="press grid size-11 shrink-0 place-items-center rounded-full border border-border-strong bg-card text-muted-strong hover:border-foreground/30 hover:bg-background-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {children}
        {footer ? <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}
