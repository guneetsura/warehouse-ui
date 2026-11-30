import { expect, test } from "@playwright/test"

type Role = "admin" | "auditor" | "technician"

const ROLE_USER = {
  admin: process.env.EVAL_ADMIN_USERNAME,
  auditor: process.env.EVAL_AUDITOR_USERNAME,
  technician: process.env.EVAL_TECHNICIAN_USERNAME,
} as const

const ROLE_PASSWORD = {
  admin: process.env.EVAL_ADMIN_PASSWORD,
  auditor: process.env.EVAL_AUDITOR_PASSWORD,
  technician: process.env.EVAL_TECHNICIAN_PASSWORD,
} as const

async function login(page: import("@playwright/test").Page, role: Role) {
  const username = ROLE_USER[role]
  const password = ROLE_PASSWORD[role]
  if (!username || !password) {
    throw new Error(`Missing EVAL_* credentials for the ${role} account`)
  }
  await page.goto("/login")
  await page.locator("#login-username").fill(username)
  await page.locator("#login-password").fill(password)
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByRole("heading", { name: "Warehouse floor" })).toBeVisible()
}

test.describe("role login and navigation", () => {
  test("admin sees Map, Shuttle, Dashboard and Users", async ({ page }) => {
    await login(page, "admin")
    const nav = page.locator("header nav")
    for (const label of ["Map", "Shuttle", "Dashboard", "Users"]) {
      await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible()
    }
  })

  test("auditor sees Map, Shuttle and Dashboard but not Users", async ({ page }) => {
    await login(page, "auditor")
    const nav = page.locator("header nav")
    for (const label of ["Map", "Shuttle", "Dashboard"]) {
      await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible()
    }
    await expect(nav.getByRole("link", { name: "Users", exact: true })).toHaveCount(0)
  })

  test("technician sees Map and Shuttle only, and the dashboard route redirects", async ({
    page,
  }) => {
    await login(page, "technician")
    const nav = page.locator("header nav")
    for (const label of ["Map", "Shuttle"]) {
      await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible()
    }
    await expect(nav.getByRole("link", { name: "Dashboard", exact: true })).toHaveCount(0)
    await expect(nav.getByRole("link", { name: "Users", exact: true })).toHaveCount(0)

    await page.goto("/dashboard")
    await expect(page.getByRole("heading", { name: "Warehouse floor" })).toBeVisible()
  })
})
