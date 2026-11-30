import { expect, test, type Page } from "@playwright/test"

import { storageStateFor } from "./global-setup"

test.use({ storageState: storageStateFor("admin") })

/**
 * Read a KPI number by its stable data-stat key. An occupied readout renders
 * "11 / 24", so the first number is the numerator; a plain "13" also works.
 */
async function statNumber(page: Page, key: string): Promise<number> {
  const value = page.locator(`[data-stat="${key}"]`)
  await expect(value).toBeVisible()
  const text = (await value.innerText()).trim()
  const match = text.match(/\d+(?:\.\d+)?/)
  if (!match) {
    throw new Error(`No numeric value in [data-stat="${key}"]: ${JSON.stringify(text)}`)
  }
  return Number(match[0])
}

test("dashboard counts equal the map counts", async ({ page }) => {
  await page.goto("/")
  const map = page.locator('section[aria-label="Warehouse map"]')
  await expect(map.getByRole("button", { name: /, free$/ }).first()).toBeVisible()
  const occupiedOnMap = await map.locator('button[aria-label*=", occupied, pallet "]').count()
  const freeOnMap = await map.locator('button[aria-label$=", free"]').count()
  expect(occupiedOnMap + freeOnMap).toBe(24)

  await page.goto("/dashboard")
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.locator('section[aria-label="Current statistics"]')).toBeVisible()

  expect(await statNumber(page, "occupied")).toBe(occupiedOnMap)
  expect(await statNumber(page, "free")).toBe(freeOnMap)

  const chart = page.locator("section").filter({ hasText: "Occupancy, last seven days" })
  await expect(chart.getByText("Occupancy, last seven days", { exact: true })).toBeVisible()
  await expect(chart.getByText("Closing count per warehouse-local day; today is live.")).toBeVisible()
  await expect(chart.getByText("Occupied", { exact: true })).toBeVisible()
  await expect(chart.getByText("Free", { exact: true })).toBeVisible()

  // The chart is a bar chart: the bars must actually paint, not just the axes.
  const bars = chart.locator(".recharts-bar-rectangle")
  await expect(bars.first()).toBeVisible()

  // The live "today" bar uses the signal orange. Reading the painted fill lets
  // either a hex value or the --accent token satisfy the check.
  const orangeBars = await bars.evaluateAll((rectangles) =>
    rectangles.filter((rectangle) => {
      const shape = rectangle.querySelector("path, rect") ?? rectangle
      return getComputedStyle(shape).fill.replace(/\s+/g, "") === "rgb(255,85,0)"
    }).length,
  )
  expect(orangeBars).toBeGreaterThan(0)
})
