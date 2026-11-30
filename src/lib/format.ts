export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

/** Compact ledger stamp: "Nov 30, 19:35", fixed to en-US for a stable table. */
export function formatLedgerTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }
  const month = date.toLocaleDateString("en-US", { month: "short" })
  const day = String(date.getDate()).padStart(2, "0")
  const time = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
  return `${month} ${day}, ${time}`
}

export function formatDay(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
  })
}

/** Whole minutes/hours/days, for how long a pallet has been in stock. */
export function formatDwell(seconds: number): string {
  if (seconds < 3600) {
    return `${Math.max(1, Math.round(seconds / 60))} min`
  }
  const hours = Math.floor(seconds / 3600)
  const days = Math.floor(hours / 24)
  const rest = hours % 24
  return days > 0 ? `${days}d ${rest}h` : `${hours}h`
}

/** Clock time only, used for the map's "updated at" line. */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { timeStyle: "medium" })
}
