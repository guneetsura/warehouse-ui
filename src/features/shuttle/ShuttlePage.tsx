import type { CSSProperties, ReactNode } from "react"
import {
  BatteryCharging,
  Clock,
  Cpu,
  Radio,
  type LucideIcon,
} from "lucide-react"

import { useShuttle } from "@/api/queries"
import type { components } from "@/api/schema"
import { Button } from "@/components/ui/button"
import { ErrorBanner } from "@/components/ui/field"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"

type ShuttleStatus = components["schemas"]["ShuttleStatusEnum"]

const STATUS_STYLE: Record<
  ShuttleStatus,
  { label: string; chip: string; dot: string }
> = {
  IDLE: {
    label: "IDLE",
    chip: "border-emerald-500/40 bg-emerald-500/15 text-emerald-400",
    dot: "bg-emerald-400",
  },
  MOVING: {
    label: "MOVING",
    chip: "border-amber-400/45 text-amber-400",
    dot: "bg-amber-400",
  },
  CHARGING: {
    label: "CHARGING",
    chip: "border-amber-400/45 text-amber-400",
    dot: "bg-amber-400",
  },
  ERROR: {
    label: "ERROR",
    chip: "border-rose-400/45 text-rose-400",
    dot: "bg-rose-400",
  },
  OFFLINE: {
    label: "OFFLINE",
    chip: "border-(--console-border) text-(--console-muted)",
    dot: "bg-(--console-muted)",
  },
}

const SEGMENTS = 10

/** Nearest lit segment; the numeric percentage is the exact value. */
function filledSegments(percent: number): number {
  return Math.round((Math.min(100, Math.max(0, percent)) / 100) * SEGMENTS)
}

function Diagnostic({
  label,
  icon: Icon,
  children,
  index,
}: {
  label: string
  icon: LucideIcon
  children: ReactNode
  index: number
}) {
  return (
    <div
      className="rise-stagger rounded-[10px] border border-border bg-card p-4"
      style={{ "--stagger-index": index } as CSSProperties}
    >
      <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </p>
      <div className="mt-2.5">{children}</div>
    </div>
  )
}

/**
 * Top view of the unit: chamfered body, four wheels and the front scan array.
 * Deliberately drawn as a line schematic, not an illustration.
 */
function ShuttleSchematic({ identifier }: { identifier: string }) {
  return (
    <svg
      viewBox="0 0 280 140"
      role="img"
      aria-label={`Top view schematic of ${identifier}: a chamfered body on four wheels with a front sensor bar whose scan arcs breathe outward.`}
      className="mx-auto h-auto w-full"
    >
      {/* Guide rail: the dashes travel toward the front of the unit. */}
      <g
        className="rail-flow"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1"
        strokeDasharray="5 7"
        opacity="0.45"
      >
        <path d="M24 130h232" />
      </g>

      {/* Registration marks and the bay range this unit covers. */}
      <g fill="none" stroke="var(--console-border)" strokeWidth="1">
        <path d="M12 30v-8h8M268 30v-8h-8M12 110v8h8M268 110v8h-8" />
      </g>
      <text
        x="140"
        y="14"
        textAnchor="middle"
        fill="var(--console-muted)"
        fontSize="6"
        letterSpacing="0.16em"
        fontFamily='"Geist Mono Variable", ui-monospace, monospace'
        opacity="0.75"
      >
        A1 ⇄ E5
      </text>

      {/* Four wheels, partly under the body edge. */}
      <g
        fill="var(--console-bg)"
        stroke="var(--console-muted)"
        strokeWidth="2"
      >
        <rect x="56" y="20" width="30" height="16" rx="3" />
        <rect x="194" y="20" width="30" height="16" rx="3" />
        <rect x="56" y="104" width="30" height="16" rx="3" />
        <rect x="194" y="104" width="30" height="16" rx="3" />
      </g>

      {/* Axle links from each wheel into the chassis. */}
      <g fill="none" stroke="var(--console-border)" strokeWidth="1.5">
        <path d="M71 36v10M209 36v10M71 104v-10M209 104v-10" />
      </g>

      {/* Chamfered chassis. */}
      <path
        d="M42 30h172l28 18v44l-28 18H42L18 92V48Z"
        fill="var(--console-bg)"
        stroke="var(--console-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Deck plate, centre seam and rear vents. */}
      <rect
        x="44"
        y="46"
        width="160"
        height="48"
        rx="4"
        fill="none"
        stroke="var(--console-border)"
        strokeWidth="1.5"
      />
      <path d="M205 46v48" stroke="var(--console-border)" strokeWidth="1.5" />
      <g fill="none" stroke="var(--console-border)" strokeWidth="1.5">
        <path d="M28 56h8M28 64h8M28 72h8M28 80h8" />
      </g>

      <text
        x="122"
        y="75"
        textAnchor="middle"
        fill="var(--console-muted)"
        fontSize="11"
        fontFamily='"Geist Mono Variable", ui-monospace, monospace'
        letterSpacing="0.18em"
      >
        01
      </text>

      {/* Sensor bar and node. */}
      <path
        d="M228 54v32"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="228" cy="70" r="3" fill="var(--accent)" />

      {/* The front scan array breathes outward, so the unit reads as live. */}
      <g
        className="sensor-arc"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.2"
        strokeLinecap="round"
      >
        <path d="M236 54a16 16 0 0 1 0 32" opacity="0.55" />
        <path d="M244 46a24 24 0 0 1 0 48" opacity="0.3" />
      </g>
    </svg>
  )
}

