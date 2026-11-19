import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activityKind,
  paceSeconds,
  formatPace,
  activityPeriod,
  activityTotals,
} from "../lib/activity-metrics";
import { daySchema, emptyDay } from "../lib/model";

test("ritmo por km y por 100 m, sin división por cero", () => {
  assert.equal(activityKind("Andar"), "walking");
  assert.equal(activityKind("Japanese walking"), "walking");
  assert.equal(activityKind("Natación"), "swimming");
  assert.equal(activityKind("Correr"), null);
  assert.equal(
    formatPace(paceSeconds(5000, 2700, "walking"), "walking"),
    "9:00 min/km",
  );
  assert.equal(
    formatPace(paceSeconds(1000, 1500, "swimming"), "swimming"),
    "2:30 min/100 m",
  );
  assert.equal(paceSeconds(0, 1500, "swimming"), null);
  assert.equal(paceSeconds(1000, null, "walking"), null);
  assert.equal(paceSeconds(1000, 0, "walking"), null);
  assert.equal(formatPace(119.9, "swimming"), "2:00 min/100 m");
});
test("periodos naturales: semanas entre meses/años y febrero bisiesto", () => {
  assert.deepEqual(activityPeriod("2027-01-01", "week"), {
    start: "2026-12-28",
    end: "2027-01-03",
  });
  assert.deepEqual(activityPeriod("2024-02-29", "month"), {
    start: "2024-02-01",
    end: "2024-02-29",
  });
  assert.deepEqual(activityPeriod("2026-11-19", "week"), {
    start: "2026-11-16",
    end: "2026-11-22",
  });
});
test("histórico compatible, registros parciales y ritmo ponderado separados por deporte", () => {
  const { activityDetails, ...legacy } = emptyDay();
  assert.deepEqual(
    daySchema.parse({ ...legacy, activities: ["Caminar"] }).activityDetails,
    {},
  );
  const days = {
    "2026-11-16": {
      ...emptyDay(),
      activities: ["Andar", "Natación"],
      activityDetails: {
        Andar: { distanceMeters: 10000, durationSeconds: 3600 },
        Natación: { distanceMeters: 1000, durationSeconds: 1500 },
      },
    },
    "2026-11-17": {
      ...emptyDay(),
      activities: ["Caminar"],
      activityDetails: {
        Caminar: { distanceMeters: 1000, durationSeconds: 600 },
      },
    },
    "2026-11-18": {
      ...emptyDay(),
      activities: ["Caminar"],
      activityDetails: {
        Caminar: { distanceMeters: 2000, durationSeconds: null },
      },
    },
    "2026-11-19": {
      ...emptyDay(),
      activities: ["Caminar"],
      activityDetails: {},
    },
    "2026-12-01": {
      ...emptyDay(),
      activities: ["Caminar"],
      activityDetails: {
        Caminar: { distanceMeters: 99999, durationSeconds: 999 },
      },
    },
  };
  const walking = activityTotals(days, "walking", "2026-11-16", "2026-11-22");
  assert.equal(walking.distanceMeters, 13000);
  assert.equal(walking.durationSeconds, 4200);
  assert.equal(walking.sessions, 4);
  assert.equal(walking.pairedSessions, 2);
  assert.equal(formatPace(walking.pace, "walking"), "6:22 min/km");
  const swimming = activityTotals(days, "swimming", "2026-11-01", "2026-11-30");
  assert.equal(swimming.distanceMeters, 1000);
  assert.equal(formatPace(swimming.pace, "swimming"), "2:30 min/100 m");
  assert.equal(
    activityTotals({}, "walking", "2026-11-01", "2026-11-30").distanceMeters,
    null,
  );
});
test("validación de mediciones: límites y actividad asociada", () => {
  assert.equal(
    daySchema.safeParse({
      ...emptyDay(),
      activityDetails: { Caminar: { distanceMeters: 1, durationSeconds: 60 } },
    }).success,
    false,
  );
  assert.equal(
    daySchema.safeParse({
      ...emptyDay(),
      activities: ["Caminar"],
      activityDetails: { Caminar: { distanceMeters: -1, durationSeconds: 60 } },
    }).success,
    false,
  );
  assert.equal(
    daySchema.safeParse({
      ...emptyDay(),
      activities: ["Caminar"],
      activityDetails: {
        Caminar: { distanceMeters: 1000, durationSeconds: 86401 },
      },
    }).success,
    false,
  );
});
