import { BatteryMedium, Truck } from "lucide-react"

import { useShuttle } from "@/api/queries"
import { Button } from "@/components/ui/button"
import { ErrorBanner } from "@/components/ui/field"
import { formatDateTime } from "@/lib/format"

const STATUS_LABEL: Record<string, string> = {
  IDLE: "Idle",
  MOVING: "Moving",
  CHARGING: "Charging",
  ERROR: "Error",
  OFFLINE: "Offline",
}

const STATUS_STYLE: Record<string, string> = {
  IDLE: "border-emerald-600 bg-emerald-50 text-emerald-950",
  MOVING: "border-sky-600 bg-sky-50 text-sky-950",
  CHARGING: "border-amber-600 bg-amber-50 text-amber-950",
  ERROR: "border-rose-600 bg-rose-50 text-rose-950",
  OFFLINE: "border-border bg-muted text-muted-foreground",
}

export function ShuttlePage() {
  const { data, isPending, error, refetch } = useShuttle()

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Loading the shuttle…</p>
  }

  if (error || !data) {
    return (
      <div className="space-y-3">
        <ErrorBanner message="No shuttle is configured, or it could not be loaded." />
        <Button variant="outline" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Shuttle</h1>
        <p className="text-sm text-muted-foreground">
          One shuttle moves pallets between A1 and the storage cells.
        </p>
      </div>

      <section className="rounded-xl border border-border p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="rounded-lg border border-border p-2">
              <Truck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold">{data.identifier}</p>
              <p className="text-xs text-muted-foreground">
                Updated {formatDateTime(data.updated_at)}
              </p>
            </div>
          </div>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[data.status] ?? ""}`}
          >
            {STATUS_LABEL[data.status] ?? data.status}
          </span>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <BatteryMedium className="size-4" aria-hidden="true" /> Battery
            </span>
            <span className="font-medium">{data.battery_percent}%</span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={data.battery_percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Battery charge"
          >
            <div
              className={
                data.battery_percent <= 20
                  ? "h-full bg-rose-600"
                  : data.battery_percent <= 50
                    ? "h-full bg-amber-500"
                    : "h-full bg-emerald-600"
              }
              style={{ width: `${data.battery_percent}%` }}
            />
          </div>
        </div>
      </section>
    </div>
  )
}
