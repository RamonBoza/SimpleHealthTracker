import { test, expect } from "@playwright/test";
import { emptyDay } from "../../lib/model";

test("peso de consulta: marcar, separar gráficas y conservar pesajes diarios", async ({
  page,
}) => {
  const headers = { Origin: "http://127.0.0.1:3100" };
  const suffix = Date.now();
  expect(
    (
      await page.request.post("/api/register", {
        headers,
        data: {
          username: `Weight${suffix}`,
          email: `weight${suffix}@example.com`,
          password: "ClavePesoConsulta2026!",
          consent: true,
        },
      })
    ).ok(),
  ).toBeTruthy();
  const { nutritionistWeight, ...legacy } = emptyDay();
  expect(
    (
      await page.request.put("/api/days/2026-12-01", {
        headers,
        data: { ...legacy, weight: 100, fat: 25 },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await page.request.put("/api/days/2026-12-21", {
        headers,
        data: { ...emptyDay(), weight: 95 },
      })
    ).ok(),
  ).toBeTruthy();
  await page.goto("/");
  await page.getByLabel("Fecha del diario").fill("2026-12-01");
  const marker = page.getByRole("checkbox", {
    name: "Medición de la nutricionista",
    exact: true,
  });
  await expect(marker).not.toBeChecked();
  await marker.check();
  await expect(
    page.getByRole("status", { name: "Estado de guardado" }),
  ).toHaveText("Guardado");
  await page.reload();
  await page.getByLabel("Fecha del diario").fill("2026-12-01");
  await expect(marker).toBeChecked();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page
    .locator(".measurements")
    .screenshot({ path: "test-results/nutritionist-weight.png" });
  await page.getByRole("button", { name: "Evolución", exact: true }).click();
  const nutrition = page.getByRole("region", {
    name: "Métricas de la nutricionista",
    exact: true,
  });
  const other = page.getByRole("region", {
    name: "Otras métricas",
    exact: true,
  });
  await expect(nutrition).toBeVisible();
  await expect(other).toBeVisible();
  const weight = nutrition.getByRole("region", {
    name: "Evolución de Peso de consulta",
    exact: true,
  });
  await expect(weight.getByRole("heading")).toHaveText("100 kg");
  await expect(
    page.getByRole("region", { name: "Evolución de Masa grasa", exact: true }),
  ).toContainText("25");
  await expect(
    other
      .getByRole("region", { name: "Evolución de Peso diario", exact: true })
      .getByRole("heading"),
  ).toHaveText("95 kg");
  await expect(weight.getByRole("heading")).toHaveText("100 kg");
  await expect(
    page.getByRole("group", { name: "Vista de evolución" }),
  ).toHaveCount(0);
  const data = await (await page.request.get("/api/days")).json();
  expect(data["2026-12-21"].weight).toBe(95);
  expect(data["2026-12-21"].nutritionistWeight).toBe(false);
  expect(data["2026-12-01"].nutritionistWeight).toBe(true);
  expect(
    (
      await page.request.put("/api/days/2026-12-02", {
        headers,
        data: { ...emptyDay(), nutritionistWeight: true },
      })
    ).status(),
  ).toBe(400);
});
