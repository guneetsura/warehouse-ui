import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowDownToLine } from "lucide-react"

import { ApiError, type Cell } from "@/api/client"
import { useLoadPallet } from "@/api/queries"
import { Spinner } from "@/components/Spinner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { ErrorBanner, Field, Select, TextInput } from "@/components/ui/field"

const schema = z.object({
  pallet_number: z.string().trim().min(1, "Required").max(32, "At most 32 characters"),
  barcode: z.string().trim().min(1, "Required").max(64, "At most 64 characters"),
  product_name: z.string().trim().min(1, "Required").max(120, "At most 120 characters"),
  quantity: z
    .string()
    .min(1, "Enter a quantity")
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 99_999,
      "Enter a whole number from 1 to 99,999",
    ),
  location: z.string().min(1, "Choose a cell"),
})

type Values = z.infer<typeof schema>

const LOAD_FIELDS = ["pallet_number", "barcode", "product_name", "quantity", "location"] as const

function isLoadField(value: string): value is (typeof LOAD_FIELDS)[number] {
  return (LOAD_FIELDS as readonly string[]).includes(value)
}

export function LoadDialog({
  initialLocation,
  freeCells,
  onLoaded,
  onClose,
}: {
  initialLocation?: string
  freeCells: string[]
  onLoaded?: (cell: Cell, palletNumber: string) => void
  onClose: () => void
}) {
  const mutation = useLoadPallet()
  const [banner, setBanner] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      pallet_number: "",
      barcode: "",
      product_name: "",
      quantity: "1",
      location: initialLocation ?? freeCells[0] ?? "",
    },
  })

  // The cell was free when the dialog opened. If it fills up while the form is
  // open, keep it selectable so the submit reaches the API and the 409 is shown.
  const choices =
    initialLocation && !freeCells.includes(initialLocation)
      ? [initialLocation, ...freeCells]
      : freeCells

  const onSubmit = handleSubmit((values) => {
    setBanner(null)
    mutation.mutate(
      { ...values, quantity: Number(values.quantity) },
      {
        onSuccess: (result) => {
          onLoaded?.(result.cell, result.pallet.pallet_number)
          onClose()
        },
        onError: (cause) => {
          if (cause instanceof ApiError) {
            if (cause.fields) {
              for (const [field, message] of Object.entries(cause.fields)) {
                if (isLoadField(field)) {
                  setError(field, { message })
                }
              }
            }
            setBanner(cause.message)
            return
          }
          setBanner("The pallet could not be loaded.")
        },
      },
    )
  })

  return (
    <Dialog
      open
      onClose={onClose}
      title="Load a pallet"
      description="The pallet is stored in the chosen cell immediately; A1 is only the transfer point."
    >
      <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-border bg-background-raised px-3 py-2">
        <span className="tech-label flex items-center gap-2">
          <ArrowDownToLine className="size-3.5 text-(--free-ink)" aria-hidden="true" />
          Inbound
        </span>
        <span className="readout text-[10px] text-muted-foreground">
          {freeCells.length} SLOT{freeCells.length === 1 ? "" : "S"} AVAILABLE
        </span>
      </div>

      {choices.length === 0 ? (
        <ErrorBanner message="There are no free storage cells. Unload a pallet first." />
      ) : (
        <form className="space-y-4" noValidate onSubmit={onSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pallet number" htmlFor="load-pallet" error={errors.pallet_number?.message}>
              <TextInput
                id="load-pallet"
                autoFocus
                placeholder="PLT-0100"
                autoComplete="off"
                spellCheck={false}
                {...register("pallet_number")}
              />
            </Field>
            <Field label="Barcode" htmlFor="load-barcode" error={errors.barcode?.message}>
              <TextInput
                id="load-barcode"
                placeholder="8901234500100"
                autoComplete="off"
                spellCheck={false}
                {...register("barcode")}
              />
            </Field>
          </div>

          <Field label="Product" htmlFor="load-product" error={errors.product_name?.message}>
            <TextInput
              id="load-product"
              placeholder="Synthetic widget"
              autoComplete="off"
              {...register("product_name")}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Quantity"
              htmlFor="load-quantity"
              error={errors.quantity?.message}
              hint="1 to 99,999"
            >
              <TextInput
                id="load-quantity"
                type="number"
                inputMode="numeric"
                min={1}
                max={99999}
                {...register("quantity")}
              />
            </Field>
            <Field label="Destination" htmlFor="load-location" error={errors.location?.message}>
              <Select id="load-location" {...register("location")}>
                {choices.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <ErrorBanner message={banner} />

          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Spinner /> : null}
              {mutation.isPending ? "Loading…" : "Load pallet"}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
