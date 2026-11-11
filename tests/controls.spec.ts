import { test, expect, type Page } from "@playwright/test";
import { selectCustom, pickDate } from "./ui-helpers";
import { result } from "./history-fixture";
async function mockHistory(page: Page) {
  await page.route("**/api/kos/disaggregation?**", async (route) => {
    const u = new URL(route.request().url());
    await new Promise((resolve) => setTimeout(resolve, 160));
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
}
async function assertBounds(page: Page) {
  const boxes = await page
    .locator("[data-ui-popover]")
    .evaluateAll((elements) =>
      elements.map((e) => {
        const r = e.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }),
    );
  for (const box of boxes) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
  }
}
test("hour navigation stays near chart, crosses midnight, and returns to full day", async ({
  page,
}, info) => {
  await mockHistory(page);
  await page.goto("/riwayat");
  await expect(page.getByTestId("history-total")).toBeVisible();
  await pickDate(page, "Tanggal riwayat", "2026-11-09");
  await selectCustom(page, "Jam riwayat", "7");
  const nav = page.getByRole("navigation", { name: "Navigasi rentang grafik" });
  await expect(nav).toContainText("07:00–07:59");
  await nav.scrollIntoViewIfNeeded();
  await nav
    .getByRole("button", { name: "Jam sebelumnya", exact: true })
    .click();
  await expect(nav).toContainText("06:00–06:59");
  await expect(page.locator(".history-result-heading h2")).toContainText(
    "2026-11-09",
  );
  await nav
    .getByRole("button", { name: "Jam berikutnya", exact: true })
    .click();
  await expect(nav).toContainText("07:00–07:59");
  await selectCustom(page, "Jam riwayat", "0");
  await expect(nav).toContainText("00:00–00:59");
  await nav.scrollIntoViewIfNeeded();
  await nav
    .getByRole("button", { name: "Jam sebelumnya", exact: true })
    .click();
  await expect(nav).toContainText("23:00–23:59");
  await expect(
    page.getByLabel("Tanggal riwayat", { exact: true }),
  ).toHaveAttribute("data-value", "2026-11-08");
  await nav
    .getByRole("button", { name: "Jam berikutnya", exact: true })
    .click();
  await expect(nav).toContainText("00:00–00:59");
  await expect(
    page.getByLabel("Tanggal riwayat", { exact: true }),
  ).toHaveAttribute("data-value", "2026-11-09");
  await expect(page.locator(".history-range-updating")).toHaveCount(0);
  await nav.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: `test-results/range-navigation-${info.project.name}.png`,
    animations: "disabled",
  });
  await nav.getByRole("button", { name: "Sehari penuh", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Jam riwayat", exact: true }),
  ).toHaveAttribute("data-value", "all");
  await expect(page.locator(".history-chart-resolution")).toContainText(
    "1.440",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("calendar handles leap day, nested selectors, keyboard and outside dismissal", async ({
  page,
}, info) => {
  await mockHistory(page);
  await page.goto("/riwayat");
  await expect(page.getByTestId("history-total")).toBeVisible();
  await page
    .getByRole("button", { name: "Tanggal riwayat", exact: true })
    .click();
  const calendar = page.getByRole("dialog", {
    name: "Pilih tanggal",
    exact: true,
  });
  await expect(calendar).toBeVisible();
  await selectCustom(page, "Tahun kalender", "2024");
  await selectCustom(page, "Bulan kalender", "2");
  await assertBounds(page);
  const leap = calendar.getByRole("button", {
    name: "29 Februari 2024",
    exact: true,
  });
  await leap.focus();
  await leap.press("ArrowRight");
  await expect(
    calendar.getByRole("button", { name: "1 Maret 2024", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Tanggal riwayat", exact: true }),
  ).toHaveAttribute("data-value", "2024-03-01");
  await page
    .getByRole("button", { name: "Tanggal riwayat", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Tahun kalender", exact: true })
    .click();
  await assertBounds(page);
  await page.keyboard.press("Escape");
  await expect(calendar).toBeVisible();
  await expect(
    page.getByRole("listbox", { name: "Tahun kalender", exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(calendar).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Tanggal riwayat", exact: true }),
  ).toBeFocused();
  await selectCustom(page, "Tema tampilan", "light");
  await page
    .getByRole("button", { name: "Tanggal riwayat", exact: true })
    .click();
  await assertBounds(page);
  await page.screenshot({
    path: `test-results/date-picker-${info.project.name}.png`,
    animations: "disabled",
  });
  await page.mouse.click(4, page.viewportSize()!.height - 4);
  await expect(calendar).toHaveCount(0);
  expect(
    await page.locator('select,input[type="date"],input[type="month"]').count(),
  ).toBe(0);
});
test("custom dropdown supports keyboard, touch targets and all page layouts", async ({
  page,
}, info) => {
  await mockHistory(page);
  await page.goto("/riwayat");
  await expect(page.getByTestId("history-total")).toBeVisible();
  const range = page.getByRole("combobox", {
    name: "Jam riwayat",
    exact: true,
  });
  await range.focus();
  await range.press("ArrowDown");
  await assertBounds(page);
  const list = page.getByRole("listbox", { name: "Jam riwayat", exact: true });
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(range).toHaveAttribute("data-value", "23");
  await expect(list).toHaveCount(0);
  await range.click();
  await expect(
    page.getByRole("option", { name: "23:00–23:59", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(range).toHaveAttribute("data-value", "all");
  await range.click();
  await assertBounds(page);
  const option = page.getByRole("option", { name: "07:00–07:59", exact: true });
  expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({
    path: `test-results/dropdown-${info.project.name}.png`,
    animations: "disabled",
  });
  await page.keyboard.press("Escape");
  for (const route of ["/", "/realtime", "/teori", "/raw-data"]) {
    await page.route("**/api/kos/realtime", (r) =>
      r.fulfill({
        json: {
          timestamp: new Date().toISOString(),
          telemetry: {
            powerWatt: 350,
            voltageVolt: 220,
            currentAmpere: 350 / 220,
            powerFactor: 1,
            frequencyHz: 50,
          },
        },
      }),
    );
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      await page
        .locator('select,input[type="date"],input[type="month"]')
        .count(),
    ).toBe(0);
  }
});
