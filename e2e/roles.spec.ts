import { expect, test } from "@playwright/test"

import { storageStateFor } from "./global-setup"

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

test.describe("theme switch", () => {
  // The role-login tests above sign in through the UI; this describe only
  // borrows the admin token so it can start on the map directly. Pin the
  // emulated OS scheme so "first visit" does not depend on the host machine.
  test.use({ storageState: storageStateFor("admin"), colorScheme: "light" })

  test("the shell theme toggles and the choice survives a reload", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { name: "Warehouse floor" })).toBeVisible()
    await expect(page.locator('section[aria-label="Warehouse map"]')).toBeVisible()

    const html = page.locator("html")
    const darkClass = /(?:^|\s)dark(?:\s|$)/
    const fitsViewport = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      )

    // A fresh context has no saved theme, so the shell starts light.
    await expect(html).not.toHaveClass(darkClass)

    await page.getByRole("button", { name: "Switch to dark theme" }).click()
    await expect(html).toHaveClass(darkClass)
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("warehouse.theme")))
      .toBe("dark")
    await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible()
    expect(await fitsViewport()).toBe(true)

    await page.reload()
    await expect(html).toHaveClass(darkClass)
    await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible()

    await page.getByRole("button", { name: "Switch to light theme" }).click()
    await expect(html).not.toHaveClass(darkClass)
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("warehouse.theme")))
      .toBe("light")
    expect(await fitsViewport()).toBe(true)
  })
})
