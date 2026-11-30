import { useState } from "react"
import { ArrowUpFromLine } from "lucide-react"

import { ApiError, type Cell } from "@/api/client"
import { useUnloadPallet } from "@/api/queries"
import { Spinner } from "@/components/Spinner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { ErrorBanner } from "@/components/ui/field"

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border-subtle py-2.5 last:border-b-0">
      <dt className="tech-label">{label}</dt>
      <dd className="readout max-w-[62%] text-right text-xs break-words">{value}</dd>
    </div>
  )
}

export function UnloadDialog({
  cell,
  onUnloaded,
  onClose,
}: {
  cell: Cell
  onUnloaded?: (cell: Cell, palletNumber: string) => void
  onClose: () => void
}) {
  const mutation = useUnloadPallet()
  const [banner, setBanner] = useState<string | null>(null)
  // Freeze the occupant the operator confirmed. The map keeps polling, and a
  // pallet swapped in by another session must not silently replace the one
  // named in this dialog (the API would accept the newer id as a match).
  const [pallet] = useState(cell.pallet)

  if (!pallet) {
    return null
  }

  const unload = () => {
    setBanner(null)
    mutation.mutate(
      { location: cell.code, pallet_id: pallet.id },
      {
        onSuccess: (result) => {
          onUnloaded?.(result.cell, pallet.pallet_number)
          onClose()
        },
        onError: (cause) => {
          if (cause instanceof ApiError) {
            if (cause.code === "STALE_PALLET") {
              const current = cause.details?.current_pallet as
                | { pallet_number?: string }
                | undefined
              setBanner(
                `That cell now holds ${current?.pallet_number ?? "another pallet"}. The map is refreshing; check it and try again.`,
              )
              return
            }
            setBanner(cause.message)
            return
          }
          setBanner("The pallet could not be unloaded.")
        },
      },
    )
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Unload ${pallet.pallet_number}?`}
      description={`${cell.code} becomes free and the pallet leaves warehouse stock. The history keeps the movement.`}
    >
      <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-border bg-background-raised px-3 py-2">
        <span className="tech-label flex items-center gap-2">
          <ArrowUpFromLine className="size-3.5 text-(--occupied-ink)" aria-hidden="true" />
          Outbound
        </span>
        <span className="readout text-[10px] text-muted-foreground">CELL {cell.code}</span>
      </div>

      <div className="space-y-4">
        <dl className="rounded-md border border-border bg-background-raised px-3 py-1 text-sm">
          <DetailRow label="Pallet" value={pallet.pallet_number} />
          <DetailRow label="Product" value={pallet.product_name} />
          <DetailRow label="Quantity" value={String(pallet.quantity)} />
          <DetailRow label="Location" value={cell.code} />
        </dl>

        <ErrorBanner message={banner} />

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={unload} disabled={mutation.isPending}>
            {mutation.isPending ? <Spinner /> : null}
            {mutation.isPending ? "Unloading…" : "Unload pallet"}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
