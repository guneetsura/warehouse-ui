import { Fragment, useEffect, useMemo, useState } from "react"
import { ArrowRightLeft, CheckCircle2, CircleAlert, Package, RefreshCw, Square } from "lucide-react"

import { useMap } from "@/api/queries"
import type { Cell } from "@/api/client"
import { Button } from "@/components/ui/button"
import { ErrorBanner } from "@/components/ui/field"
import { useAuth } from "@/features/auth/AuthProvider"
import { LoadDialog } from "@/features/operations/LoadDialog"
import { UnloadDialog } from "@/features/operations/UnloadDialog"
import { formatTime } from "@/lib/format"
import { cn } from "@/lib/utils"

const COLUMNS = ["A", "B", "C", "D", "E"] as const
const ROWS = [1, 2, 3, 4, 5] as const

const CELL_STYLES: Record<Cell["state"], string> = {
  FREE: "border-emerald-600 bg-emerald-50 text-emerald-950 hover:bg-emerald-100",
  OCCUPIED: "border-rose-600 bg-rose-50 text-rose-950 hover:bg-rose-100",
  TRANSFER: "border-sky-700 bg-sky-100 text-sky-950 hover:bg-sky-200",
}

function cellLabel(cell: Cell): string {
  if (cell.state === "TRANSFER") {
    return `${cell.code}, transfer point`
  }
  if (cell.state === "OCCUPIED" && cell.pallet) {
    return `${cell.code}, occupied, pallet ${cell.pallet.pallet_number}`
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
  const Icon =
    cell.state === "TRANSFER" ? ArrowRightLeft : cell.state === "OCCUPIED" ? Package : Square

  return (
    <button
      type="button"
      onClick={() => onSelect(cell.code)}
      aria-label={cellLabel(cell)}
      aria-pressed={selected}
      className={cn(
        "flex min-h-16 min-w-11 flex-col items-center justify-center gap-1 rounded-lg border-2 p-1 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        CELL_STYLES[cell.state],
        cell.state === "TRANSFER" && "rounded-none border-dashed",
        // The success flash replaces the selection ring so the changed cell is
        // unmistakable for a few seconds after the user's own operation.
        flash
          ? "ring-2 ring-emerald-600 ring-offset-2 ring-offset-background"
          : selected && "ring-2 ring-ring ring-offset-2 ring-offset-background",
      )}
    >
      <span className="flex items-center gap-1 text-xs font-semibold">
        <Icon className="size-4" aria-hidden="true" />
        {cell.code}
      </span>
      <span className="line-clamp-2 text-[11px] leading-tight">
        {cell.state === "OCCUPIED"
          ? cell.pallet?.pallet_number
          : cell.state === "TRANSFER"
            ? "Transfer"
            : "Free"}
      </span>
    </button>
  )
}

export function MapPage() {
  const { user } = useAuth()
  const { data, isPending, error, refetch, isFetching, dataUpdatedAt } = useMap()
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)
  const [unloadOpen, setUnloadOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [flashCode, setFlashCode] = useState<string | null>(null)

  // Clear the success highlight after a few seconds so the map returns to rest.
  useEffect(() => {
    if (!flashCode) {
      return
    }
    const timer = window.setTimeout(() => setFlashCode(null), 3000)
    return () => window.clearTimeout(timer)
  }, [flashCode])

  function reportLoad(cell: Cell, palletNumber: string) {
    setSelectedCode(cell.code)
    setFlashCode(cell.code)
    setNotice(`${palletNumber} was loaded into ${cell.code}.`)
  }

  function reportUnload(cell: Cell, palletNumber: string) {
    setSelectedCode(cell.code)
    setFlashCode(cell.code)
    setNotice(`${palletNumber} was unloaded from ${cell.code}; the cell is free.`)
  }

  const canOperate = user?.role === "ADMIN" || user?.role === "TECHNICIAN"
  const selected = data?.cells.find((cell) => cell.code === selectedCode)
  const freeCells = useMemo(
    () => data?.cells.filter((cell) => cell.state === "FREE").map((cell) => cell.code) ?? [],
    [data],
  )

  if (isPending && !data) {
    return <p className="text-sm text-muted-foreground">Loading the floor…</p>
  }

  // A failed poll must not blank a map that loaded once; keep the last good
  // data and warn instead. Only a first load that never succeeded is fatal.
  if (error && !data) {
    return (
      <div className="space-y-3">
        <ErrorBanner message="The map could not be loaded." />
        <Button variant="outline" onClick={() => void refetch()}>
          <RefreshCw className="size-4" /> Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Warehouse floor</h1>
          <p className="text-sm text-muted-foreground">
            Polled every 3 seconds. A1 is the transfer point; the other 24 cells store one
            pallet each.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600 bg-emerald-50 px-2 py-1 text-emerald-950">
              <Square className="size-3" aria-hidden="true" /> Free
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-600 bg-rose-50 px-2 py-1 text-rose-950">
              <Package className="size-3" aria-hidden="true" /> Occupied
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-700 bg-sky-100 px-2 py-1 text-sky-950">
              <ArrowRightLeft className="size-3" aria-hidden="true" /> Transfer
            </span>
          </div>
        </div>
      </div>

      {error && data ? (
        <ErrorBanner message="The map could not refresh; showing the last successful update." />
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 px-3 py-2 text-sm text-emerald-950"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          {notice}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Warehouse map" className="rounded-xl border border-border p-3 sm:p-4">
          <div className="grid grid-cols-[1.25rem_repeat(5,minmax(0,1fr))] gap-2">
            <div aria-hidden="true" />
            {COLUMNS.map((column) => (
              <div
                key={column}
                className="text-center text-xs font-medium uppercase text-muted-foreground"
              >
                {column}
              </div>
            ))}
            {ROWS.map((row) => (
              <Fragment key={row}>
                <div className="flex items-center justify-center text-xs font-medium text-muted-foreground">
                  {row}
                </div>
                {COLUMNS.map((column) => {
                  const code = `${column}${row}`
                  const cell = data?.cells.find((item) => item.code === code)
                  if (!cell) {
                    return (
                      <div
                        key={code}
                        className="flex min-h-16 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground"
                      >
                        —
                      </div>
                    )
                  }
                  return (
                    <MapCell
                      key={code}
                      cell={cell}
                      selected={selectedCode === code}
                      flash={flashCode === code}
                      onSelect={setSelectedCode}
                    />
                  )
                })}
              </Fragment>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Revision {data?.revision ?? "—"}
              {dataUpdatedAt ? ` · updated ${formatTime(new Date(dataUpdatedAt).toISOString())}` : ""}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={cn("size-4", isFetching && "animate-spin")} /> Refresh
            </Button>
          </div>
        </section>

        <aside className="rounded-xl border border-border p-4">
          <h2 className="text-sm font-semibold">Cell details</h2>
          {!selected ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Select a cell to see what it holds.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{selected.code}</span>
                <span className="rounded-full border border-border px-2 py-0.5 text-xs">
                  {selected.state === "TRANSFER"
                    ? "Transfer point"
                    : selected.state === "FREE"
                      ? "Free"
                      : "Occupied"}
                </span>
              </div>

              {selected.state === "TRANSFER" ? (
                <p className="text-sm text-muted-foreground">
                  Pallets enter and leave the warehouse here. A1 never holds stock, so it
                  cannot be a destination.
                </p>
              ) : null}

              {selected.state === "FREE" ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    This storage cell is free. A load will occupy it immediately.
                  </p>
                  {canOperate ? (
                    <Button onClick={() => setLoadOpen(true)}>Load here</Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Your role can view the floor but not operate it.
                    </p>
                  )}
                </div>
              ) : null}

              {selected.state === "OCCUPIED" && selected.pallet ? (
                <div className="space-y-3">
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Pallet</dt>
                      <dd className="font-medium">{selected.pallet.pallet_number}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Product</dt>
                      <dd className="text-right">{selected.pallet.product_name}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Quantity</dt>
                      <dd>{selected.pallet.quantity}</dd>
                    </div>
                  </dl>
                  {canOperate ? (
                    <Button variant="destructive" onClick={() => setUnloadOpen(true)}>
                      Unload
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Auditors can inspect the floor but not unload.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </aside>
      </div>

      {/* The dialog stays open while the map polls. If another session took the
          cell meantime, the submit returns LOCATION_OCCUPIED and the dialog
          explains it instead of vanishing mid-typing. */}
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

      {!canOperate ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CircleAlert className="size-3.5" aria-hidden="true" />
          Load and unload are available to technicians and admins; the API rejects them
          otherwise.
        </p>
      ) : null}
    </div>
  )
}
