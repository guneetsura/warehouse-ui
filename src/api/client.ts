import createClient from "openapi-fetch"

import { API_BASE_URL } from "@/lib/env"
import type { components, paths } from "./schema"

export type Role = components["schemas"]["RoleEnum"]
export type SessionUser = components["schemas"]["User"]
export type Cell = components["schemas"]["Cell"]
export type CellState = components["schemas"]["StateEnum"]
export type MapResponse = components["schemas"]["MapResponse"]
export type MutationResponse = components["schemas"]["MutationResponse"]
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"]
export type LoadBody = components["schemas"]["LoadRequestRequest"]
export type UnloadBody = components["schemas"]["UnloadRequestRequest"]
export type LoginResponse = components["schemas"]["LoginResponse"]

const TOKEN_KEY = "warehouse.token"

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function storeToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: Record<string, string>
  readonly details?: Record<string, unknown>

  constructor(status: number, body: ErrorEnvelope) {
    super(body.message)
    this.name = "ApiError"
    this.status = status
    this.code = body.code
    this.fields = body.fields
    this.details = body.details
  }
}

function toEnvelope(value: unknown): ErrorEnvelope {
  if (value && typeof value === "object" && "code" in value && "message" in value) {
    return value as ErrorEnvelope
  }
  return { code: "UNEXPECTED", message: "Unexpected response from the server." }
}

const UNAUTHORIZED_EVENT = "warehouse:unauthorized"

export function expireSession(): void {
  // A failed login never reaches this: loginRequest throws straight away, so
  // its INVALID_CREDENTIALS message survives. Clearing twice is harmless, and
  // firing regardless of the stored token signs out a tab whose sibling tab
  // has already cleared it.
  clearToken()
  window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
}

export function onUnauthorized(handler: () => void): () => void {
  window.addEventListener(UNAUTHORIZED_EVENT, handler)
  return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler)
}

export function apiErrorFrom(status: number, error: unknown): ApiError {
  return new ApiError(status, toEnvelope(error))
}

export const api = createClient<paths>({
  baseUrl: API_BASE_URL,
})

api.use({
  onRequest({ request }) {
    const token = getToken()
    if (token) {
      request.headers.set("Authorization", `Bearer ${token}`)
    }
    return request
  },
})

type ApiResult = { data?: unknown; error?: unknown; response: Response }

/**
 * Resolve an openapi-fetch call, throwing an ApiError on failure.
 *
 * It takes the pending promise so the generated success type is inferred from
 * the operation itself; accepting the resolved union instead collapses `data`
 * to `{}`.
 */
export async function unwrap<R extends ApiResult>(
  pending: Promise<R>,
): Promise<NonNullable<R["data"]>> {
  const result = await pending
  if (result.error !== undefined) {
    if (result.response.status === 401) {
      expireSession()
    }
    throw apiErrorFrom(result.response.status, result.error)
  }
  if (!result.response.ok || result.data === undefined) {
    throw new ApiError(result.response.status, {
      code: "UNEXPECTED",
      message: "Unexpected response from the server.",
    })
  }
  return result.data as NonNullable<R["data"]>
}

export async function loginRequest(
  username: string,
  password: string,
): Promise<LoginResponse> {
  const result = await api.POST("/api/v1/auth/login/", {
    body: { username, password },
  })
  if (result.error !== undefined) {
    throw apiErrorFrom(result.response.status, result.error)
  }
  if (!result.data) {
    throw new ApiError(500, {
      code: "UNEXPECTED",
      message: "The server returned no login response.",
    })
  }
  return result.data
}

let mapCache: { etag: string; data: MapResponse } | null = null

/*
 * Some hosts rebuild a 304 at the edge and drop its Access-Control-* headers.
 * The browser then rejects the conditional request outright, so the first poll
 * succeeds and every later one fails with a CORS error. When that happens the
 * client stops sending If-None-Match for the rest of the session and polls
 * unconditionally: a full 200 costs a few kilobytes, a failed poll costs the
 * whole map.
 */
let conditionalRequests = true

export function clearMapCache(): void {
  mapCache = null
}

async function requestMap(etag: string | null): Promise<Response> {
  const headers = new Headers({ Accept: "application/json" })
  const token = getToken()
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }
  if (etag !== null) {
    headers.set("If-None-Match", etag)
  }
  return fetch(`${API_BASE_URL}/api/v1/warehouse/map/`, { headers })
}

/**
 * Poll the map with If-None-Match. A 304 reuses the last body, so an unchanged
 * warehouse costs no cell payload; any mutation clears the cache so the next
 * poll is a full 200.
 */
export async function fetchMap(): Promise<MapResponse> {
  const sentConditional = conditionalRequests && mapCache !== null
  let response: Response

  try {
    response = await requestMap(sentConditional && mapCache ? mapCache.etag : null)
  } catch (cause) {
    if (!sentConditional) {
      throw cause
    }
    // The conditional request never reached us: retry without the validator.
    conditionalRequests = false
    mapCache = null
    response = await requestMap(null)
  }

  if (response.status === 304) {
    if (mapCache) {
      return mapCache.data
    }
    // A mutation cleared the cache while this poll was in flight, so there is
    // no body to reuse; ask again unconditionally.
    conditionalRequests = false
    return fetchMap()
  }
  if (response.status === 401) {
    expireSession()
    throw apiErrorFrom(401, { code: "NOT_AUTHENTICATED", message: "Session expired." })
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    throw apiErrorFrom(response.status, body)
  }

  const data = (await response.json()) as MapResponse
  mapCache = { etag: response.headers.get("ETag") ?? "", data }
  return data
}
