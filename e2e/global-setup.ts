import { mkdir, writeFile } from "node:fs/promises"
import { resolve } from "node:path"

const API_BASE = process.env.API_BASE_URL ?? "http://127.0.0.1:8000"
const UI_BASE = process.env.UI_BASE_URL ?? process.env.BASE_URL ?? "http://127.0.0.1:5173"
const AUTH_DIR = resolve("e2e/.auth")

export const ROLES = ["admin", "auditor", "technician"] as const
export type RoleName = (typeof ROLES)[number]

export function storageStateFor(role: RoleName): string {
  return resolve(AUTH_DIR, `${role}.json`)
}

/**
 * Log in once per role through the API and store the token where the browser
 * expects it. Credentials come only from EVAL_* variables; missing ones are
 * reported by name, never by value.
 */
export default async function globalSetup(): Promise<void> {
  const missing = ROLES.flatMap((role) =>
    [`EVAL_${role.toUpperCase()}_USERNAME`, `EVAL_${role.toUpperCase()}_PASSWORD`].filter(
      (name) => !process.env[name],
    ),
  )
  if (missing.length > 0) {
    throw new Error(
      `Missing test credentials: ${missing.join(", ")}. Set them in the current shell (they are supplied by the evaluator).`,
    )
  }

  const origin = new URL(UI_BASE).origin
  await mkdir(AUTH_DIR, { recursive: true })

  for (const role of ROLES) {
    const prefix = `EVAL_${role.toUpperCase()}`
    const response = await fetch(`${API_BASE}/api/v1/auth/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: process.env[`${prefix}_USERNAME`],
        password: process.env[`${prefix}_PASSWORD`],
      }),
    })
    if (!response.ok) {
      throw new Error(
        `Could not log in the ${role} account through ${API_BASE} (HTTP ${response.status}). Check the EVAL_* values and that the API is seeded.`,
      )
    }
    const body = (await response.json()) as { token: string }
    await writeFile(
      storageStateFor(role),
      JSON.stringify(
        {
          cookies: [],
          origins: [
            {
              origin,
              localStorage: [{ name: "warehouse.token", value: body.token }],
            },
          ],
        },
        null,
        2,
      ),
    )
  }
}
