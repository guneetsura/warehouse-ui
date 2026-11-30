import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowRightLeft,
  Crosshair,
  Package,
  Square,
  X,
  type LucideIcon,
} from "lucide-react"

import { api, unwrap, type Cell } from "@/api/client"
import { Button } from "@/components/ui/button"
import { formatDateTime, formatDwell } from "@/lib/format"
import { cn } from "@/lib/utils"

type StateMeta = { word: string; Icon: LucideIcon; className: string }

// The cell-* classes carry the state surface, border and ink. The colour
// utilities repeat them so a legend chip cannot inherit a neutral border from
// .chip; the word and icon keep the state legible without colour.
const STATE_META: Record<Cell["state"], StateMeta> = {
  FREE: {
    word: "Free",
    Icon: Square,
    className: "cell-free",
  },
  OCCUPIED: {
    word: "Occupied",
    Icon: Package,
    className: "cell-occupied",
  },
  TRANSFER: {
    word: "Transfer point",
    Icon: ArrowRightLeft,
    className: "cell-transfer",
  },
}

/**
 * The map cell is a summary. Barcode, load time and operator come from the
 * pallet detail endpoint, fetched only while an occupied bay is selected.
 */
function usePalletDetail(palletId: number) {
  return useQuery({
    queryKey: ["pallet", palletId],
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/pallets/{id}/", {
          params: { path: { id: palletId } },
        }),
      ),
    staleTime: 10_000,
  })
}

function dwellSince(loadedAt: string): string {
  const started = new Date(loadedAt).getTime()
  if (Number.isNaN(started)) {
    return "—"
  }
  return formatDwell(Math.max(0, (Date.now() - started) / 1000))
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="tech-row flex items-baseline justify-between gap-3">
      <dt className="tech-label">{label}</dt>
      <dd
        className="readout max-w-[64%] text-right text-[11px] leading-relaxed break-words text-foreground sm:text-xs"
        title={value}
      >
        {value}
      </dd>
    </div>
  )
}

function SpecSheet({ children }: { children: ReactNode }) {
  return (
    <dl className="panel-inset mt-4 rounded-[10px] px-3.5 py-1">{children}</dl>
  )
}

function StateChip({ state }: { state: Cell["state"] }) {
  const meta = STATE_META[state]
  const Icon = meta.Icon
  return (
    <span className={cn("chip gap-1.5", meta.className)}>
      <Icon
        className={cn("size-3.5", state === "OCCUPIED" && "fill-current")}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      {meta.word}
    </span>
  )
}

function FreeDetails({ code, canOperate, onLoad }: {
  code: string
  canOperate: boolean
  onLoad: () => void
}) {
  return (
    <>
      <SpecSheet>
        <SpecRow label="Location" value={code} />
        <SpecRow label="Status" value="Free" />
        <SpecRow label="Storage" value="1 pallet bay" />
      </SpecSheet>
      <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
        This storage bay is empty. A load occupies it immediately and the floor
        map picks up the change on its next poll.
      </p>
      {canOperate ? (
        <Button className="mt-4 w-full" onClick={onLoad}>
          Load here
        </Button>
      ) : (
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Auditors can inspect every bay; loading is reserved for technicians
          and admins.
        </p>
      )}
    </>
  )
}

function OccupiedSpec({
  cell,
  pallet,
  canOperate,
  onUnload,
}: {
  cell: Cell
  pallet: NonNullable<Cell["pallet"]>
  canOperate: boolean
  onUnload: () => void
}) {
  const detail = usePalletDetail(pallet.id)
  const loadedAt = detail.data?.loaded_at

  return (
    <>
      <SpecSheet>
        <SpecRow label="Location" value={cell.code} />
        <SpecRow label="Status" value="Occupied" />
        <SpecRow label="Pallet Number" value={pallet.pallet_number} />
        <SpecRow label="Barcode" value={detail.data?.barcode ?? "—"} />
        <SpecRow label="Product" value={pallet.product_name} />
        <SpecRow label="Quantity" value={String(pallet.quantity)} />
        <SpecRow label="Loaded At" value={loadedAt ? formatDateTime(loadedAt) : "—"} />
        <SpecRow label="Loaded By" value={detail.data?.loaded_by ?? "—"} />
        <SpecRow label="Dwell Time" value={loadedAt ? dwellSince(loadedAt) : "—"} />
      </SpecSheet>

      {detail.isError ? (
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          Pallet details unavailable; showing the map record.
        </p>
      ) : null}

      {canOperate ? (
        <Button variant="destructive" className="mt-4 w-full" onClick={onUnload}>
          Unload
        </Button>
      ) : (
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Auditors can inspect this bay and its pallet, but cannot unload
          stock.
        </p>
      )}
    </>
  )
}

