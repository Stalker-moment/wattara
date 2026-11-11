import { test, expect } from "@playwright/test";
function telemetry(power = 350, stale = false) {
  return {
    timestamp: stale ? "2020-01-01T00:00:00Z" : new Date().toISOString(),
    telemetry: {
      powerWatt: power,
      voltageVolt: 220,
      currentAmpere: power / 220,
      powerFactor: 1,
      frequencyHz: 50,
      apparentPowerVA: power,
      reactivePowerVAR: 0,
      energyKwh: 71.359,
    },
  };
}
test("single iron, pause, calibration and layout", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/kos/realtime", (route) =>
    route.fulfill({ json: telemetry() }),
  );
  await page.goto("/realtime");
  await expect(
    page.getByText("Sensor terhubung", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".device-status.estimated")).toHaveCount(1);
  await expect(
    page
      .locator(".appliance-row")
      .filter({ hasText: "Setrika Listrik" })
      .locator(".device-status"),
  ).toHaveText("Terindikasi");
  await expect(
    page.getByRole("button", { name: "Rekam perangkat ini" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Rekam perangkat ini" }).click();
  await expect(page.getByRole("button", { name: /Merekam/ })).toBeVisible();
  await page.getByRole("button", { name: "Batalkan" }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/monitor-live-${info.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Jeda", exact: true }).click();
  await expect(
    page.getByText("Pemantauan dijeda", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".device-status.estimated")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/monitor-${info.project.name}.png`,
    fullPage: true,
  });
});
test("offline data does not light indicators", async ({ page }) => {
  await page.route("**/api/kos/realtime", (route) =>
    route.fulfill({ json: telemetry(350, true) }),
  );
  await page.goto("/realtime");
  await expect(
    page.getByText("Menunggu data terbaru", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".device-status.estimated")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Rekam perangkat ini" }),
  ).toBeDisabled();
});
test("API error and home navigation", async ({ page }, info) => {
  await page.route("**/api/kos/realtime", (route) =>
    route.fulfill({
      status: 502,
      json: { error: "Sensor tidak dapat dihubungi" },
    }),
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Satu sensor.",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/home-${info.project.name}.png`,
    fullPage: true,
  });
  await page
    .locator(".hero-actions")
    .getByRole("link", { name: "Buka monitor", exact: true })
    .click();
  await expect(page.locator(".sensor-alert")).toContainText(
    "Sensor tidak dapat dihubungi",
  );
  await expect(
    page.getByText("Koneksi terputus", { exact: true }),
  ).toBeVisible();
});

// Keep initial history deterministic and independent of the upstream sensor.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/kos/recent", route => route.fulfill({ json: { points: [] } }));
});
