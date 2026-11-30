import { useState } from "react"

import { ApiError, type Cell } from "@/api/client"
import { useUnloadPallet } from "@/api/queries"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { ErrorBanner } from "@/components/ui/field"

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
  const pallet = cell.pallet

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
      <div className="space-y-4">
        <dl className="space-y-2 rounded-lg border border-border p-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Product</dt>
            <dd>{pallet.product_name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Quantity</dt>
            <dd>{pallet.quantity}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Location</dt>
            <dd>{cell.code}</dd>
          </div>
        </dl>

        <ErrorBanner message={banner} />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={unload} disabled={mutation.isPending}>
            {mutation.isPending ? "Unloading…" : "Unload pallet"}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
