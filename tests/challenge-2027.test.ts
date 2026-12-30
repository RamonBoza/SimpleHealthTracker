import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  emptyDay,
  defaultSettings,
  settingsSchema,
  type Day,
} from "../lib/model";
import {
  challengeSchema,
  newGoalDefaults,
  type ChallengeSource,
} from "../lib/challenge-config";
import {
  challengeGoalProgress,
  challengeWeek,
  challengeYearProgress,
  challengeYearMap,
  formatChallengeTarget,
} from "../lib/challenge-2027";
import { challengeShareText } from "../lib/challenge-share";

const goal = (source: ChallengeSource, target = 7) => ({
  ...newGoalDefaults(source),
  id: randomUUID(),
  target,
});
const days: Record<string, Day> = {
  "2027-01-04": {
    ...emptyDay(),
    steps: 6000,
    sleep: 7,
    strength: "Calistenia",
    activities: ["Calistenia", "Natación"],
    activityDetails: {
      Natación: { distanceMeters: 1000, durationSeconds: null },
    },
    meals: [
      { id: randomUUID(), type: "Desayuno", text: "Café", color: "green" },
    ],
  },
  "2027-01-05": {
    ...emptyDay(),
    steps: 0,
    sleep: 8,
    activities: [" calisténia ", "Natación"],
    meals: [{ id: randomUUID(), type: "Cena", text: "Cena", color: "yellow" }],
  },
  "2027-01-06": { ...emptyDay() },
  "2027-01-07": { ...emptyDay(), steps: 100000, sleep: 20 },
  "2026-12-31": { ...emptyDay(), steps: 100000 },
};
const progress = (source: ChallengeSource, target = 7) =>
  challengeGoalProgress(goal(source, target), days, "2027-01-06", "2027-01-06");

test("reto: cuentas anteriores reciben propuestas desactivadas y configuración validada", () => {
  const { challenge2027, ...legacy } = defaultSettings();
  assert.deepEqual(settingsSchema.parse(legacy).challenge2027, challenge2027);
  assert.equal(challenge2027.enabled, false);
  assert.equal(challenge2027.goals.length, 5);
  assert.equal(
    challengeSchema.safeParse({ enabled: true, goals: [goal("dietDays", 8)] })
      .success,
    false,
  );
  assert.equal(
    challengeSchema.safeParse({
      enabled: true,
      goals: [{ ...goal("activityDays"), activityName: "" }],
    }).success,
    false,
  );
  assert.equal(
    challengeSchema.safeParse({
      enabled: true,
      goals: [challenge2027.goals[0], challenge2027.goals[0]],
    }).success,
    false,
  );
});
test("reto: semanas naturales recortadas al año, sin prorratear objetivos", () => {
  assert.deepEqual(challengeWeek("2027-01-01").dates, [
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ]);
  assert.equal(challengeWeek("2027-12-31").dates.length, 5);
  assert.equal(challengeWeek("2027-01-06").partial, false);
  assert.equal(challengeYearProgress("2026-12-31").elapsed, 0);
  assert.equal(challengeYearProgress("2028-01-01").elapsed, 365);
});
test("reto: pasos distinguen cero, ausencias y registros futuros; conserva exceso real", () => {
  const result = progress("steps", 5000);
  assert.equal(result.value, 6000);
  assert.equal(result.knownDays, 2);
  assert.equal(result.percent, 120);
  assert.equal(result.achieved, true);
  assert.equal(
    challengeGoalProgress(goal("steps"), {}, "2027-01-06", "2027-01-06").value,
    null,
  );
});
test("reto: natación requiere distancia; sueño promedia solo noches registradas", () => {
  assert.equal(progress("swimDistance", 1000).value, 1000);
  assert.equal(progress("swimDistance").knownDays, 1);
  assert.equal(progress("sleepAverage", 450).value, 450);
  assert.equal(progress("sleepAverage", 450).achieved, true);
});
test("reto: dieta respeta semáforo existente y calistenia sale del Diario una vez por día", () => {
  assert.equal(progress("dietDays").value, 1);
  assert.equal(progress("dietDays").knownDays, 2);
  assert.equal(progress("activityDays").value, 2);
  assert.equal(progress("activityDays").daily[2].state, null);
  const different = {
    ...goal("activityDays"),
    activityName: "Calistenia avanzada",
  };
  assert.equal(
    challengeGoalProgress(different, days, "2027-01-06", "2027-01-06").value,
    0,
  );
});
test("reto: resumen comparte resultados seleccionados, sin identidad ni cifras simuladas", () => {
  const text = challengeShareText({
    start: "4 ene 2027",
    end: "10 ene 2027",
    yearDay: "6 ene 2027",
    rows: [
      {
        title: "Natación",
        actual: "1000 m",
        target: "7000 m",
        percent: 14,
        achieved: false,
        coverage: "1 de 7 días",
      },
    ],
  });
  assert.match(text, /1000 m \/ 7000 m/);
  assert.doesNotMatch(text, /@|racha|78%/);
});

test("reto: mapa anual alinea lunes–domingo y representa exactamente 365 días", () => {
  const map = challengeYearMap(goal("steps", 70000), days, "2027-01-06");
  const dates = map.cells
    .filter((cell) => !cell.outside)
    .map((cell) => cell.date);
  assert.equal(dates.length, 365);
  assert.equal(new Set(dates).size, 365);
  assert.equal(dates[0], "2027-01-01");
  assert.equal(dates.at(-1), "2027-12-31");
  assert.equal(map.cells[4].date, "2027-01-01");
  assert.equal(map.cells[7].date, "2027-01-04");
  assert.equal(map.months.length, 12);
  assert.equal(map.recordedDays, 2);
  assert.equal(map.cells.find((cell) => cell.date === "2027-01-04")?.level, 3);
  assert.equal(map.cells.find((cell) => cell.date === "2027-01-05")?.level, 1);
  assert.equal(
    map.cells.find((cell) => cell.date === "2027-01-06")?.value,
    null,
  );
  const future = map.cells.find((cell) => cell.date === "2027-01-07")!;
  assert.equal(future.future, true);
  assert.equal(future.value, null);
});

