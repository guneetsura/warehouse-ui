import { useState } from "react"
import { ArrowDownToLine, ArrowUpFromLine, Search } from "lucide-react"
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { useHistory, useInventory, useSummary, type InventoryParams } from "@/api/queries"
import { Button } from "@/components/ui/button"
import { ErrorBanner, Select, TextInput } from "@/components/ui/field"
import { formatDateTime, formatDay, formatDwell } from "@/lib/format"

function Stat({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

const ORDERING = [
  { value: "-loaded_at", label: "Newest load" },
  { value: "loaded_at", label: "Oldest load" },
  { value: "pallet_number", label: "Pallet number" },
  { value: "product_name", label: "Product" },
  { value: "quantity", label: "Quantity" },
  { value: "location", label: "Location" },
]

export function DashboardPage() {
  const summary = useSummary()
  const history = useHistory()

  const [search, setSearch] = useState("")
  const [submitted, setSubmitted] = useState("")
  const [status, setStatus] = useState<"STORED" | "UNLOADED" | "ALL">("STORED")
  const [ordering, setOrdering] = useState<InventoryParams["ordering"]>("-loaded_at")
  const [page, setPage] = useState(1)

  const inventory = useInventory({
    search: submitted,
    status,
    ordering,
    page,
    page_size: 25,
  })

  if (summary.isPending || history.isPending) {
    return <p className="text-sm text-muted-foreground">Loading the dashboard…</p>
  }

  if (summary.error || history.error || !summary.data || !history.data) {
    return <ErrorBanner message="The dashboard could not be loaded." />
  }

  const s = summary.data
  const h = history.data
  const chartData = h.points.map((point) => ({
    ...point,
    label: point.live ? "Today" : formatDay(point.date),
  }))
  const inv = inventory.data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Current statistics and the last seven warehouse-local days.
        </p>
      </div>

      <section aria-label="Current statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Occupied"
          value={`${s.occupied} / ${s.capacity}`}
          hint={`${s.utilisation_percent}% utilised`}
        />
        <Stat label="Free cells" value={String(s.free)} hint="Storage locations only" />
        <Stat label="Units on hand" value={String(s.units_on_hand)} hint={`${s.distinct_products} products`} />
        <Stat
          label="Today"
          value={`${s.loads_today} in / ${s.unloads_today} out`}
          hint="Loads and unloads since local midnight"
        />
      </section>

      <section className="rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold">Occupancy, last seven days</h2>
          <p className="text-xs text-muted-foreground">
            Closing count per warehouse-local day; today is live.
          </p>
        </div>
        <div className="mt-3 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, h.capacity]} allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(value) => value}
                labelFormatter={(label) => `${label}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="occupied"
                name="Occupied"
                stroke="var(--color-chart-1)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="free"
                name="Free"
                stroke="var(--color-chart-2)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {s.oldest_pallet ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Longest dwell: {s.oldest_pallet.pallet_number} ({s.oldest_pallet.product_name}) at{" "}
            {s.oldest_pallet.location}, {formatDwell(s.oldest_pallet.dwell_seconds)} since{" "}
            {formatDateTime(s.oldest_pallet.loaded_at)}.
          </p>
        ) : null}
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-border">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
            <h2 className="text-sm font-semibold">Inventory</h2>
            <form
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                setSubmitted(search.trim())
                setPage(1)
              }}
            >
              <TextInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pallet, barcode, product, cell"
                aria-label="Search the inventory"
                className="h-8 w-44 sm:w-64"
              />
              <Button type="submit" variant="outline" size="sm">
                <Search className="size-4" /> Search
              </Button>
            </form>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-border p-3">
            <Select
              aria-label="Status filter"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as typeof status)
                setPage(1)
              }}
              className="h-8 w-auto"
            >
              <option value="STORED">Stored</option>
              <option value="UNLOADED">Unloaded</option>
              <option value="ALL">Every status</option>
            </Select>
            <Select
              aria-label="Ordering"
              value={ordering}
              onChange={(event) => {
                setOrdering(event.target.value as InventoryParams["ordering"])
                setPage(1)
              }}
              className="h-8 w-auto"
            >
              {ORDERING.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Pallet</th>
                  <th className="px-3 py-2 font-medium">Product</th>
                  <th className="px-3 py-2 text-right font-medium">Qty</th>
                  <th className="px-3 py-2 font-medium">Cell</th>
                  <th className="px-3 py-2 font-medium">Loaded</th>
                  <th className="px-3 py-2 font-medium">Dwell</th>
                </tr>
              </thead>
              <tbody>
                {inv?.results.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">{row.pallet_number}</td>
                    <td className="px-3 py-2">{row.product_name}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.quantity}</td>
                    <td className="px-3 py-2">{row.location}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(row.loaded_at)}
                      <span className="block">by {row.loaded_by}</span>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">{formatDwell(row.dwell_seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {inv && inv.results.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              No pallets match this filter.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3 text-xs text-muted-foreground">
            <span>
              {inv ? `${inv.count} pallets · page ${inv.page} of ${inv.total_pages}` : "Loading…"}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!inv || inv.page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!inv || inv.page >= inv.total_pages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border p-4">
          <h2 className="text-sm font-semibold">Recent movements</h2>
          <ul className="mt-3 space-y-3">
            {s.recent_movements.length === 0 ? (
              <li className="text-sm text-muted-foreground">No movements yet.</li>
            ) : null}
            {s.recent_movements.map((movement) => (
              <li key={movement.id} className="flex gap-2 text-sm">
                <span
                  className={
                    movement.type === "LOAD"
                      ? "mt-0.5 rounded-md bg-emerald-100 p-1 text-emerald-800"
                      : "mt-0.5 rounded-md bg-rose-100 p-1 text-rose-800"
                  }
                  aria-hidden="true"
                >
                  {movement.type === "LOAD" ? (
                    <ArrowDownToLine className="size-3.5" />
                  ) : (
                    <ArrowUpFromLine className="size-3.5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate">
                    <span className="font-medium">{movement.pallet_number}</span>{" "}
                    {movement.type === "LOAD" ? "loaded into" : "unloaded from"}{" "}
                    {movement.location}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {movement.product_name} · {movement.actor} ·{" "}
                    {formatDateTime(movement.occurred_at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
