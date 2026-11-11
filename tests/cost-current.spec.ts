import { test, expect } from "@playwright/test";
import { result } from "./history-fixture";
import { selectCustom } from "./ui-helpers";
test("contribution toggles percent and costs without fetching new history", async ({
  page,
}, info) => {
  let calls = 0;
  await page.route("**/api/kos/disaggregation?**", (route) => {
    calls++;
    return route.fulfill({ json: result("minutely") });
  });
  await page.goto("/riwayat");
  const cards = page.locator(".history-device-card");
  await expect(cards.first().locator(".history-device-top")).toContainText("%");
  await expect(cards.first()).toContainText("Estimasi biaya");
  const initialCalls = calls;
  await page.getByRole("button", { name: "Biaya (Rp)", exact: true }).click();
  await expect(cards.first().locator(".history-device-top")).toContainText(
    "Rp",
  );
  await expect(page.locator(".history-donut-center")).toContainText("Rp");
  await expect(page.locator(".history-share-legend")).toContainText("Rp");
  await page
    .locator(".history-device-section")
    .screenshot({ path: `test-results/cost-${info.project.name}.png` });
  await page.getByRole("button", { name: "Persentase", exact: true }).click();
  await expect(cards.first().locator(".history-device-top")).toContainText("%");
  expect(calls).toBe(initialCalls);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("raw current supplements missing aggregates and preserves actual zero", async ({
  page,
}) => {
  await page.route("**/api/kos/disaggregation?**", (route) =>
    route.fulfill({
      json: {
        metadata: { granularity: "hourly" },
        points: [
          {
            label: "00:00",
            actualPower: 42,
            actualVoltage: 220,
            actualCurrent: 0,
            actualCurrentAvailable: false,
            usageKwh: 0.042,
          },
          {
            label: "01:00",
            actualPower: 1,
            actualVoltage: 220,
            actualCurrent: 0,
            actualCurrentAvailable: true,
            usageKwh: 0.001,
          },
          {
            label: "02:00",
            actualPower: 42,
            actualVoltage: 220,
            actualCurrent: 0,
            actualCurrentAvailable: false,
            usageKwh: 0.042,
          },
        ],
      },
    }),
  );
  let calls = 0;
  await page.route("**/api/kos/current?**", (route) => {
    calls++;
    return route.fulfill({
      json: {
        points: [
          { hour: 0, current: 0.23456, count: 19, complete: false },
          { hour: 2, current: null, count: 0, complete: false },
        ],
      },
    });
  });
  await page.goto("/raw-data");
  const rows = page.locator(".raw-table tbody tr");
  await expect(rows.nth(0).locator(".raw-current-value")).toHaveText("0.235");
  await expect(rows.nth(0).locator(".raw-current-value")).toHaveAttribute(
    "title",
    /19 sampel arus asli/,
  );
  await expect(rows.nth(1).locator(".raw-current-value")).toHaveText("0.000");
  await expect(rows.nth(2).locator(".raw-current-value")).toHaveText("—");
  await selectCustom(page, "Tampilan data", "json");
  await expect(page.locator(".raw-json")).toContainText("raw-logs");
  await expect(page.locator(".raw-json")).toContainText("0.23456");
  expect(calls).toBe(1);
});

test("missing historical current is reported as unavailable instead of successfully supplemented", async ({
  page,
}) => {
  await page.route("**/api/kos/disaggregation?**", (route) =>
    route.fulfill({
      json: {
        metadata: { granularity: "hourly" },
        points: [
          {
            label: "00:00",
            actualPower: 42,
            actualVoltage: 220,
            actualCurrent: 0,
            actualCurrentAvailable: false,
            usageKwh: 0.042,
          },
        ],
      },
    }),
  );
  await page.route("**/api/kos/current?**", (route) =>
    route.fulfill({
      json: { points: [{ hour: 0, current: null, count: 0, complete: false }] },
    }),
  );
  await page.goto("/raw-data");
  await expect(page.getByRole("status")).toContainText(
    "Pemuatan selesai, tetapi data arus tanggal ini tidak tersedia",
  );
  await expect(page.locator(".raw-current-value")).toHaveText("—");
});
