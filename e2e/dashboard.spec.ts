import { expect, test } from "@playwright/test"

import { storageStateFor } from "./global-setup"

test.use({ storageState: storageStateFor("admin") })

async function statValue(page: import("@playwright/test").Page, label: string): Promise<string> {
  const stat = page
    .locator('section[aria-label="Current statistics"] > div')
    .filter({ hasText: label })
  return (await stat.locator("p.tabular-nums").innerText()).trim()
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

  const occupiedText = await statValue(page, "Occupied")
  expect(Number(occupiedText.split("/")[0]?.trim())).toBe(occupiedOnMap)
  expect(Number(await statValue(page, "Free cells"))).toBe(freeOnMap)

  const chart = page.locator("section").filter({ hasText: "Occupancy, last seven days" })
  await expect(chart.getByText("Closing count per warehouse-local day; today is live.")).toBeVisible()
  await expect(chart.getByText("Occupied", { exact: true })).toBeVisible()
  await expect(chart.getByText("Free", { exact: true })).toBeVisible()
  await expect(chart.locator(".recharts-line").first()).toBeVisible()
})
