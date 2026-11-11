import { selectCustom, pickDate } from "./ui-helpers";
import { test, expect } from "@playwright/test";
import { result } from "./history-fixture";
test("history loads one range, displays large periods and drills to minute analysis", async ({
  page,
}, info) => {
  const requests: URL[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/kos/disaggregation?**", async (route) => {
    const u = new URL(route.request().url());
    requests.push(u);
    await route.fulfill({
      json: result(
        u.searchParams.get("granularity")!,
        u.searchParams.get("date") ?? undefined,
        u.searchParams.get("year") ?? undefined,
        u.searchParams.get("month") ?? undefined,
        u.searchParams.get("hour") ?? undefined,
      ),
    });
  });
  await page.goto("/riwayat");
  await expect(page.getByTestId("history-total")).toContainText("1,008");
  expect(requests).toHaveLength(1);
  expect(requests[0].searchParams.get("granularity")).toBe("minutely");
  expect(requests[0].searchParams.has("hour")).toBe(false);
  await expect(page.getByLabel("Jam riwayat", { exact: true })).toHaveAttribute(
    "data-value",
    "all",
  );
  await expect(page.locator(".history-chart-resolution")).toContainText(
    "1.440",
  );
  const tabs = page.getByRole("group", { name: "Resolusi waktu" });
  await tabs.getByRole("button", { name: "Hari", exact: true }).click();
  await expect(page.getByLabel("Bulan riwayat", { exact: true })).toBeVisible();
  await pickDate(page, "Bulan riwayat", "2026-10", true);
  await expect
    .poll(() => requests.at(-1)?.searchParams.get("month"))
    .toBe("10");
  await expect(page.getByTestId("history-total")).toContainText("2,112");
  await tabs.getByRole("button", { name: "Bulan", exact: true }).click();
  await expect(page.getByTestId("history-total")).toContainText("11,877");
  await selectCustom(page, "Tahun riwayat", "2025");
  await expect(
    page.getByRole("heading", { level: 2, name: "Tahun 2025", exact: true }),
  ).toBeVisible();
  expect(requests.at(-1)?.searchParams.get("year")).toBe("2025");
  await tabs.getByRole("button", { name: "Tahun", exact: true }).click();
  await expect(page.getByTestId("history-total")).toContainText("63,668");
  await selectCustom(page, "Tema tampilan", "light");
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: `test-results/history-year-${info.project.name}.png`,
    fullPage: true,
    animations: "disabled",
  });
  await page
    .getByRole("button", { name: "Buka rincian 2026", exact: true })
    .click();
  await expect(page.getByTestId("history-total")).toContainText("11,877");
  await page
    .getByRole("button", { name: "Buka rincian Nov", exact: true })
    .click();
  await expect(page.getByTestId("history-total")).toContainText("2,112");
  await page
    .getByRole("button", { name: "Buka rincian 08 Nov", exact: true })
    .click();
  await expect(page.getByTestId("history-total")).toContainText("1,008");
  await expect(
    page.getByLabel("Tanggal riwayat", { exact: true }),
  ).toHaveAttribute("data-value", "2026-11-08");
  await page
    .getByRole("button", { name: "Buka rincian 00:00", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Estimasi kontribusi perangkat",
      exact: true,
    }),
  ).toBeVisible();
  expect(requests.at(-1)?.searchParams.get("hour")).toBe("0");
  await expect(page.locator(".history-device-card")).toHaveCount(5);
  await expect(page.locator(".history-donut-canvas canvas")).toHaveCount(1);
  const requestCount = requests.length;
  await page.locator(".history-energy-panel").scrollIntoViewIfNeeded();
  await expect(page.locator(".history-energy-canvas canvas")).toHaveCount(1);
  expect(requests).toHaveLength(requestCount);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: `test-results/history-restored-minute-${info.project.name}.png`,
    fullPage: true,
    animations: "disabled",
  });

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
test("returning to a range uses cache, refresh refetches, failed range never shows old results", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route("**/api/kos/disaggregation?**", async (route) => {
    const u = new URL(route.request().url());
    const g = u.searchParams.get("granularity")!;
    requests.push(g);
    if (g === "yearly")
      return route.fulfill({
        status: 504,
        json: { error: "Server sensor belum selesai menghitung rentang ini." },
      });
    await route.fulfill({ json: result(g) });
  });
  await page.goto("/riwayat");
  await expect(page.getByTestId("history-total")).toBeVisible();
  const tabs = page.getByRole("group", { name: "Resolusi waktu" });
  await tabs.getByRole("button", { name: "Hari", exact: true }).click();
  await expect(page.getByTestId("history-total")).toContainText("2,112");
  await tabs.getByRole("button", { name: "Menit", exact: true }).click();
  await expect(
    page.getByText("Dari cache sementara", { exact: false }),
  ).toBeVisible();
  expect(requests.filter((g) => g === "minutely")).toHaveLength(1);
  await page.getByRole("button", { name: "Segarkan", exact: true }).click();
  await expect
    .poll(() => requests.filter((g) => g === "minutely").length)
    .toBe(2);
  await tabs.getByRole("button", { name: "Tahun", exact: true }).click();
  await expect(page.locator(".sensor-alert")).toContainText("belum selesai");
  await expect(page.getByTestId("history-total")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Coba lagi" })).toBeVisible();
});
