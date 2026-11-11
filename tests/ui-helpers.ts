import { expect, type Page } from "@playwright/test";
export async function selectCustom(page: Page, label: string, value: string) {
  const trigger = page.getByRole("combobox", { name: label, exact: true });
  await trigger.click();
  const list = page.getByRole("listbox", { name: label, exact: true });
  await expect(list).toBeVisible();
  await list.locator(`[role="option"][data-value="${value}"]`).click();
  await expect(trigger).toHaveAttribute("data-value", value);
}
export async function pickDate(
  page: Page,
  label: string,
  value: string,
  monthOnly = false,
) {
  await page.getByRole("button", { name: label, exact: true }).click();
  const dialog = page.getByRole("dialog", {
    name: monthOnly ? "Pilih bulan" : "Pilih tanggal",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await selectCustom(page, "Tahun kalender", value.slice(0, 4));
  if (monthOnly) {
    const names = [
      "Januari",
      "Februari",
      "Maret",
      "April",
      "Mei",
      "Juni",
      "Juli",
      "Agustus",
      "September",
      "Oktober",
      "November",
      "Desember",
    ];
    await dialog
      .getByRole("button", {
        name: `${names[Number(value.slice(5, 7)) - 1]} ${value.slice(0, 4)}`,
        exact: true,
      })
      .click();
  } else {
    await selectCustom(
      page,
      "Bulan kalender",
      String(Number(value.slice(5, 7))),
    );
    await dialog.locator(`[data-date="${value}"]`).click();
  }
  await expect(
    page.getByRole("button", { name: label, exact: true }),
  ).toHaveAttribute("data-value", value);
}
