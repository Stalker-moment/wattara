import { selectCustom } from "./ui-helpers";
import { test, expect } from "@playwright/test";
test("raw data starts from the API and supports filtering and JSON", async ({
  page,
}) => {
  await page.route("**/api/kos/disaggregation?**", (route) =>
    route.fulfill({
      json: {
        metadata: { granularity: "hourly" },
        points: [
          {
            label: "08:00",
            actualPower: 42,
            actualVoltage: 220,
            actualCurrent: 0.2,
            usageKwh: 0.042,
          },
          {
            label: "09:00",
            actualPower: 350,
            actualVoltage: 220,
            actualCurrent: 1.59,
            usageKwh: 0.35,
          },
        ],
      },
    }),
  );
  await page.goto("/raw-data");
  await expect(page.locator(".raw-table tbody tr")).toHaveCount(2);
  await page
    .getByRole("button", { name: "Rentang waktu", exact: true })
    .click();
  await selectCustom(page, "Jam mulai", "8");
  await selectCustom(page, "Jam akhir", "8");
  await page.getByRole("button", { name: "Terapkan rentang" }).click();
  await expect(page.locator(".raw-table tbody tr")).toHaveCount(1);
  await selectCustom(page, "Tampilan data", "json");
  await expect(page.locator(".raw-json")).toContainText("actualPower");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("detailed log view supports minute samples inspection, full hour logs, and KPI metrics", async ({
  page,
}) => {
  await page.route("**/api/kos/disaggregation?*granularity=hourly*", (route) =>
    route.fulfill({
      json: {
        metadata: { granularity: "hourly" },
        points: [
          {
            label: "00:00",
            actualPower: 56.6,
            actualVoltage: 219.3,
            actualCurrent: 0.29,
            usageKwh: 0.056,
          },
        ],
      },
    }),
  );

  await page.route("**/api/kos/disaggregation?*granularity=minutely*", (route) =>
    route.fulfill({
      json: {
        metadata: { granularity: "minutely" },
        points: Array.from({ length: 60 }, (_, i) => ({
          label: `00:${String(i).padStart(2, "0")}`,
          actualPower: 56.6,
          actualVoltage: 219.3,
          actualCurrent: 0.29,
          usageKwh: 0.00094,
          sampleCount: 16,
        })),
      },
    }),
  );

  await page.route("**/api/kos/raw-logs*", (route) => {
    const u = new URL(route.request().url());
    const date =
      u.searchParams.get("date") ||
      route.request().headers()["x-kos-date"] ||
      "2026-11-09";
    const hour =
      u.searchParams.get("hour") ||
      route.request().headers()["x-kos-hour"] ||
      "0";
    const minute =
      u.searchParams.get("minute") ||
      route.request().headers()["x-kos-minute"] ||
      "0";
    const isHourScope =
      u.searchParams.get("limit") === "5000" ||
      route.request().headers()["x-kos-limit"] === "5000";

    const count = isHourScope ? 60 : 16;
    const points = Array.from({ length: count }, (_, i) => {
      const sec = String(Math.floor((i * 60) / count)).padStart(2, "0");
      const m = isHourScope ? String(i).padStart(2, "0") : minute.padStart(2, "0");
      const h = hour.padStart(2, "0");
      return {
        id: `log-${i}`,
        deviceId: "test-device",
        createdAt: `${date}T${h}:${m}:${sec}.000+07:00`,
        power: 56.4 + (i % 3) * 0.2,
        voltage: 219.2 + (i % 2) * 0.2,
        current: 0.285 + (i % 4) * 0.005,
        energy: 72.32 + i * 0.0001,
        frequency: 49.9,
        pf: 0.89,
      };
    });

    return route.fulfill({
      json: {
        points,
        count: points.length,
        coverage: {
          limit: isHourScope ? 5000 : 1000,
          oldest: points[0].createdAt,
          newest: points.at(-1)?.createdAt,
        },
        matchesWindow: true,
        historicalQuerySupported: true,
      },
    });
  });

  await page.goto("/raw-data");
  await selectCustom(page, "Tampilan data", "detailed");

  // Verify detailed minute table is shown
  await expect(page.locator(".raw-detailed h3")).toContainText("Menit dan sampel asli");
  const firstSampleBtn = page.getByRole("button", { name: "Lihat sampel 00:00" });
  await expect(firstSampleBtn).toBeVisible();

  // Click "Lihat sampel" on minute 00:00
  await firstSampleBtn.click();

  // Verify detailed raw samples section is displayed
  const inspector = page.getByRole("region", { name: "Sampel mentah per menit" });
  await expect(inspector).toBeVisible();
  await expect(inspector.locator("h3")).toContainText("Sampel Log 2026-11-09 · 00:00 WIB");

  // Verify KPI metrics cards
  await expect(inspector.locator(".raw-kpi-card strong").first()).toContainText("16");
  await expect(inspector.locator(".raw-kpi-card")).toHaveCount(6);

  // Verify columns of detailed logs table
  const table = inspector.locator("table");
  await expect(table).toBeVisible();
  await expect(table.locator("thead th")).toContainText([
    "#",
    "Timestamp WIB",
    "Daya (W)",
    "Tegangan (V)",
    "Arus (A)",
    "PF",
    "Frekuensi (Hz)",
    "Daya Semu (VA)",
    "Meter Kumulatif (kWh)",
  ]);
  await expect(table.locator("tbody tr")).toHaveCount(16);

  // Switch scope to "Seluruh jam"
  const fullHourBtn = inspector.getByRole("button", { name: /Seluruh jam/ });
  await fullHourBtn.click();
  await expect(inspector.locator(".raw-kpi-card strong").first()).toContainText("60");

  // Toggle JSON view
  const jsonBtn = inspector.getByRole("button", { name: "JSON sampel" });
  await jsonBtn.click();
  await expect(inspector.locator(".raw-json")).toBeVisible();
  await inspector.getByRole("button", { name: "Tabel sampel" }).click();
  await expect(table).toBeVisible();

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
