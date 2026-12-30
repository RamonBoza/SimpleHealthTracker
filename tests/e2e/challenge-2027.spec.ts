import { test, expect } from "@playwright/test";
import { emptyDay } from "../../lib/model";

test("reto: objetivos privados, Diario conectado, vista móvil y resumen PNG", async ({
  page,
  browser,
}) => {
  await page.clock.setFixedTime(new Date("2027-01-06T12:00:00Z"));
  const headers = { Origin: "http://127.0.0.1:3100" };
  const suffix = Date.now();
  const register = await page.request.post("/api/register", {
    headers,
    data: {
      username: `Reto${suffix}`,
      email: `reto${suffix}@example.com`,
      password: "ClaveReto2027Pruebas!",
      consent: true,
    },
  });
  expect(register.ok()).toBeTruthy();
  expect(
    (
      await page.request.put("/api/days/2027-01-04", {
        headers,
        data: {
          ...emptyDay(),
          steps: 6000,
          sleep: 7,
          activities: ["Natación", "Calistenia"],
          activityDetails: {
            Natación: { distanceMeters: 1000, durationSeconds: 1800 },
          },
          meals: [
            {
              id: crypto.randomUUID(),
              type: "Desayuno",
              text: "Café",
              color: "green",
            },
          ],
        },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await page.request.put("/api/days/2027-01-05", {
        headers,
        data: { ...emptyDay(), steps: 5000, sleep: 8, strength: "Calistenia" },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await page.request.put("/api/days/2027-01-07", {
        headers,
        data: { ...emptyDay(), steps: 100000 },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/");
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  const form = page.getByRole("form", { name: "Configurar Reto 2027" });
  await expect(form).toBeVisible();
  await form
    .getByRole("group", { name: "Objetivo 1", exact: true })
    .getByLabel("Metros por semana")
    .fill("1000");
  await form
    .getByRole("group", { name: "Objetivo 2", exact: true })
    .getByLabel("Días por semana")
    .fill("2");
  await form
    .getByRole("group", { name: "Objetivo 3", exact: true })
    .getByLabel("Pasos por semana")
    .fill("10000");
  await form
    .getByRole("group", { name: "Objetivo 4", exact: true })
    .getByLabel("Días por semana")
    .fill("2");
  await form.getByRole("button", { name: "Guardar objetivos" }).click();
  await expect(form).toHaveCount(0);
  const swim = page.getByRole("article", {
    name: "Natación semanal",
    exact: true,
  });
  const steps = page.getByRole("article", {
    name: "Pasos semanales",
    exact: true,
  });
  await expect(swim).toContainText("1000 m / 1000 m");
  await expect(swim).toContainText("Alcanzado");
  await expect(steps).toContainText("11.000 pasos / 10.000 pasos");
  await expect(steps).toContainText("110%");
  const stepsYear = page.getByRole("figure", {
    name: "Evolución anual de Pasos semanales",
    exact: true,
  });
  await expect(
    page.getByRole("figure", { name: /^Evolución anual de / }),
  ).toHaveCount(5);
  await expect(stepsYear.locator("[data-date]")).toHaveCount(365);
  await expect(stepsYear.locator('[data-date="2027-01-07"]')).toHaveClass(
    /future/,
  );
  await expect(stepsYear.locator('[data-date="2027-01-05"]')).toHaveAttribute(
    "title",
    /5000 pasos/,
  );
  await expect(
    page
      .getByRole("figure", { name: "Evolución anual de Seguir mi dieta" })
      .locator('[data-date="2027-01-04"]'),
  ).toHaveClass(/diet-green/);
  await expect(
    page.getByRole("article", { name: "Calistenia matutina" }),
  ).toContainText("2 días / 2 días");
  await expect(
    page.getByRole("article", { name: "Horas de sueño" }),
  ).toContainText("7 h 30 min / 7 h 30 min");
  await page.reload();
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  await expect(steps).toContainText("110%");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "test-results/challenge-2027-mobile.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Compartir resumen", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Compartir resumen del reto",
  });
  await expect(dialog.getByRole("img")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await dialog.getByRole("link", { name: "Descargar imagen" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^reto-2027-.*\.png$/);
  await download.saveAs("test-results/challenge-2027-summary.png");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(
    (
      await page.request.put("/api/days/2027-01-05", {
        headers,
        data: { ...emptyDay(), steps: 6000, sleep: 8, strength: "Calistenia" },
      })
    ).ok(),
  ).toBeTruthy();
  await page.reload();
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  await expect(steps).toContainText("120%");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: "test-results/challenge-2027-desktop.png",
    fullPage: true,
  });
  await page.getByLabel("Semana del reto").fill("2027-01-01");
  await expect(
    page.getByText(
      "Semana parcial del reto: se mantiene la meta semanal completa.",
    ),
  ).toBeVisible();
  await expect(swim).toContainText("Sin datos");
  await expect(stepsYear.locator('[data-date="2027-01-04"]')).toHaveAttribute(
    "title",
    /6000 pasos/,
  );
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    const first = await stepsYear
      .locator('[data-date="2027-01-01"]')
      .boundingBox();
    const last = await stepsYear
      .locator('[data-date="2027-12-31"]')
      .boundingBox();
    expect(first).toBeTruthy();
    expect(last!.x + last!.width).toBeLessThanOrEqual(width);
    expect(last!.x).toBeGreaterThan(first!.x);
    expect(Math.abs(first!.width - first!.height)).toBeLessThan(1);
  }
  await stepsYear.screenshot({
    path: "test-results/challenge-year-mobile.png",
  });
  const separate = await browser.newContext();
  const result = await separate.request.post(
    "http://127.0.0.1:3100/api/register",
    {
      headers,
      data: {
        username: `Otro${suffix}`,
        email: `otro${suffix}@example.com`,
        password: "ClaveReto2027Pruebas!",
        consent: true,
      },
    },
  );
  expect(result.ok()).toBeTruthy();
  const me = await (
    await separate.request.get("http://127.0.0.1:3100/api/me")
  ).json();
  expect(me.settings.challenge2027.enabled).toBe(false);
  await separate.close();
});
