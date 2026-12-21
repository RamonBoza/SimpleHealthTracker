import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  dailyColor,
  emptyDay,
  daySchema,
  dateSchema,
  defaultSettings,
  settingsSchema,
  officeCount,
  stepsGoalColor,
} from "../lib/model";
test("semáforo diario: vacío, una verde, varias amarillas y una roja", () => {
  const day = emptyDay();
  assert.equal(dailyColor(day), null);
  day.meals.push({
    id: randomUUID(),
    type: "Desayuno",
    text: "Café",
    color: "green",
  });
  assert.equal(dailyColor(day), "green");
  day.meals.push({
    id: randomUUID(),
    type: "Cena",
    text: "Cena",
    color: "yellow",
  });
  assert.equal(dailyColor(day), "yellow");
  day.meals.push({
    id: randomUUID(),
    type: "Otra",
    text: "Otra",
    color: "yellow",
  });
  assert.equal(dailyColor(day), "yellow");
  day.meals[0].color = "red";
  assert.equal(dailyColor(day), "red");
});
test("objetivo de pasos: ausencia, cero, igualdad y superación", () => {
  assert.equal(stepsGoalColor(null, 8000), null);
  assert.equal(stepsGoalColor(9000, null), null);
  assert.equal(stepsGoalColor(0, 8000), "yellow");
  assert.equal(stepsGoalColor(8000, 8000), "yellow");
  assert.equal(stepsGoalColor(8001, 8000), "green");
  const { stepsGoal, ...old } = defaultSettings();
  assert.equal(settingsSchema.parse(old).stepsGoal, null);
  assert.equal(
    settingsSchema.safeParse({ ...old, stepsGoal: -1 }).success,
    false,
  );
  assert.equal(
    settingsSchema.safeParse({ ...old, stepsGoal: 8000.5 }).success,
    false,
  );
});
test("valores opcionales, límites y fechas reales", () => {
  assert.ok(daySchema.safeParse(emptyDay()).success);
  for (const patch of [
    { quality: 101 },
    { quality: 50.5 },
    { sleep: 25 },
    { steps: -1 },
    { fat: 101 },
    { weight: Infinity },
    { activities: [""] },
    { strength: "a".repeat(101) },
  ])
    assert.equal(
      daySchema.safeParse({ ...emptyDay(), ...patch }).success,
      false,
    );
  assert.ok(dateSchema.safeParse("2024-02-29").success);
  assert.equal(dateSchema.safeParse("2026-02-29").success, false);
  assert.equal(dateSchema.safeParse("2026-13-01").success, false);
});
test("peso de nutricionista opcional y compatible con el histórico", () => {
  const { nutritionistWeight, ...legacy } = emptyDay();
  assert.equal(
    daySchema.parse({ ...legacy, weight: 100 }).nutritionistWeight,
    false,
  );
  assert.equal(
    daySchema.parse({ ...emptyDay(), weight: 100, nutritionistWeight: true })
      .nutritionistWeight,
    true,
  );
  assert.equal(
    daySchema.safeParse({ ...emptyDay(), nutritionistWeight: true }).success,
    false,
  );
  assert.equal(
    daySchema.safeParse({
      ...emptyDay(),
      weight: 100,
      nutritionistWeight: "true",
    }).success,
    false,
  );
});
test("rangos propios editables y conteo mensual de oficina", () => {
  const settings = defaultSettings(true);
  assert.equal(settings.officeGoal, 8);
  assert.equal(defaultSettings().officeGoal, 0);
  settings.ranges.fat.min = 30;
  assert.equal(settingsSchema.safeParse(settings).success, false);
  const days = {
    "2026-10-01": { ...emptyDay(), office: "yes" as const },
    "2026-10-02": { ...emptyDay(), office: "no" as const },
    "2026-09-01": { ...emptyDay(), office: "yes" as const },
  };
  assert.equal(officeCount(days, "2026-10"), 1);
});
test("cuentas existentes reciben gráficas nuevas sin perder preferencias", () => {
  const previous = defaultSettings(true);
  previous.ranges.weight.visible = false;
  const { chartVisibility, ...legacy } = previous;
  const loaded = settingsSchema.parse(legacy);
  assert.deepEqual(loaded.chartVisibility, {
    steps: true,
    sleep: true,
    quality: true,
  });
  assert.equal(loaded.officeGoal, 8);
  assert.equal(loaded.ranges.weight.visible, false);
  loaded.chartVisibility.sleep = false;
  assert.equal(settingsSchema.parse(loaded).chartVisibility.sleep, false);
});
