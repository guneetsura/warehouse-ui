import { expect, test } from "@playwright/test"

import { storageStateFor } from "./global-setup"

test.use({ storageState: storageStateFor("technician"), viewport: { width: 375, height: 812 } })

test("the map and the load dialog work at 375 px", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Warehouse floor" })).toBeVisible()

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  )
  expect(overflow).toBe(false)

  // Small screens get the bottom tab bar instead of the header links.
  await expect(page.locator('nav[aria-label="Main"]').last()).toBeVisible()

  const cell = page.locator('button[aria-label$=", free"]').first()
  const box = await cell.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.width).toBeGreaterThanOrEqual(44)
  expect(box!.height).toBeGreaterThanOrEqual(44)

  await cell.click()
  await page.getByRole("button", { name: "Load here" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()

  // Bottom sheet: full width of the viewport and anchored to the bottom.
  const dialogBox = await dialog.boundingBox()
  expect(dialogBox).not.toBeNull()
  expect(dialogBox!.width).toBeGreaterThanOrEqual(370)
  expect(dialogBox!.y + dialogBox!.height).toBeGreaterThanOrEqual(810)

  const stillOverflowing = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  )
  expect(stillOverflowing).toBe(false)

  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
})
