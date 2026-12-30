import { test, expect } from "@playwright/test";
import { emptyDay } from "../../lib/model";

test("reto sustituye Tu año y permite metas de peso y calidad con último registro", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2027-02-20T12:00:00Z"));
  const headers = { Origin: "http://127.0.0.1:3100" };
  const suffix = Date.now();
  expect(
    (
      await page.request.post("/api/register", {
        headers,
        data: {
          username: `Meta${suffix}`,
          email: `meta${suffix}@example.com`,
          password: "ClaveMetas2027Pruebas!",
          consent: true,
        },
      })
    ).ok(),
  ).toBeTruthy();
  for (const [date, weight, quality] of [
    ["2027-01-04", 110, 60],
    ["2027-01-18", 100, 90],
    ["2027-02-15", 89.8, null],
    ["2027-05-01", 80, 100],
  ] as const) {
    expect(
      (
        await page.request.put(`/api/days/${date}`, {
          headers,
          data: { ...emptyDay(), weight, quality },
        })
      ).ok(),
    ).toBeTruthy();
  }
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Tu año", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  const form = page.getByRole("form", { name: "Configurar Reto 2027" });
  await form.getByRole("button", { name: "Añadir objetivo" }).click();
  const weightGoal = form.getByRole("group", {
    name: "Objetivo 6",
    exact: true,
  });
  await weightGoal.getByLabel("Dato del Diario").selectOption("weight");
  await weightGoal.getByLabel("Objetivo (kg)", { exact: true }).fill("90");
  await expect(weightGoal.getByLabel("Condición de la meta")).toHaveValue(
    "atMost",
  );
  await form.getByRole("button", { name: "Añadir objetivo" }).click();
  const qualityGoal = form.getByRole("group", {
    name: "Objetivo 7",
    exact: true,
  });
  await qualityGoal.getByLabel("Dato del Diario").selectOption("quality");
  await qualityGoal.getByLabel("Objetivo (puntos)", { exact: true }).fill("80");
  await form.getByRole("button", { name: "Guardar objetivos" }).click();
  await expect(form).toHaveCount(0);
  const weight = page.getByRole("article", {
    name: "Peso objetivo",
    exact: true,
  });
  await expect(weight).toContainText("89,8 kg / 90 kg o menos");
  await expect(weight).toContainText("Alcanzado");
  await expect(weight).toContainText("Último registro: 15 feb 2027");
  await expect(
    page.getByRole("article", { name: "Calidad del sueño", exact: true }),
  ).toContainText("90 puntos / 80 puntos o más");
  const year = weight.getByRole("figure");
  await expect(year.locator('[data-date="2027-01-04"]')).toHaveClass(/level-1/);
  await expect(year.locator('[data-date="2027-02-15"]')).toHaveClass(/level-4/);
  await expect(year.locator('[data-date="2027-02-16"]')).toHaveClass(/level-0/);
  await expect(year.locator('[data-date="2027-05-01"]')).toHaveClass(/future/);
  await page.getByLabel("Semana del reto").fill("2027-02-01");
  await expect(weight).toContainText("100 kg / 90 kg o menos");
  await expect(weight).toContainText("50%");
  await expect(weight).toContainText("Último registro: 18 ene 2027");
  await expect(weight).not.toContainText("Alcanzado");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await weight.screenshot({ path: "test-results/challenge-weight-mobile.png" });
  await page.reload();
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  await expect(weight).toContainText("89,8 kg / 90 kg o menos");
  await page
    .getByRole("button", { name: "Configurar objetivos", exact: true })
    .click();
  const savedWeightGoal = form.getByRole("group", {
    name: "Objetivo 6",
    exact: true,
  });
  await savedWeightGoal
    .getByLabel("Condición de la meta")
    .selectOption("atLeast");
  await savedWeightGoal
    .getByLabel("Objetivo (kg)", { exact: true })
    .fill("100");
  await form.getByRole("button", { name: "Guardar objetivos" }).click();
  await expect(weight).toContainText("89,8 kg / 100 kg o más");
  await expect(weight).not.toContainText("Alcanzado");
  const me = await (await page.request.get("/api/me")).json();
  expect(
    me.settings.challenge2027.goals.find(
      (goal: { source: string }) => goal.source === "weight",
    ).comparison,
  ).toBe("atLeast");
  const storedDays = await (await page.request.get("/api/days")).json();
  expect(storedDays["2027-02-15"].weight).toBe(89.8);
  expect(storedDays["2027-02-15"].nutritionistWeight).toBe(false);
});
