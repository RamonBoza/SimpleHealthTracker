import { test, expect } from "@playwright/test";

test("navegación de días visible al rellenar pasos sin volver arriba", async ({
  page,
}) => {
  const suffix = Date.now();
  const registered = await page.request.post("/api/register", {
    headers: { Origin: "http://127.0.0.1:3100" },
    data: {
      username: `Sticky${suffix}`,
      email: `sticky${suffix}@example.com`,
      password: "ClaveNavegacion2026!",
      consent: true,
    },
  });
  expect(registered.ok()).toBeTruthy();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Fecha del diario").fill("2026-12-01");
  await page.getByLabel("Pasos", { exact: true }).scrollIntoViewIfNeeded();
  await page.getByLabel("Pasos", { exact: true }).fill("8001");
  await expect(
    page.getByRole("status", { name: "Estado de guardado" }),
  ).toHaveText("Guardado");
  const toolbar = page.locator(".diary-toolbar");
  await expect
    .poll(async () => (await toolbar.boundingBox())!.y)
    .toBeGreaterThanOrEqual(65);
  expect((await toolbar.boundingBox())!.y).toBeLessThan(75);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(200);
  await page
    .getByRole("button", { name: "Día siguiente", exact: true })
    .click();
  await expect(page.getByLabel("Fecha del diario")).toHaveValue("2026-12-02");
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(
    100,
  );
  await page.getByLabel("Pasos", { exact: true }).fill("8002");
  await expect(
    page.getByRole("status", { name: "Estado de guardado" }),
  ).toHaveText("Guardado");
  await page.getByRole("button", { name: "Día anterior", exact: true }).click();
  await expect(page.getByLabel("Pasos", { exact: true })).toHaveValue("8001");
  await page.screenshot({ path: "test-results/sticky-diary-mobile.png" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByLabel("Notas del día").scrollIntoViewIfNeeded();
  const desktop = await toolbar.boundingBox();
  expect(desktop!.y).toBeGreaterThanOrEqual(-1);
  expect(desktop!.y).toBeLessThan(10);
});
