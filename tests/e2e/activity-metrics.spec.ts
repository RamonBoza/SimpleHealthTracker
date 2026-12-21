import { test, expect } from "@playwright/test";
import { emptyDay } from "../../lib/model";

test("caminar y natación: registro, persistencia, ritmo y totales semanales/mensuales", async ({
  page,
}) => {
  const headers = { Origin: "http://127.0.0.1:3100" };
  const suffix = Date.now();
  expect(
    (
      await page.request.post("/api/register", {
        headers,
        data: {
          username: `Activity${suffix}`,
          email: `activity${suffix}@example.com`,
          password: "ClaveActividades2026!",
          consent: true,
        },
      })
    ).ok(),
  ).toBeTruthy();
  const { activityDetails, ...legacy } = emptyDay();
  expect(
    (
      await page.request.put("/api/days/2026-11-16", {
        headers,
        data: { ...legacy, activities: ["Andar"] },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await page.request.put("/api/days/2026-11-02", {
        headers,
        data: {
          ...emptyDay(),
          activities: ["Caminar"],
          activityDetails: {
            Caminar: { distanceMeters: 2000, durationSeconds: 1200 },
          },
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/");
  await page.getByLabel("Fecha del diario").fill("2026-11-19");
  const presets = page.getByRole("group", {
    name: "Sugerencias de actividades físicas",
  });
  await presets.getByRole("button", { name: "Caminar", exact: true }).click();
  await presets.getByRole("button", { name: "Natación", exact: true }).click();
  await page.getByLabel("Metros · Caminar", { exact: true }).fill("5000");
  await page.getByLabel("Minutos · Caminar", { exact: true }).fill("45");
  await page.getByLabel("Metros · Natación", { exact: true }).fill("1000");
  await page.getByLabel("Minutos · Natación", { exact: true }).fill("25");
  await expect(
    page.getByRole("group", { name: "Caminar", exact: true }),
  ).toContainText("9:00 min/km");
  await expect(
    page.getByRole("group", { name: "Natación", exact: true }),
  ).toContainText("2:30 min/100 m");
  await expect(
    page.getByRole("status", { name: "Estado de guardado" }),
  ).toHaveText("Guardado");
  await page.reload();
  await page.getByLabel("Fecha del diario").fill("2026-11-19");
  await expect(
    page.getByLabel("Metros · Caminar", { exact: true }),
  ).toHaveValue("5000");
  await expect(
    page.getByLabel("Minutos · Natación", { exact: true }),
  ).toHaveValue("25");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page
    .getByRole("group", { name: "Natación", exact: true })
    .screenshot({ path: "test-results/swimming-measurements.png" });
  await page.getByRole("button", { name: "Evolución", exact: true }).click();
  await page
    .getByRole("group", { name: "Vista de evolución" })
    .getByRole("button", { name: "Registro diario", exact: true })
    .click();
  await page.getByLabel("Fecha de referencia de actividad").fill("2026-11-19");
  const walking = page.getByRole("region", {
    name: "Resumen de Caminar",
    exact: true,
  });
  const swimming = page.getByRole("region", {
    name: "Resumen de Natación",
    exact: true,
  });
  await expect(walking).toContainText("5 km");
  await expect(walking).toContainText("45 min");
  await expect(swimming).toContainText("1000 m");
  await expect(swimming).toContainText("2:30 min/100 m");
  await page
    .getByRole("group", { name: "Periodo de actividad" })
    .getByRole("button", { name: "Mes", exact: true })
    .click();
  await expect(walking).toContainText("7 km");
  await expect(walking).toContainText("1 h 5 min");
  await expect(walking).toContainText("9:17 min/km");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page
    .getByRole("region", { name: "Distancias y tiempos de actividad" })
    .screenshot({ path: "test-results/activity-progress.png" });
});