export function ShuttlePage() {
  const { data, isPending, error, refetch } = useShuttle()

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <p className="tech-label">SHUTTLE UNIT // 01</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          Shuttle
        </h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          One autonomous unit carries pallets between the transfer point and
          the storage bays.
        </p>
      </div>

      {isPending ? (
        <div className="panel flex items-center gap-3 p-5 text-sm text-muted-foreground">
          <span className="live-dot" aria-hidden="true" />
          Reading shuttle telemetry…
        </div>
      ) : null}

      {error || (!isPending && !data) ? (
        <div className="space-y-3">
          <ErrorBanner message="The shuttle could not be loaded." />
          <Button variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : null}

      {data ? (
        <>
          <section className="overflow-hidden rounded-2xl border border-[#2D3543] bg-[#1C212A] [--console-bg:#1C212A] [--console-border:#2D3543] [--console-ink:#F8FAFC] [--console-muted:#A1AEBE]">
            <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-7">
              <div>
                <p className="readout text-[13px] font-medium tracking-[0.12em] text-(--console-ink)">
                  {data.identifier}
                </p>
                <p className="tech-label mt-1.5 text-(--console-muted)">
                  AUTONOMOUS TRANSFER UNIT
                </p>
              </div>

              <span
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase",
                  STATUS_STYLE[data.status].chip,
                )}
              >
                <span className="relative flex size-1.5" aria-hidden="true">
                  <span
                    className={cn(
                      "absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping",
                      STATUS_STYLE[data.status].dot,
                    )}
                  />
                  <span
                    className={cn(
                      "relative inline-flex size-1.5 rounded-full",
                      STATUS_STYLE[data.status].dot,
                    )}
                  />
                </span>
                {STATUS_STYLE[data.status].label}
              </span>
            </div>

            <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
              <ShuttleSchematic identifier={data.identifier} />

              <div className="lg:border-l lg:border-white/10 lg:pl-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="tech-label text-(--console-muted)">BATTERY CHARGE</p>
                    <p className="readout mt-2 text-[44px] leading-none font-semibold text-(--console-ink)">
                      {data.battery_percent}
                      <span className="ml-1 text-lg font-normal text-(--console-muted)">
                        %
                      </span>
                    </p>
                  </div>
                  <p className="readout text-[11px] tracking-[0.06em] text-(--console-muted)">
                    {filledSegments(data.battery_percent)} / {SEGMENTS} CELLS
                  </p>
                </div>

                <div
                  role="progressbar"
                  aria-label="Battery charge"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={data.battery_percent}
                  aria-valuetext={`${data.battery_percent}%`}
                  className="mt-4 flex gap-1.5"
                >
                  {Array.from({ length: SEGMENTS }, (_, index) => {
                    const filled = index < filledSegments(data.battery_percent)
                    const low = data.battery_percent <= 20
                    return (
                      <span
                        key={index}
                        aria-hidden="true"
                        style={{ "--seg-index": index } as CSSProperties}
                        className={cn(
                          "seg-in h-6 flex-1 rounded-[2px] border",
                          filled
                            ? low
                              ? "border-accent/50 bg-accent"
                              : "border-free-border/40 bg-free-border"
                            : "border-(--console-border) bg-(--console-border)",
                        )}
                      />
                    )
                  })}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-(--console-muted)">
                  Reported by the unit; the floor keeps working while it
                  charges.
                </p>
              </div>
            </div>
          </section>

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Diagnostic label="Unit ID" icon={Cpu} index={0}>
              <p className="readout truncate text-sm font-medium text-foreground">
                {data.identifier}
              </p>
            </Diagnostic>

            <Diagnostic label="Status" icon={Radio} index={1}>
              <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    data.status === "OFFLINE" ? "bg-occupied-border" : "bg-free-border",
                  )}
                  aria-hidden="true"
                />
                {data.status}
              </p>
            </Diagnostic>

            <Diagnostic label="Battery" icon={BatteryCharging} index={2}>
              <p className="readout text-sm font-medium text-foreground">
                {data.battery_percent}%
              </p>
            </Diagnostic>

            <Diagnostic label="Last updated" icon={Clock} index={3}>
              <p className="readout text-[11px] leading-relaxed text-foreground">
                {formatDateTime(data.updated_at)}
              </p>
            </Diagnostic>
          </div>
        </>
      ) : null}
    </div>
  )
}
