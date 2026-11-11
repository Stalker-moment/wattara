import { selectCustom } from "./ui-helpers";
import { test, expect } from "@playwright/test";
let sequence = 0;
function reading(timestamp: string) {
  return {
    timestamp,
    telemetry: {
      powerWatt: 350,
      voltageVolt: 220,
      currentAmpere: 350 / 220,
      powerFactor: 1,
      frequencyHz: 50,
      apparentPowerVA: 350,
      reactivePowerVAR: 0,
    },
  };
}
test("15 unique readings create a persistent calibration profile", async ({
  page,
}) => {
  await page.route("**/api/kos/realtime", (route) =>
    route.fulfill({
      json: reading(new Date(Date.now() + (sequence++ % 1000)).toISOString()),
    }),
  );
  await page.goto("/realtime");
  await expect(
    page.getByText("Sensor terhubung", { exact: true }),
  ).toBeVisible();
  await selectCustom(page, "Perangkat", "setrika");
  await page.getByLabel("Mode operasi").fill("Setrika panas");
  await page.getByRole("button", { name: "Rekam perangkat ini" }).click();
  for (let i = 1; i <= 15; i++) {
    const refresh = page.getByRole("button", { name: "Segarkan", exact: true });
    await expect(refresh).toBeEnabled();
    await refresh.click();
    // Automatic polling may add a sample between manual refreshes.
    await expect
      .poll(async () => {
        const text = await page.locator(".calibration-buttons").textContent();
        return text?.includes("Simpan profil")
          ? 15
          : Number(text?.match(/Merekam (\d+)\/15/)?.[1] ?? 0);
      })
      .toBeGreaterThanOrEqual(i);
  }
  await page
    .getByRole("button", { name: "Simpan profil", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Profil Setrika panas tersimpan",
  );
  await page.reload();
  await expect(page.locator(".profile-note")).toContainText(
    "1 profil kalibrasi",
  );
  await expect(
    page.locator(".appliance-row").filter({ hasText: "Setrika Listrik" }),
  ).toContainText("Setrika panas");
});
test("repeated API timestamp does not count as new calibration samples", async ({
  page,
}) => {
  const timestamp = new Date().toISOString();
  await page.route("**/api/kos/realtime", (route) =>
    route.fulfill({ json: reading(timestamp) }),
  );
  await page.goto("/realtime");
  await expect(
    page.getByText("Sensor terhubung", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Rekam perangkat ini" }).click();
  for (let i = 0; i < 3; i++) {
    const refresh = page.getByRole("button", { name: "Segarkan", exact: true });
    await expect(refresh).toBeEnabled();
    await refresh.click();
    await expect(refresh).toBeEnabled();
  }
  await expect(
    page.getByRole("button", { name: "Merekam 0/15", exact: true }),
  ).toBeVisible();
});

// Keep initial history deterministic and independent of the upstream sensor.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/kos/recent", route => route.fulfill({ json: { points: [] } }));
});
