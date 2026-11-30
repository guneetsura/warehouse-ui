import { useState } from "react"
import type { CSSProperties } from "react"
import { Search } from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from "recharts"

import { useHistory, useInventory, useSummary, type InventoryParams } from "@/api/queries"
import { Button } from "@/components/ui/button"
import { ErrorBanner, Select, TextInput } from "@/components/ui/field"
import { formatDay, formatDwell, formatLedgerTimestamp } from "@/lib/format"
import { cn } from "@/lib/utils"

const ORDERING = [
  { value: "-loaded_at", label: "Newest load" },
  { value: "loaded_at", label: "Oldest load" },
  { value: "pallet_number", label: "Pallet number" },
  { value: "product_name", label: "Product" },
  { value: "quantity", label: "Quantity" },
  { value: "location", label: "Location" },
]

const STATUS_FILTERS = ["STORED", "UNLOADED", "ALL"] as const

// SVG accepts CSS variables, so the chart inverts with the shell theme.
const CARBON = "var(--chart-occupied)"
const FREE = "var(--chart-free)"
const SIGNAL = "var(--accent)"

const MONO_FONT = '"Geist Mono Variable", ui-monospace, monospace'

function OccupancyTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) {
    return null
  }
  const occupied = payload.find((entry) => entry.dataKey === "occupied")
  const free = payload.find((entry) => entry.dataKey === "free")
  const isToday = label === "TODAY"

  return (
    <div className="rounded-[10px] border border-border bg-card px-3 py-2.5 shadow-[var(--panel-shadow)]">
      <p className="text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
        {String(label)}
      </p>
      <dl className="mt-2 space-y-1">
        <div className="flex items-baseline justify-between gap-6">
          <dt className="flex items-center gap-1.5 text-[11px] text-muted-strong">
            <span
              className="size-2 rounded-[2px]"
              style={{ background: isToday ? SIGNAL : CARBON }}
              aria-hidden="true"
            />
            Occupied
          </dt>
          <dd className="readout text-xs font-medium text-foreground">
            {String(occupied?.value ?? 0)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-6">
          <dt className="flex items-center gap-1.5 text-[11px] text-muted-strong">
            <span
              className="size-2 rounded-[2px] border border-border-strong"
              style={{ background: FREE }}
              aria-hidden="true"
            />
            Free
          </dt>
          <dd className="readout text-xs font-medium text-foreground">
            {String(free?.value ?? 0)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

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

  const header = (
    <div>
      <p className="tech-label">OPERATIONS // CLOSING LEDGER</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Live occupancy, the last seven closing counts and every pallet the floor has seen.
      </p>
    </div>
  )

  if (summary.isPending || history.isPending) {
    return (
      <div className="space-y-5">
        {header}
        <div className="panel flex items-center gap-3 p-5 text-sm text-muted-foreground">
          <span className="live-dot" aria-hidden="true" />
          Aggregating warehouse telemetry…
        </div>
      </div>
    )
  }

  if (summary.error || history.error || !summary.data || !history.data) {
    return (
      <div className="space-y-5">
        {header}
        <ErrorBanner message="The dashboard could not be loaded." />
      </div>
    )
  }

  const s = summary.data
  const h = history.data
  const inv = inventory.data

  const chartData = h.points.map((point) => ({
    ...point,
    label: point.live ? "TODAY" : formatDay(point.date),
  }))
  const liveIndex = chartData.findIndex((point) => point.live)

  /**
   * Both segments of a day share the same index delay, so the column rises as
   * one block instead of the two halves arriving apart.
   */
  const barGroup = (index: number, children: React.ReactNode) => (
    <g className="bar-col" style={{ "--bar-index": index } as CSSProperties}>
      {children}
    </g>
  )

  const occupiedBarShape = ({ x, y, width, height, index }: BarShapeProps) =>
    barGroup(
      index,
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={index === liveIndex ? SIGNAL : CARBON}
      />,
    )

  /** Rounded top corners, square base, plus the LIVE tag on today's bar. */
  const freeBarShape = ({ x, y, width, height, index }: BarShapeProps) => {
    const radius = Math.min(3, width / 2, height / 2)
    const path = [
      `M${x},${y + height}`,
      `L${x},${y + radius}`,
      `Q${x},${y} ${x + radius},${y}`,
      `L${x + width - radius},${y}`,
      `Q${x + width},${y} ${x + width},${y + radius}`,
      `L${x + width},${y + height}`,
      "Z",
    ].join(" ")

    return barGroup(
      index,
      <g>
        <path d={path} fill={FREE} />
        {index === liveIndex ? (
          <g>
            <rect
              x={x + width / 2 - 17}
              y={y - 16}
              width={34}
              height={12}
              rx={2}
              fill={SIGNAL}
            />
            <text
              x={x + width / 2}
              y={y - 7}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="7.5"
              fontWeight={700}
              fontFamily={MONO_FONT}
              letterSpacing="0.08em"
            >
              LIVE
            </text>
          </g>
        ) : null}
      </g>,
    )
  }

  const utilisation = Math.round(s.utilisation_percent)
  const occupiedRatio = s.capacity > 0 ? Math.min(100, (s.occupied / s.capacity) * 100) : 0
  const movements = s.recent_movements.slice(0, 10)

  return (
    <div className="space-y-5">
      {header}

      <section
        aria-label="Current statistics"
        className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--panel-shadow)] lg:grid-cols-4"
      >
        <div
          className="rise-stagger flex h-full flex-col border-r border-b border-border p-4 sm:p-5 lg:border-b-0"
          style={{ "--stagger-index": 0 } as CSSProperties}
        >
          <p className="tech-label">Occupied</p>
          <p
            data-stat="occupied"
            className="readout tabular-nums mt-2 text-[28px] leading-none font-semibold tracking-tight text-foreground"
          >
            {s.occupied} / {s.capacity}
          </p>
          <div className="mt-auto pt-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="tech-label">Free cells</span>
              <span
                data-stat="free"
                className="readout tabular-nums text-sm font-medium text-foreground"
              >
                {s.free}
              </span>
            </div>
            <div
              className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--chart-track)]"
              aria-hidden="true"
            >
              <div
                className="bar-grow h-full rounded-full bg-[var(--chart-occupied)]"
                style={{ width: `${occupiedRatio}%` }}
              />
            </div>
          </div>
        </div>

        <div
          className="rise-stagger flex h-full flex-col border-b border-border p-4 sm:p-5 lg:border-r lg:border-b-0"
          style={{ "--stagger-index": 1 } as CSSProperties}
        >
          <p className="tech-label">Utilisation</p>
          <p
            data-stat="utilisation"
            className="readout tabular-nums mt-2 text-[28px] leading-none font-semibold tracking-tight text-foreground"
          >
            {utilisation}%
          </p>
          <p className="mt-auto pt-3 text-[11px] text-muted-foreground">
            {s.capacity} storage bays
          </p>
        </div>

        <div
          className="rise-stagger flex h-full flex-col border-r border-border p-4 sm:p-5 lg:border-r"
          style={{ "--stagger-index": 2 } as CSSProperties}
        >
          <p className="tech-label">Units on hand</p>
          <p
            data-stat="units"
            className="readout tabular-nums mt-2 text-[28px] leading-none font-semibold tracking-tight text-foreground"
          >
            {s.units_on_hand.toLocaleString()}
          </p>
          <p className="mt-auto pt-3 text-[11px] text-muted-foreground">
            {s.distinct_products} distinct products
          </p>
        </div>

        <div
          className="rise-stagger flex h-full flex-col p-4 sm:p-5"
          style={{ "--stagger-index": 3 } as CSSProperties}
        >
          <p className="tech-label">Today</p>
          <p className="mt-2 flex items-baseline gap-1.5 text-[28px] leading-none font-semibold tracking-tight">
            <span data-stat="today-in" className="readout tabular-nums text-foreground">
              {s.loads_today}
            </span>
            <span className="readout text-xs font-normal text-muted-foreground">in</span>
            <span className="px-0.5 text-lg font-normal text-border-strong">/</span>
            <span data-stat="today-out" className="readout tabular-nums text-foreground">
              {s.unloads_today}
            </span>
            <span className="readout text-xs font-normal text-muted-foreground">out</span>
          </p>
          <div className="mt-auto border-t border-border-subtle pt-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="tech-label">Oldest dwell</span>
              <span
                data-stat="oldest-dwell"
                className="readout tabular-nums text-sm font-medium text-foreground"
              >
                {s.oldest_pallet ? formatDwell(s.oldest_pallet.dwell_seconds) : "—"}
              </span>
            </div>
            <p className="mt-1 truncate text-[10px] text-muted-foreground">
              {s.oldest_pallet ? (
                <>
                  <span className="readout text-muted-strong">
                    {s.oldest_pallet.pallet_number}
                  </span>{" "}
                  · {s.oldest_pallet.location}
                </>
              ) : (
                "No pallet stored"
              )}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="panel min-w-0 p-5 sm:p-6">
          <figure
            aria-label={`Occupancy for the last seven days. Today's closing count is ${s.occupied} of ${h.capacity}, matching the live warehouse map.`}
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="tech-label">07-DAY CLOSING OCCUPANCY</p>
                <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-foreground">
                  Occupancy, last seven days
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-strong">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-[2px] bg-[var(--chart-occupied)]"
                    aria-hidden="true"
                  />
                  Occupied
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-[2px] border border-border-strong bg-[var(--chart-free)]"
                    aria-hidden="true"
                  />
                  Free
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                  Live
                </span>
              </div>
            </div>

            <div className="mt-4 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 26, right: 6, bottom: 0, left: 0 }}
                  barCategoryGap="22%"
                >
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeWidth={1} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{
                      fontSize: 10,
                      fill: "var(--chart-axis)",
                      fontFamily: MONO_FONT,
                    }}
                  />
                  <YAxis
                    domain={[0, h.capacity]}
                    allowDecimals={false}
                    width={30}
                    tickLine={false}
                    axisLine={false}
                    tick={{
                      fontSize: 10,
                      fill: "var(--chart-axis)",
                      fontFamily: MONO_FONT,
                    }}
                  />
                  <Tooltip
                    content={OccupancyTooltip}
                    cursor={{ fill: "rgba(148,163,184,0.12)" }}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="occupied"
                    name="Occupied"
                    stackId="capacity"
                    maxBarSize={44}
                    shape={occupiedBarShape}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="free"
                    name="Free"
                    stackId="capacity"
                    maxBarSize={44}
                    shape={freeBarShape}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-border-subtle pt-3">
              <span className="text-xs text-muted-foreground">
                Closing count per warehouse-local day; today is live.
              </span>
              <span className="readout text-[10px] text-muted-foreground">
                CAP {h.capacity} · {h.timezone}
              </span>
            </figcaption>
            <p className="sr-only">
              Today&apos;s occupied count of {s.occupied} equals the live warehouse map.
            </p>
          </figure>
        </section>

        <section className="panel flex min-w-0 flex-col overflow-hidden xl:h-full">
          <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
            <h2 className="tech-label text-foreground">MOVEMENT LEDGER</h2>
            <span className="readout text-[10px] tracking-[0.06em] text-muted-foreground">
              {movements.length} EVENTS
            </span>
          </div>
          <div className="relative min-h-0 xl:flex-1">
            <ul className="max-h-[340px] divide-y divide-border-subtle overflow-y-auto xl:absolute xl:inset-0 xl:max-h-none">
              {movements.length === 0 ? (
              <li className="px-5 py-6 text-sm text-muted-foreground">
                No movements yet.
              </li>
            ) : null}
              {movements.map((movement) => (
                <li key={movement.id} className="px-5 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex h-5 items-center rounded-full border px-2 font-mono text-[9px] font-medium tracking-[0.1em]",
                        movement.type === "LOAD"
                          ? "border-free-border bg-free-surface text-free-ink"
                          : "border-occupied-border bg-occupied-surface text-occupied-ink",
                      )}
                    >
                      {movement.type}
                    </span>
                    <span className="readout rounded-[4px] border border-border bg-background-raised px-1.5 py-0.5 text-[10px] font-medium text-muted-strong">
                      {movement.location}
                    </span>
                    <span className="readout truncate text-xs font-medium text-foreground">
                      {movement.pallet_number}
                    </span>
                  </div>
                  <span className="readout shrink-0 text-right text-[10px] text-muted-foreground">
                    {formatLedgerTimestamp(movement.occurred_at)}
                  </span>
                </div>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">
                    {movement.actor} · {movement.product_name}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="panel min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5 sm:px-4">
          <div className="mr-auto flex items-baseline gap-2">
            <h2 className="tech-label text-foreground">PALLET INVENTORY</h2>
            <span className="readout text-[11px] text-muted-foreground">
              {inv ? `${inv.count} PALLETS` : "—"}
            </span>
          </div>

          <div
            role="group"
            aria-label="Inventory status"
            className="inline-flex w-full rounded-[10px] bg-secondary p-1 sm:w-auto"
          >
            {STATUS_FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => {
                  setStatus(value)
                  setPage(1)
                }}
                className={cn(
                  "h-11 flex-1 rounded-[7px] px-3 font-mono text-[10px] font-medium tracking-[0.08em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8 sm:flex-none",
                  status === value
                    ? "bg-[#141619] text-white dark:bg-[#232730] dark:text-[#F8FAFC]"
                    : "text-muted-strong hover:text-foreground",
                )}
              >
                {value}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="tech-label">Sort</span>
            <Select
              aria-label="Ordering"
              value={ordering}
              onChange={(event) => {
                setOrdering(event.target.value as InventoryParams["ordering"])
                setPage(1)
              }}
              className="h-11 w-auto text-xs sm:h-9"
            >
              {ORDERING.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <form
            className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto sm:flex-none"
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
              className="h-11 min-w-0 flex-1 text-xs sm:h-9 sm:w-56 sm:flex-none"
            />
            <Button type="submit" variant="outline" size="sm">
              <Search className="size-3.5" aria-hidden="true" /> Search
            </Button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-sm">
            <thead className="bg-background-raised text-left">
              <tr className="border-b border-border">
                {["Pallet", "Barcode", "Product", "Qty", "Cell", "Status", "Dwell"].map(
                  (heading) => (
                    <th
                      key={heading}
                      className={cn(
                        "tech-label font-semibold whitespace-nowrap px-4 py-2.5",
                        (heading === "Qty" || heading === "Dwell") && "text-right",
                      )}
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {!inv ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-sm text-muted-foreground">
                    <span className="live-dot mr-2 align-middle" aria-hidden="true" />
                    Reading inventory…
                  </td>
                </tr>
              ) : null}
              {inv && inv.results.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-sm text-muted-foreground">
                    No pallets match this filter.
                  </td>
                </tr>
              ) : null}
              {inv?.results.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-border-subtle transition-colors hover:bg-background-raised"
                >
                  <td className="readout px-4 py-2.5 text-xs font-medium whitespace-nowrap text-foreground">
                    {row.pallet_number}
                  </td>
                  <td className="readout px-4 py-2.5 text-[11px] whitespace-nowrap text-muted-foreground">
                    {row.barcode}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-foreground">{row.product_name}</td>
                  <td className="readout tabular-nums px-4 py-2.5 text-right text-xs text-foreground">
                    {row.quantity}
                  </td>
                  <td className="readout px-4 py-2.5 text-xs whitespace-nowrap text-muted-strong">
                    {row.location}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={cn(
                        "inline-flex h-5 items-center rounded-full border px-2 font-mono text-[9px] font-medium tracking-[0.08em] uppercase",
                        row.status === "STORED"
                          ? "border-free-border bg-free-surface text-free-ink"
                          : "border-border bg-background-raised text-muted-strong",
                      )}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="readout px-4 py-2.5 text-right text-[11px] whitespace-nowrap text-muted-strong">
                    {formatDwell(row.dwell_seconds)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 sm:px-5">
          <span className="readout text-[10px] tracking-[0.06em] text-muted-foreground">
            {inv ? `${inv.count} PALLETS · PAGE ${inv.page}/${inv.total_pages}` : "LOADING…"}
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
      </section>
    </div>
  )
}
