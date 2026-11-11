import { test, expect } from "@playwright/test";
import { result } from "./history-fixture";
import { selectCustom } from "./ui-helpers";
test("real-data playback supports steps, play, seek, correct totals and summary mode", async ({
  page,
}, info) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/kos/disaggregation?**", (route) => {
    const u = new URL(route.request().url());
    requests.push(u.href);
    return route.fulfill({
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
  await expect(page.getByTestId("history-total")).toBeVisible();
  const before = requests.length;
  await page
    .getByRole("button", { name: "Animasi perhitungan", exact: true })
    .click();
  const player = page.getByRole("region", {
    name: "Animasi perhitungan data riwayat",
  });
  await expect(player).toBeVisible();
  await expect(player.locator(".playback-live-values")).toContainText("42");
  for (let i = 0; i < 5; i++)
    await player
      .getByRole("button", { name: "Langkah animasi berikutnya", exact: true })
      .click();
  await expect(player.locator(".playback-code li.is-active")).toContainText(
    "45 sapuan",
  );
  await expect(player.locator(".katex-error")).toHaveCount(0);
  await player
    .getByRole("button", { name: "Putar animasi", exact: true })
    .click();
  await expect(
    player.getByRole("button", { name: "Jeda animasi", exact: true }),
  ).toBeVisible();
  await player
    .getByRole("button", { name: "Jeda animasi", exact: true })
    .click();
  const slider = player.getByRole("slider", {
    name: "Posisi langkah animasi",
    exact: true,
  });
  await slider.focus();
  await slider.press("End");
  await expect(player.getByTestId("playback-total")).toContainText("1,008");
  expect(requests).toHaveLength(before);
  await player.locator(".playback-header").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: `test-results/playback-${info.project.name}.png`,
    fullPage: true,
    animations: "disabled",
  });
  await player
    .getByRole("button", { name: "Ulangi animasi", exact: true })
    .click();
  await expect(slider).toHaveValue("0");
  await page
    .getByRole("group", { name: "Resolusi waktu" })
    .getByRole("button", { name: "Bulan", exact: true })
    .click();
  await expect(page.getByTestId("history-total")).toContainText("11,877");
  await expect(
    page
      .getByRole("region", { name: "Animasi perhitungan data riwayat" })
      .locator(".playback-code"),
  ).toContainText("total = total + energi_interval");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("full range playback mode animates all points, supports seek, tempo and step inspection", async ({
  page,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/kos/disaggregation?**", (route) => {
    const u = new URL(route.request().url());
    requests.push(u.href);
    return route.fulfill({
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
  await expect(page.getByTestId("history-total")).toBeVisible();
  const beforeRequests = requests.length;

  await page
    .getByRole("button", { name: "Animasi perhitungan", exact: true })
    .click();
  const player = page.getByRole("region", {
    name: "Animasi perhitungan data riwayat",
  });
  await expect(player).toBeVisible();

  // Mode tab buttons
  const singleTab = player.getByRole("tab", { name: "Satu data" });
  const rangeTab = player.getByRole("tab", { name: "Seluruh rentang" });
  await expect(singleTab).toHaveAttribute("aria-selected", "true");
  await expect(rangeTab).toHaveAttribute("aria-selected", "false");

  // Switch to range mode
  await rangeTab.click();
  await expect(rangeTab).toHaveAttribute("aria-selected", "true");
  await expect(singleTab).toHaveAttribute("aria-selected", "false");
  await expect(player.locator(".playback-header h2")).toContainText(
    "Pemutaran kronologis seluruh rentang",
  );
  await expect(player.locator(".playback-tempo-hint")).toContainText("ms/titik");

  // Verify active timestamp and sequence
  await expect(player.locator(".playback-source strong")).toContainText("1/1440");
  await expect(player.locator(".playback-overview-container")).toBeVisible();

  // Range timeline slider
  const rangeSlider = player.getByRole("slider", {
    name: "Posisi titik seluruh rentang",
    exact: true,
  });
  await expect(rangeSlider).toBeVisible();

  // Play and Pause in range mode
  const playButton = player.getByRole("button", { name: "Putar seluruh rentang" });
  await playButton.click();
  const pauseButton = player.getByRole("button", { name: "Jeda pemutaran rentang" });
  await expect(pauseButton).toBeVisible();
  await pauseButton.click();
  await expect(player.getByRole("button", { name: "Putar seluruh rentang" })).toBeVisible();

  // Seek to middle (point 720)
  await rangeSlider.fill("720");
  await expect(player.locator(".playback-source strong")).toContainText("721/1440");
  const midTotal = await player.getByTestId("playback-total").textContent();
  expect(midTotal).toBeTruthy();

  // Seek to end (point 1439)
  await rangeSlider.fill("1439");
  await expect(player.locator(".playback-source strong")).toContainText("1440/1440");
  await expect(player.getByTestId("playback-total")).toContainText("1,008");

  // Test "Lihat langkah data ini" action
  const inspectButton = player.getByRole("button", {
    name: "Lihat langkah data ini",
    exact: true,
  });
  await expect(inspectButton).toBeVisible();
  await inspectButton.click();

  // Should have switched to single data mode and paused
  await expect(singleTab).toHaveAttribute("aria-selected", "true");
  await expect(rangeTab).toHaveAttribute("aria-selected", "false");
  const stepSlider = player.getByRole("slider", {
    name: "Posisi langkah animasi",
    exact: true,
  });
  await expect(stepSlider).toBeVisible();
  await expect(player.locator(".playback-code li.is-active")).toBeVisible();

  // Switch back to range mode
  await rangeTab.click();
  await expect(rangeTab).toHaveAttribute("aria-selected", "true");

  // No new API calls were dispatched during seek/play/mode switches
  expect(requests).toHaveLength(beforeRequests);

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);

  expect(errors).toEqual([]);
});
test("raw colors, safe JSON tokens and full export remain available on mobile", async ({
  page,
}, info) => {
  const data = {
    metadata: {
      granularity: "hourly",
      note: "<img src=x onerror=alert(1)>",
      flag: true,
      nil: null,
    },
    points: Array.from({ length: 24 }, (_, i) => ({
      label: `${String(i).padStart(2, "0")}:00`,
      actualPower: i === 7 ? 350 : 42,
      actualVoltage: 220,
      actualCurrent: 0.2,
      usageKwh: 0.042,
    })),
  };
  await page.route("**/api/kos/disaggregation?**", (route) =>
    route.fulfill({ json: data }),
  );
  await page.goto("/raw-data");
  await expect(page.locator(".raw-color-table tbody tr")).toHaveCount(24);
  await expect(page.locator(".raw-power-value").first()).toBeVisible();
  await selectCustom(page, "Tampilan data", "json");
  await expect(page.locator(".json-key").first()).toBeVisible();
  await expect(page.locator(".json-number").first()).toBeVisible();
  await expect(page.locator(".json-boolean").first()).toBeVisible();
  await expect(page.locator(".json-null").first()).toBeVisible();
  await expect(page.locator(".raw-json img")).toHaveCount(0);
  await expect(page.locator(".raw-json")).toContainText(
    "<img src=x onerror=alert(1)>",
  );
  const start = await page
    .locator(".json-line")
    .first()
    .getAttribute("data-line");
  expect(start).toBe("1");
  await page
    .getByRole("button", { name: "Halaman JSON berikutnya", exact: true })
    .click();
  await expect(page.locator(".json-line").first()).toHaveAttribute(
    "data-line",
    "161",
  );
  await page
    .getByRole("button", { name: "Bungkus baris", exact: true })
    .click();
  await expect(page.locator(".raw-json")).toHaveClass(/wrap-lines/);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh", exact: true }).click();
  const file = await download;
  const stream = await file.createReadStream();
  let text = "";
  for await (const chunk of stream!) text += chunk.toString();
  expect(JSON.parse(text)).toEqual(data);
  await page.locator(".json-editor").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: `test-results/json-colored-${info.project.name}.png`,
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
