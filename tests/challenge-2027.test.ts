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
