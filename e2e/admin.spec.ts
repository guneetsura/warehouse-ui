import { expect, test } from "@playwright/test"

import { apiLogin, me, RUN_ID } from "./api"
import { storageStateFor } from "./global-setup"

test.use({ storageState: storageStateFor("admin") })

test("admin creates a usable user, then deactivation ends that session", async ({ page }) => {
  const username = `e2e_${RUN_ID}`
  // Synthetic, generated per run; never a real credential and never logged.
  const password = `E2e!${RUN_ID}-pass`

  await page.goto("/users")
  await page.getByRole("button", { name: "New user" }).click()
  await page.locator("#user-username").fill(username)
  await page.locator("#user-password").fill(password)
  await page.locator("#user-role").selectOption("TECHNICIAN")
  await page.getByRole("button", { name: "Create user" }).click()

  await expect(page.getByRole("dialog")).toHaveCount(0)
  await page.getByLabel("Search users").fill(username)
  await page.getByRole("button", { name: "Search" }).click()
  const row = page.getByRole("row", { name: new RegExp(username) })
  await expect(row).toBeVisible()

  // The new account can really log in and use its token.
  const userToken = await apiLogin(username, password)
  expect(await me(userToken)).toBe(200)

  await row.getByRole("button", { name: "Deactivate" }).click()
  await expect(row.getByText("Inactive")).toBeVisible()

  // Deactivation revokes the tokens the user already held.
  expect(await me(userToken)).toBe(401)
})
