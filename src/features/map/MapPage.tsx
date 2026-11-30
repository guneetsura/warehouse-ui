import { Fragment, useEffect, useMemo, useState } from "react"
import {
  ArrowRightLeft,
  CheckCircle2,
  Crosshair,
  Package,
  RefreshCw,
  Square,
  type LucideIcon,
} from "lucide-react"

import type { Cell } from "@/api/client"
import { useMap } from "@/api/queries"
import { Button } from "@/components/ui/button"
import { ErrorBanner } from "@/components/ui/field"
import { useAuth } from "@/features/auth/session"
import { LoadDialog } from "@/features/operations/LoadDialog"
import { UnloadDialog } from "@/features/operations/UnloadDialog"
import { formatTime } from "@/lib/format"
import { cn } from "@/lib/utils"

import { BayInspector } from "./BayInspector"

const COLUMNS = ["A", "B", "C", "D", "E"] as const
const ROWS = [1, 2, 3, 4, 5] as const

type StateMeta = { label: string; Icon: LucideIcon; className: string }

const STATE_META: Record<Cell["state"], StateMeta> = {
  FREE: {
    label: "Free",
    Icon: Square,
    className: "cell-free",
  },
  OCCUPIED: {
    label: "Occupied",
    Icon: Package,
    className: "cell-occupied",
  },
  TRANSFER: {
    label: "Transfer",
    Icon: ArrowRightLeft,
    className: "cell-transfer",
  },
}

function cellLabel(cell: Cell): string {
  if (cell.state === "TRANSFER") {
    return `${cell.code}, transfer point`
  }
  if (cell.state === "OCCUPIED") {
    return cell.pallet
      ? `${cell.code}, occupied, pallet ${cell.pallet.pallet_number}`
      : `${cell.code}, occupied`
  }
  return `${cell.code}, free`
}

function MapCell({
  cell,
  selected,
  flash,
  onSelect,
}: {
  cell: Cell
  selected: boolean
  flash: boolean
  onSelect: (code: string) => void
}) {
  const meta = STATE_META[cell.state]
  const Icon = meta.Icon
  const bottom =
    cell.state === "OCCUPIED"
      ? (cell.pallet?.pallet_number ?? "Occupied")
      : meta.label

  return (
    <button
      type="button"
      onClick={() => onSelect(cell.code)}
      aria-label={cellLabel(cell)}
      aria-pressed={selected}
      className={cn(
        "cell group relative flex min-h-11 flex-col items-start justify-between gap-1 overflow-hidden px-1 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-[84px] sm:p-3",
        meta.className,
        // A1 is a different kind of bay: a softer, more rounded silhouette
        // under the dashed cobalt border and hatch.
        cell.state === "TRANSFER" && "rounded-[14px] sm:rounded-2xl",
        selected && "cell-selected",
        flash && "cell-flash",
      )}
    >
      <span className="flex w-full min-w-0 items-center justify-between gap-1">
        <span className="font-mono text-[11px] font-semibold tracking-[0.06em]">
          {cell.code}
        </span>
        <Icon
          className={cn(
            "size-4 shrink-0",
            cell.state === "OCCUPIED" && "fill-current",
          )}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </span>
      <span className="w-full truncate text-left font-mono text-[9px] leading-tight font-medium tracking-[-0.01em] uppercase sm:text-[11px] sm:tracking-[0.04em]">
        {bottom}
      </span>
    </button>
  )
}

function LegendChip({ state, label }: { state: Cell["state"]; label: string }) {
  const meta = STATE_META[state]
  const Icon = meta.Icon
  return (
    <span className={cn("chip gap-1.5", meta.className)}>
      <Icon
        className={cn(
          "size-3.5",
          state === "OCCUPIED" && "fill-current",
        )}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}

function PageHeader({
  occupied,
  free,
}: {
  occupied: number | null
  free: number | null
}) {
  const occ = occupied === null ? "—" : String(occupied).padStart(2, "0")
  const fr = free === null ? "—" : String(free).padStart(2, "0")

  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="tech-label">FLOOR MATRIX // 5×5</p>
        <h1 className="mt-2 text-[25px] leading-tight font-semibold tracking-tight text-foreground">
          Warehouse floor
        </h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          Live bay telemetry, polled every 3 seconds; A1 is the transfer point.
        </p>
      </div>

      {/* Hardware link chip: the dot is a signal, the words carry the state. */}
      <div className="flex items-center gap-3 rounded-[10px] border border-border bg-card px-3 py-2">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="size-1.5 shrink-0 rounded-full bg-[#FF5500]" aria-hidden="true" />
          <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-foreground uppercase">
            Auto-sync
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">3 s</span>
        </span>
        <span className="readout border-l border-border pl-3 text-[11px] whitespace-nowrap text-foreground">
          {occ} <span className="text-muted-foreground">OCC</span>
          <span className="px-1 text-muted-foreground" aria-hidden="true">
            /
          </span>
          {fr} <span className="text-muted-foreground">FREE</span>
        </span>
      </div>
    </header>
  )
}