function OccupiedDetails({
  cell,
  canOperate,
  onUnload,
}: {
  cell: Cell
  canOperate: boolean
  onUnload: () => void
}) {
  const pallet = cell.pallet
  if (!pallet) {
    return null
  }
  return (
    <OccupiedSpec
      cell={cell}
      pallet={pallet}
      canOperate={canOperate}
      onUnload={onUnload}
    />
  )
}

function TransferDetails({ code }: { code: string }) {
  return (
    <>
      <SpecSheet>
        <SpecRow label="Location" value={code} />
        <SpecRow label="Status" value="Transfer point" />
        <SpecRow label="Storage" value="None — transit only" />
      </SpecSheet>
      <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
        Pallets enter and leave the warehouse here. A1 never holds stock, so it
        cannot be a load destination or appear as an occupied bay.
      </p>
    </>
  )
}

function EmptyInspector() {
  return (
    <div className="panel-inset mt-3 px-3.5 py-3">
      <div className="flex items-center gap-2">
        <Crosshair className="size-4 text-muted-foreground" aria-hidden="true" />
        <p className="text-[13px] font-medium text-foreground">Select a bay</p>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Click a cell, or use Tab and Enter, to inspect its state, pallet and
        role-specific actions.
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border-subtle pt-2.5">
        <div>
          <dt className="tech-label">Floor</dt>
          <dd className="readout mt-1 text-[11px] text-foreground">25 bays</dd>
        </div>
        <div>
          <dt className="tech-label">Sync</dt>
          <dd className="readout mt-1 text-[11px] text-foreground">3 s</dd>
        </div>
      </dl>
    </div>
  )
}

export function BayInspector({
  cell,
  canOperate,
  onClose,
  onLoad,
  onUnload,
}: {
  cell: Cell | undefined
  canOperate: boolean
  onClose: () => void
  onLoad: () => void
  onUnload: () => void
}) {
  return (
    /*
     * Phones get a docked sheet above the tab bar; md returns the aside to the
     * document flow and lg makes it the sticky 360 px side panel.
     */
    <aside
      aria-label="Bay inspector"
      className={cn(
        "panel self-start",
        cell
          ? "fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 max-h-[70vh] overflow-y-auto rounded-t-2xl border-t border-border-strong md:static md:inset-x-auto md:bottom-auto md:z-auto md:max-h-none md:overflow-visible md:rounded-2xl md:border-border lg:sticky lg:top-[76px]"
          : "hidden md:block lg:sticky lg:top-[76px]",
      )}
    >
      {cell ? (
        <div className="flex justify-center pt-2 md:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full border border-border-strong bg-secondary" />
        </div>
      ) : null}

      <div className="p-4 lg:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="tech-label">BAY INSPECTOR</p>
          {cell ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cell details"
              className="-mt-2 -mr-2 grid size-11 place-items-center rounded-[10px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {cell ? (
          <div className="mt-1.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="readout text-[28px] leading-none font-semibold tracking-[0.02em] text-foreground">
                {cell.code}
              </h2>
              <StateChip state={cell.state} />
            </div>

            {cell.state === "FREE" ? (
              <FreeDetails code={cell.code} canOperate={canOperate} onLoad={onLoad} />
            ) : null}

            {cell.state === "OCCUPIED" ? (
              <OccupiedDetails
                cell={cell}
                canOperate={canOperate}
                onUnload={onUnload}
              />
            ) : null}

            {cell.state === "TRANSFER" ? (
              <TransferDetails code={cell.code} />
            ) : null}
          </div>
        ) : (
          <EmptyInspector />
        )}
      </div>
    </aside>
  )
}
