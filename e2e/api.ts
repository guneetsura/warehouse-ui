import { readFileSync } from "node:fs"

const API_BASE = process.env.API_BASE_URL ?? "http://127.0.0.1:8000"

/** Short id so pallet numbers are unique across repeated runs on one database. */
export const RUN_ID = Date.now().toString(36)

export type ApiCell = {
  code: string
  state: "FREE" | "OCCUPIED" | "TRANSFER"
  pallet: { id: number; pallet_number: string } | null
}

type ApiResult = { status: number; body: unknown }

async function request(path: string, token: string, init: RequestInit = {}): Promise<ApiResult> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
  })
  const body: unknown = await response.json().catch(() => null)
  return { status: response.status, body }
}

/** Read a token saved by global setup, so a test can talk to the API directly. */
export function tokenFromState(role: "admin" | "auditor" | "technician"): string {
  const raw = readFileSync(new URL(`./.auth/${role}.json`, import.meta.url), "utf8")
  const state = JSON.parse(raw) as {
    origins: { localStorage: { name: string; value: string }[] }[]
  }
  const entry = state.origins
    .flatMap((origin) => origin.localStorage)
    .find((item) => item.name === "warehouse.token")
  if (!entry) {
    throw new Error(`No warehouse.token in the saved ${role} storage state`)
  }
  return entry.value
}

export async function apiLogin(username: string, password: string): Promise<string> {
  const response = await fetch(`${API_BASE}/api/v1/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  })
  if (!response.ok) {
    throw new Error(`Login failed for ${username} with HTTP ${response.status}`)
  }
  const body = (await response.json()) as { token: string }
  return body.token
}

export async function me(token: string): Promise<number> {
  const result = await request("/api/v1/auth/me/", token)
  return result.status
}

export async function mapCells(token: string): Promise<ApiCell[]> {
  const result = await request("/api/v1/warehouse/map/", token)
  if (result.status !== 200) {
    throw new Error(`Map request failed with HTTP ${result.status}`)
  }
  return (result.body as { cells: ApiCell[] }).cells
}

export async function loadPallet(
  token: string,
  input: { pallet: string; barcode: string; product: string; quantity: number; location: string },
): Promise<number> {
  const result = await request("/api/v1/operations/load/", token, {
    method: "POST",
    body: JSON.stringify({
      pallet_number: input.pallet,
      barcode: input.barcode,
      product_name: input.product,
      quantity: input.quantity,
      location: input.location,
    }),
  })
  return result.status
}

export async function unloadLocation(token: string, location: string): Promise<number> {
  const cell = (await mapCells(token)).find((item) => item.code === location)
  if (!cell?.pallet) {
    return 204
  }
  const result = await request("/api/v1/operations/unload/", token, {
    method: "POST",
    body: JSON.stringify({ location, pallet_id: cell.pallet.id }),
  })
  return result.status
}

/** Make a cell free again. Used before a test takes the cell and in afterEach. */
export async function releaseCell(token: string, location: string): Promise<void> {
  const status = await unloadLocation(token, location)
  if (status !== 200 && status !== 204) {
    throw new Error(`Could not release ${location}: HTTP ${status}`)
  }
}

type AdminUserRow = { id: number; username: string; role: string; is_active: boolean }

/** Look a user up by username with an admin token; null when it does not exist. */
export async function findUser(
  token: string,
  username: string,
): Promise<AdminUserRow | null> {
  const result = await request(
    `/api/v1/users/?search=${encodeURIComponent(username)}&page_size=50`,
    token,
  )
  if (result.status !== 200) {
    throw new Error(`User lookup failed with HTTP ${result.status}`)
  }
  const rows = (result.body as { results: AdminUserRow[] }).results
  return rows.find((row) => row.username === username) ?? null
}

/** Remove access for a synthetic test account without going through the UI. */
export async function deactivateUser(token: string, username: string): Promise<boolean> {
  const user = await findUser(token, username)
  if (!user) {
    return true
  }
  if (!user.is_active) {
    return true
  }
  const result = await request(`/api/v1/users/${user.id}/`, token, {
    method: "PATCH",
    body: JSON.stringify({ is_active: false }),
  })
  return result.status === 200
}

export function uniquePallet(label: string): string {
  // The API stores pallet numbers uppercased, so generate them that way and the
  // same string can be used in assertions.
  return `PLT-${RUN_ID}-${label}`.toUpperCase().slice(0, 32)
}

export function uniqueBarcode(label: string): string {
  return `BC-${RUN_ID}-${label}`.slice(0, 64)
}