function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-[10px] border border-(--free-border) bg-(--free-surface) px-3.5 py-2.5 text-[13px] leading-relaxed text-(--free-ink)"
    >
      <CheckCircle2 className="mt-px size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

function GridRulers() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-[1rem_repeat(5,minmax(0,1fr))] gap-1 sm:grid-cols-[1.5rem_repeat(5,minmax(0,1fr))] sm:gap-2"
    >
      <span className="flex items-end justify-center pb-1">
        <Crosshair className="size-3 text-muted-foreground/70" />
      </span>
      {COLUMNS.map((column) => (
        <span key={column} className="ruler-label pb-1 text-center">
          {column}
        </span>
      ))}
    </div>
  )
}

function FloorModule({
  cellsByCode,
  selectedCode,
  flashCode,
  refreshError,
  isFetching,
  dataUpdatedAt,
  onSelect,
  onRefresh,
}: {
  cellsByCode: Map<string, Cell>
  selectedCode: string | null
  flashCode: string | null
  refreshError: boolean
  isFetching: boolean
  dataUpdatedAt: number
  onSelect: (code: string) => void
  onRefresh: () => void
}) {
  const syncedAt = dataUpdatedAt
    ? formatTime(new Date(dataUpdatedAt).toISOString())
    : "—"

  return (
    <section
      aria-label="Warehouse map"
      className="panel min-w-0 overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <LegendChip state="FREE" label="Free" />
          <LegendChip state="OCCUPIED" label="Occupied" />
          <LegendChip state="TRANSFER" label="Transfer" />
        </div>
        <span className="tech-label hidden sm:inline">
          CAD VIEWPORT // 25 BAYS
        </span>
      </div>

      {refreshError ? (
        <div className="px-4 pb-3 sm:px-5">
          <ErrorBanner message="The map could not refresh; showing the last successful update." />
        </div>
      ) : null}

      <div className="px-2 pb-2 sm:px-5 sm:pb-5">
        <div className="cad-frame rounded-[10px] border border-border p-2 sm:p-5">
          <GridRulers />

          <div className="mt-1.5 grid grid-cols-[1rem_repeat(5,minmax(0,1fr))] gap-1 sm:mt-2 sm:grid-cols-[1.5rem_repeat(5,minmax(0,1fr))] sm:gap-2">
            {ROWS.map((row) => (
              <Fragment key={row}>
                <span
                  aria-hidden="true"
                  className="ruler-label flex items-center justify-center"
                >
                  {row}
                </span>
                {COLUMNS.map((column) => {
                  const code = `${column}${row}`
                  const cell = cellsByCode.get(code)
                  if (!cell) {
                    return (
                      <span
                        key={code}
                        className="flex min-h-11 items-center justify-center rounded-[10px] border border-dashed border-border text-xs text-muted-foreground sm:min-h-[84px]"
                      >
                        —
                      </span>
                    )
                  }
                  return (
                    <MapCell
                      key={code}
                      cell={cell}
                      selected={selectedCode === code}
                      flash={flashCode === code}
                      onSelect={onSelect}
                    />
                  )
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 sm:px-5">
        <span className="readout truncate text-[10px] tracking-[0.06em] text-muted-foreground uppercase">
          LAST SYNC {syncedAt}
          {isFetching ? <span aria-hidden="true"> · …</span> : null}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Refresh map"
          title="Refresh map"
          onClick={onRefresh}
        >
          <RefreshCw
            className={cn(
              "size-3.5",
              isFetching && "animate-spin motion-reduce:animate-none",
            )}
            aria-hidden="true"
          />
        </Button>
      </div>
    </section>
  )
}

function MapSkeleton() {
  return (
    <section
      aria-label="Warehouse map"
      aria-busy="true"
      className="panel min-w-0 overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          Acquiring floor telemetry…
        </p>
        <span className="tech-label hidden sm:inline">
          CAD VIEWPORT // 25 BAYS
        </span>
      </div>
      <div className="p-2 sm:p-5">
        <div className="cad-frame rounded-[10px] border border-border p-2 sm:p-5">
          <div
            aria-hidden="true"
            className="grid grid-cols-[1rem_repeat(5,minmax(0,1fr))] gap-1 sm:grid-cols-[1.5rem_repeat(5,minmax(0,1fr))] sm:gap-2"
          >
            <span />
            {COLUMNS.map((column) => (
              <span key={column} className="ruler-label pb-1 text-center">
                {column}
              </span>
            ))}
            {ROWS.map((row) => (
              <Fragment key={row}>
                <span className="ruler-label flex items-center justify-center">
                  {row}
                </span>
                {COLUMNS.map((column) => (
                  <span
                    key={column}
                    className="h-11 animate-pulse rounded-[10px] border border-border bg-background-raised motion-reduce:animate-none sm:h-[84px]"
                  />
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 sm:px-5">
        <span className="tech-label">LAST SYNC —</span>
        <span
          aria-hidden="true"
          className="size-11 rounded-[10px] border border-border sm:size-8"
        />
      </div>
    </section>
  )
}

function MapLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <section aria-label="Warehouse map" className="panel min-w-0 p-4 sm:p-5">
      <ErrorBanner message="The map could not be loaded." />
      <Button variant="outline" className="mt-3" onClick={onRetry}>
        <RefreshCw className="size-4" aria-hidden="true" />
        Try again
      </Button>
    </section>
  )
}

export function MapPage() {
  const { user } = useAuth()
  const { data, isPending, error, refetch, isFetching, dataUpdatedAt } =
    useMap()
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)
  const [unloadOpen, setUnloadOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [flash, setFlash] = useState<{ code: string; nonce: number } | null>(
    null,
  )

  // Clear the success highlight after three seconds. A new object restarts
  // the timer even when the same cell changes twice in quick succession.
  useEffect(() => {
    if (!flash) {
      return
    }
    const timer = window.setTimeout(() => setFlash(null), 3000)
    return () => window.clearTimeout(timer)
  }, [flash])

  // Re-applying the class in the same commit would not restart the animation,
  // so drop it in one frame and restore it in the next.
  function flashCell(code: string) {
    setFlash(null)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() =>
        setFlash({ code, nonce: Date.now() }),
      )
    })
  }

  function reportLoad(cell: Cell, palletNumber: string) {
    setSelectedCode(cell.code)
    flashCell(cell.code)
    setNotice(`${palletNumber} was loaded into ${cell.code}.`)
  }

  function reportUnload(cell: Cell, palletNumber: string) {
    setSelectedCode(cell.code)
    flashCell(cell.code)
    setNotice(`${palletNumber} was unloaded from ${cell.code}; the cell is free.`)
  }

  const canOperate = user?.role === "ADMIN" || user?.role === "TECHNICIAN"
  const selected = data?.cells.find((cell) => cell.code === selectedCode)
  const freeCells = useMemo(
    () =>
      data?.cells
        .filter((cell) => cell.state === "FREE")
        .map((cell) => cell.code) ?? [],
    [data],
  )
  const occupiedCount = useMemo(
    () => data?.cells.filter((cell) => cell.state === "OCCUPIED").length ?? 0,
    [data],
  )
  const freeCount = useMemo(
    () => data?.cells.filter((cell) => cell.state === "FREE").length ?? 0,
    [data],
  )
  const cellsByCode = useMemo(
    () => new Map(data?.cells.map((cell) => [cell.code, cell]) ?? []),
    [data],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        occupied={data ? occupiedCount : null}
        free={data ? freeCount : null}
      />

      {notice ? <SuccessBanner message={notice} /> : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        {data ? (
          <FloorModule
            cellsByCode={cellsByCode}
            selectedCode={selectedCode}
            flashCode={flash?.code ?? null}
            refreshError={Boolean(error)}
            isFetching={isFetching}
            dataUpdatedAt={dataUpdatedAt}
            onSelect={setSelectedCode}
            onRefresh={() => void refetch()}
          />
        ) : isPending || !error ? (
          <MapSkeleton />
        ) : (
          <MapLoadError onRetry={() => void refetch()} />
        )}

        <BayInspector
          cell={selected}
          canOperate={canOperate}
          onClose={() => setSelectedCode(null)}
          onLoad={() => setLoadOpen(true)}
          onUnload={() => setUnloadOpen(true)}
        />
      </div>

      {/* The dialog stays mounted while the map polls. If another session
          takes the cell meanwhile, the API returns LOCATION_OCCUPIED and the
          dialog explains it instead of disappearing mid-typing. */}
      {loadOpen ? (
        <LoadDialog
          initialLocation={selectedCode ?? undefined}
          freeCells={freeCells}
          onLoaded={reportLoad}
          onClose={() => setLoadOpen(false)}
        />
      ) : null}

      {unloadOpen && selected?.state === "OCCUPIED" ? (
        <UnloadDialog
          cell={selected}
          onUnloaded={reportUnload}
          onClose={() => setUnloadOpen(false)}
        />
      ) : null}
    </div>
  )
}
