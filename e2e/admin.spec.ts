import { expect, test, type Page } from "@playwright/test"

import {
  apiLogin,
  deactivateUser,
  findUser,
  me,
  RUN_ID,
  tokenFromState,
} from "./api"
import { storageStateFor } from "./global-setup"

test.use({ storageState: storageStateFor("admin") })

/** Accounts created by the U8 specs, removed after each test. */
const created: string[] = []

test.afterEach(async () => {
  const token = tokenFromState("admin")
  for (const username of created.splice(0)) {
    const removed = await deactivateUser(token, username)
    if (!removed) {
      console.warn(`Cleanup could not deactivate ${username}`)
    }
  }
})

async function createUser(
  page: Page,
  username: string,
  password: string,
  role: "AUDITOR" | "TECHNICIAN",
): Promise<void> {
  await page.goto("/users")
  await page.getByRole("button", { name: "New user" }).click()
  await page.locator("#user-username").fill(username)
  await page.locator("#user-password").fill(password)
  await page.locator("#user-role").selectOption(role)
  await page.getByRole("button", { name: "Create user" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
}

async function searchUser(page: Page, username: string): Promise<void> {
  await page.getByLabel("Search users").fill(username)
  await page.getByRole("button", { name: "Search" }).click()
  await expect(page.getByRole("row", { name: new RegExp(username) })).toBeVisible()
}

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

test("admin changes a user's role and the API stores it", async ({ page }) => {
  const username = `e2e_role_${RUN_ID}`
  const password = `E2e!${RUN_ID}-role`
  created.push(username)

  await createUser(page, username, password, "TECHNICIAN")
  await searchUser(page, username)

  const roleSelect = page.getByLabel(`Role for ${username}`)
  await expect(roleSelect).toHaveValue("TECHNICIAN")

  await roleSelect.selectOption("AUDITOR")

  // Only a successful PATCH produces this confirmation.
  await expect(
    page.locator('[role="status"]').filter({ hasText: `${username} is now an auditor.` }),
  ).toBeVisible()
  await expect(roleSelect).toHaveValue("AUDITOR")

  const token = tokenFromState("admin")
  const stored = await findUser(token, username)
  expect(stored?.role).toBe("AUDITOR")
  expect(stored?.is_active).toBe(true)
})

test("admin resets a password, revoking the user's existing sessions", async ({ page }) => {
  const username = `e2e_pw_${RUN_ID}`
  const firstPassword = `E2e!${RUN_ID}-one`
  const secondPassword = `E2e!${RUN_ID}-two`
  created.push(username)

  await createUser(page, username, firstPassword, "TECHNICIAN")

  const oldToken = await apiLogin(username, firstPassword)
  expect(await me(oldToken)).toBe(200)

  await searchUser(page, username)
  const row = page.getByRole("row", { name: new RegExp(username) })
  // The row action may be labelled "Password" or "Set password"; both are the
  // same reset flow.
  await row.getByRole("button", { name: /password/i }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await page.locator("#set-password").fill(secondPassword)
  await page.getByRole("button", { name: "Set password" }).click()

  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(
    page
      .locator('[role="status"]')
      .filter({ hasText: `Password updated for ${username}.` }),
  ).toBeVisible()

  // The old token is dead; only the new password works.
  expect(await me(oldToken)).toBe(401)
  const newToken = await apiLogin(username, secondPassword)
  expect(await me(newToken)).toBe(200)
})
