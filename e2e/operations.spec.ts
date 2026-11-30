import { expect, test } from "@playwright/test"

import {
  loadPallet,
  mapCells,
  releaseCell,
  tokenFromState,
  uniqueBarcode,
  uniquePallet,
} from "./api"
import { storageStateFor } from "./global-setup"

// Column E is never used by the seed, so every mutating test can claim a cell
// there without disturbing the sample data.
const CLAIMED = ["E1", "E2", "E3", "E4"] as const

test.use({ storageState: storageStateFor("technician") })

let token: string

test.beforeAll(() => {
  token = tokenFromState("technician")
})

test.beforeEach(async () => {
  for (const code of CLAIMED) {
    await releaseCell(token, code)
  }
})

test.afterEach(async () => {
  const status = test.info().status
  for (const code of CLAIMED) {
    try {
      await releaseCell(token, code)
    } catch (error) {
      // Cleanup must run even after a failed test, but a cleanup failure must
      // not hide a real failure; it is only raised when the test itself passed.
      if (status === "passed") {
        throw error
      }
    }
  }
})

async function openCell(page: import("@playwright/test").Page, code: string, state: string) {
  const label = state === "free" ? `${code}, free` : `${code}, occupied`
  await page.getByRole("button", { name: label, exact: false }).click()
}

test("technician loads a pallet into a free cell", async ({ page }) => {
  const pallet = uniquePallet("load")
  await page.goto("/")

  await openCell(page, "E1", "free")
  await page.getByRole("button", { name: "Load here" }).click()

  await page.locator("#load-pallet").fill(pallet)
  await page.locator("#load-barcode").fill(uniqueBarcode("load"))
  await page.locator("#load-product").fill("E2E widget")
  await page.locator("#load-quantity").fill("7")
  await page.locator("#load-location").selectOption("E1")
  await page.getByRole("button", { name: "Load pallet" }).click()

  await expect(
    page.getByRole("status").filter({ hasText: `${pallet} was loaded into E1.` }),
  ).toBeVisible()
  const cell = page.getByRole("button", { name: `E1, occupied, pallet ${pallet}` })
  await expect(cell).toBeVisible()

  // The details panel must agree with what was just loaded.
  const details = page.locator("aside")
  await expect(details).toContainText(pallet)
  await expect(details).toContainText("E2E widget")
  await expect(details).toContainText("7")
})

test("loading into a cell taken meanwhile is rejected and changes nothing", async ({ page }) => {
  const first = uniquePallet("winner")
  const second = uniquePallet("loser")

  await page.goto("/")
  await openCell(page, "E2", "free")
  await page.getByRole("button", { name: "Load here" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()

  // Another session wins the race while this form is open.
  expect(
    await loadPallet(token, {
      pallet: first,
      barcode: uniqueBarcode("winner"),
      product: "Race winner",
      quantity: 3,
      location: "E2",
    }),
  ).toBe(201)

  await page.locator("#load-pallet").fill(second)
  await page.locator("#load-barcode").fill(uniqueBarcode("loser"))
  await page.locator("#load-product").fill("Race loser")
  await page.locator("#load-quantity").fill("4")
  await page.getByRole("button", { name: "Load pallet" }).click()

  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()
  // The API field error and the summary banner both explain the conflict.
  await expect(dialog.getByRole("alert").first()).toContainText("already occupied")

  const cell = (await mapCells(token)).find((item) => item.code === "E2")
  expect(cell?.pallet?.pallet_number).toBe(first)
})

test("unloading a pallet frees the cell", async ({ page }) => {
  const pallet = uniquePallet("unload")
  expect(
    await loadPallet(token, {
      pallet,
      barcode: uniqueBarcode("unload"),
      product: "Unload widget",
      quantity: 5,
      location: "E3",
    }),
  ).toBe(201)

  await page.goto("/")
  await page.getByRole("button", { name: `E3, occupied, pallet ${pallet}` }).click()
  await page.getByRole("button", { name: "Unload", exact: true }).click()
  await expect(page.getByRole("dialog")).toContainText(pallet)
  await page.getByRole("button", { name: "Unload pallet" }).click()

  await expect(
    page
      .getByRole("status")
      .filter({ hasText: `${pallet} was unloaded from E3; the cell is free.` }),
  ).toBeVisible()
  await expect(page.getByRole("button", { name: "E3, free" })).toBeVisible()
})

test("a map cell can be selected from the keyboard", async ({ page }) => {
  await page.goto("/")

  const transfer = page.getByRole("button", { name: "A1, transfer point", exact: true })
  await expect(transfer).toBeVisible()
  await transfer.focus()
  await expect(transfer).toBeFocused()

  await page.keyboard.press("Enter")
  await expect(transfer).toHaveAttribute("aria-pressed", "true")
})

test("a second browser context sees a change within five seconds", async ({ browser }) => {
  const pallet = uniquePallet("sync")
  const state = storageStateFor("technician")

  const first = await browser.newContext({ storageState: state })
  const second = await browser.newContext({ storageState: state })
  const watcher = await first.newPage()
  const actor = await second.newPage()

  try {
    await watcher.goto("/")
    await actor.goto("/")

    await openCell(actor, "E4", "free")
    await actor.getByRole("button", { name: "Load here" }).click()
    await actor.locator("#load-pallet").fill(pallet)
    await actor.locator("#load-barcode").fill(uniqueBarcode("sync"))
    await actor.locator("#load-product").fill("Sync widget")
    await actor.locator("#load-quantity").fill("2")
    await actor.getByRole("button", { name: "Load pallet" }).click()
    await expect(
      actor.getByRole("status").filter({ hasText: "was loaded into E4." }),
    ).toBeVisible()

    // The watcher only polls; it never acts.
    await expect(
      watcher.getByRole("button", { name: `E4, occupied, pallet ${pallet}` }),
    ).toBeVisible({ timeout: 5000 })
  } finally {
    await first.close()
    await second.close()
  }
})
