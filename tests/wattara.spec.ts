import { test, expect } from "@playwright/test";
import { selectCustom } from "./ui-helpers";

test("five real seed readings merge with live data even when logs arrive late", async ({
  page,
}, info) => {
  const now = Date.now();
  const points = Array.from({ length: 5 }, (_, i) => ({
    timestamp: now - (4 - i) * 2000,
    power: [98, 104, 102, 115, 101][i],
  }));
  let count = 0;
  await page.route("**/api/kos/realtime", (route) =>
    route.fulfill({
      json: {
        timestamp: new Date(now).toISOString(),
        telemetry: {
          powerWatt: 101,
          voltageVolt: 220,
          currentAmpere: 0.5,
          powerFactor: 0.91,
          energyKwh: 72,
          frequencyHz: 50,
        },
      },
    }),
  );
  await page.route("**/api/kos/recent", async (route) => {
    count++;
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ json: { points } });
  });
  await page.goto("/realtime");
  await expect(page.locator(".wordmark")).toHaveAccessibleName(
    "Wattara — pengantar",
  );
  await expect(
    page.getByText("5 pembacaan nyata", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".trace-stats")).toContainText("115.0");
  await expect(page.locator(".trace-source")).toContainText(
    "5 log awal dari sensor",
  );
  const initialRequests = count;
  await page.waitForTimeout(2200);
  await expect(
    page.getByText("5 pembacaan nyata", { exact: true }),
  ).toBeVisible();
  expect(count).toBe(initialRequests);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .locator(".trace-panel")
    .screenshot({
      path: `test-results/wattara-chart-${info.project.name}.png`,
    });
});

test("custom time range applies, cancels, resets and stays inside viewport", async ({
  page,
}, info) => {
  await page.route("**/api/kos/disaggregation?**", (route) =>
    route.fulfill({
      json: {
        metadata: {},
        points: Array.from({ length: 24 }, (_, i) => ({
          label: `${String(i).padStart(2, "0")}:00`,
          actualPower: 42 + i,
          actualVoltage: 220,
          actualCurrent: 0.2,
          usageKwh: 0.042,
        })),
      },
    }),
  );
  await page.goto("/raw-data");
  await expect(page.locator(".raw-table tbody tr")).toHaveCount(24);
  const trigger = page.getByRole("button", {
    name: "Rentang waktu",
    exact: true,
  });
  await trigger.click();
  const panel = page.getByRole("dialog", { name: "Pilih rentang waktu" });
  await panel.getByRole("button", { name: "Malam", exact: true }).click();
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(page.locator(".raw-table tbody tr")).toHaveCount(24);
  await trigger.click();
  await panel.getByRole("button", { name: "Pagi", exact: true }).click();
  await selectCustom(page, "Jam mulai", "8");
  await selectCustom(page, "Jam akhir", "9");
  const box = await panel.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({
    path: `test-results/wattara-range-${info.project.name}.png`,
  });
  await panel.getByRole("button", { name: "Terapkan rentang" }).click();
  await expect(trigger).toContainText("08:00 – 09:59");
  await expect(page.locator(".raw-table tbody tr")).toHaveCount(2);
  await trigger.click();
  await selectCustom(page, "Jam mulai", "22");
  await expect(
    page.getByRole("combobox", { name: "Jam akhir", exact: true }),
  ).toHaveAttribute("data-value", "22");
  await page.getByRole("combobox", { name: "Jam akhir", exact: true }).click();
  await expect(
    page.getByRole("option").filter({ hasText: "21:00" }),
  ).toBeDisabled();
  await page.keyboard.press("Escape");
  await panel.getByRole("button", { name: "Sehari", exact: true }).click();
  await panel.getByRole("button", { name: "Terapkan rentang" }).click();
  await expect(page.locator(".raw-table tbody tr")).toHaveCount(24);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
