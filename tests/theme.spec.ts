import { selectCustom } from "./ui-helpers";
import { test, expect } from "@playwright/test";
test("theme, concept illustration and mobile navigation", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const hp = page.getByRole("button", { name: "HP", exact: true });
  await hp.click();
  await expect(hp).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".demo-result strong")).toHaveText("116 W");
  await selectCustom(page, "Tema tampilan", "light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  ).toBe("rgb(250, 250, 250)");
  await page.reload();
  await expect(
    page.getByLabel("Tema tampilan", { exact: true }),
  ).toHaveAttribute("data-value", "light");
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: `test-results/home-light-${info.project.name}.png`,
    fullPage: true,
  });
  if ((page.viewportSize()?.width ?? 1440) <= 800) {
    await page.getByRole("button", { name: "Buka menu", exact: true }).click();
    await expect(
      page.getByRole("navigation", { name: "Navigasi seluler" }),
    ).toBeVisible();
    await page
      .getByRole("navigation", { name: "Navigasi seluler" })
      .getByRole("link", { name: "Metode" })
      .click();
    await expect(
      page.getByRole("navigation", { name: "Navigasi seluler" }),
    ).toHaveCount(0);
  } else
    await page
      .getByRole("navigation", { name: "Navigasi utama" })
      .getByRole("link", { name: "Metode", exact: true })
      .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Aljabar Linier",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: `test-results/method-light-${info.project.name}.png`,
    fullPage: true,
  });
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
          energyKwh: 71,
        },
      },
    }),
  );
  await page.goto("/realtime");
  await expect(page.locator(".device-status.estimated")).toHaveCount(1);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: `test-results/monitor-light-${info.project.name}.png`,
    fullPage: true,
  });
  await selectCustom(page, "Tema tampilan", "system");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(errors).toEqual([]);
});