test("reto: el mapa conserva los colores de dieta y las fuentes de actividad, sueño y distancia", () => {
  const cell = (source: ChallengeSource, date: string, target: number) =>
    challengeYearMap(goal(source, target), days, "2027-01-06").cells.find(
      (cell) => cell.date === date,
    )!;
  assert.equal(cell("dietDays", "2027-01-04", 6).diet, "green");
  assert.equal(cell("dietDays", "2027-01-05", 6).diet, "yellow");
  assert.equal(cell("activityDays", "2027-01-05", 5).level, 4);
  assert.equal(cell("sleepAverage", "2027-01-05", 450).level, 4);
  assert.equal(cell("sleepAverage", "2027-01-04", 450).value, 420);
  assert.equal(cell("swimDistance", "2027-01-04", 7000).level, 4);
  assert.equal(cell("swimDistance", "2027-01-05", 7000).value, null);
  assert.equal(cell("walkDistance", "2027-01-04", 10000).value, null);
});

const measurements: Record<string, Day> = {
  "2026-12-01": { ...emptyDay(), weight: 150 },
  "2027-01-04": {
    ...emptyDay(),
    weight: 110,
    fat: 30,
    muscle: 30,
    visceral: 12,
    quality: 60,
  },
  "2027-01-18": {
    ...emptyDay(),
    weight: 100,
    fat: 25,
    muscle: 33,
    visceral: 9,
    quality: 90,
  },
  "2027-02-15": { ...emptyDay(), weight: 89.8 },
  "2027-05-01": { ...emptyDay(), weight: 80 },
};
test("reto: peso usa último registro, arrastra medición anterior y excluye futuro", () => {
  const weight = goal("weight", 90);
  const past = challengeGoalProgress(
    weight,
    measurements,
    "2027-02-01",
    "2027-02-20",
  );
  assert.equal(past.value, 100);
  assert.equal(past.valueDate, "2027-01-18");
  assert.equal(past.knownDays, 0);
  assert.equal(past.baseline, 110);
  assert.equal(past.percent, 50);
  assert.equal(past.achieved, false);
  const current = challengeGoalProgress(
    weight,
    measurements,
    "2027-02-20",
    "2027-02-20",
  );
  assert.equal(current.value, 89.8);
  assert.equal(current.achieved, true);
  assert.equal(current.percent, 101);
  assert.equal(formatChallengeTarget(weight), "90 kg o menos");
  assert.equal(
    challengeGoalProgress(weight, measurements, "2027-01-01", "2027-02-20")
      .value,
    null,
  );
  assert.equal(
    challengeGoalProgress(weight, measurements, "2027-02-20", "2026-12-31")
      .value,
    null,
  );
});
test("reto: admite límites superiores/inferiores y decimales dentro de las métricas disponibles", () => {
  assert.equal(
    challengeSchema.safeParse({ enabled: true, goals: [goal("weight", 90.5)] })
      .success,
    true,
  );
  assert.equal(
    challengeSchema.safeParse({ enabled: true, goals: [goal("weight", 501)] })
      .success,
    false,
  );
  assert.equal(
    challengeSchema.safeParse({
      enabled: true,
      goals: [goal("quality", 100.1)],
    }).success,
    false,
  );
  const old = { ...goal("steps", 70000) } as Record<string, unknown>;
  delete old.comparison;
  assert.equal(
    challengeSchema.parse({ enabled: true, goals: [old] }).goals[0].comparison,
    "atLeast",
  );
  const grow = { ...goal("weight", 120), comparison: "atLeast" as const };
  const result = challengeGoalProgress(
    grow,
    measurements,
    "2027-01-04",
    "2027-01-06",
  );
  assert.equal(result.achieved, false);
  assert.equal(result.percent, 0);
  for (const [source, target] of [
    ["fat", 25],
    ["muscle", 33],
    ["visceral", 9],
    ["quality", 80],
  ] as const) {
    const result = challengeGoalProgress(
      goal(source, target),
      measurements,
      "2027-02-01",
      "2027-02-20",
    );
    assert.equal(result.achieved, true, source);
    assert.equal(result.valueDate, "2027-01-18", source);
  }
});
test("reto: mapa de peso muestra acercamiento a la meta, huecos y objetivos ya alcanzados", () => {
  const weight = goal("weight", 90);
  const map = challengeYearMap(weight, measurements, "2027-02-20");
  assert.equal(map.cells.find((cell) => cell.date === "2027-01-04")?.level, 1);
  assert.equal(map.cells.find((cell) => cell.date === "2027-01-18")?.level, 3);
  assert.equal(map.cells.find((cell) => cell.date === "2027-02-15")?.level, 4);
  assert.equal(
    map.cells.find((cell) => cell.date === "2027-02-16")?.value,
    null,
  );
  assert.equal(map.recordedDays, 3);
  const achieved = challengeGoalProgress(
    goal("weight", 110),
    measurements,
    "2027-01-04",
    "2027-01-06",
  );
  assert.equal(achieved.percent, 100);
  assert.equal(achieved.baseline, null);
});
