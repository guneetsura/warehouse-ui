import { expect, test } from "@playwright/test"

import { mapCells, tokenFromState } from "./api"
import { storageStateFor } from "./global-setup"

test.use({ storageState: storageStateFor("auditor") })

test("auditor has no load or unload controls and the API refuses the action", async ({
  page,
  request,
}) => {
  const token = tokenFromState("auditor")
  const cells = await mapCells(token)
  const occupied = cells.find((cell) => cell.state === "OCCUPIED")
  const free = cells.find((cell) => cell.state === "FREE")
  expect(occupied, "seed data should contain an occupied cell").toBeTruthy()
  expect(free, "seed data should contain a free cell").toBeTruthy()

  await page.goto("/")

  await page.getByRole("button", { name: `${occupied!.code}, occupied`, exact: false }).click()
  await expect(page.getByText("Auditors can inspect")).toBeVisible()
  await expect(page.getByRole("button", { name: "Unload", exact: true })).toHaveCount(0)

  await page.getByRole("button", { name: `${free!.code}, free`, exact: false }).click()
  await expect(page.getByRole("button", { name: "Load here" })).toHaveCount(0)

  // Navigation is a convenience only; this is the real gate.
  const response = await request.post(
    `${process.env.API_BASE_URL ?? "http://127.0.0.1:8000"}/api/v1/operations/load/`,
    {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        pallet_number: "PLT-AUDITOR-DENIED",
        barcode: "BC-AUDITOR-DENIED",
        product_name: "Denied",
        quantity: 1,
        location: free!.code,
      },
    },
  )
  expect(response.status()).toBe(403)
  expect((await response.json()).code).toBe("ACTION_NOT_ALLOWED")
})
