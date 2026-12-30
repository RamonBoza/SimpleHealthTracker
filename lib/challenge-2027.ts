import { dailyColor, type Day } from "./model";
import { activityKind, activityPeriod } from "./activity-metrics";
import type { ChallengeGoal } from "./challenge-config";

export const challengeStart = "2027-01-01";
export const challengeEnd = "2027-12-31";
const DAY = 86400000;
const timestamp = (date: string) => Date.parse(date + "T12:00:00Z");
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
export const challengeAnchor = (date: string) =>
  date < challengeStart
    ? challengeStart
    : date > challengeEnd
      ? challengeEnd
      : date;
export function challengeWeek(date: string) {
  const full = activityPeriod(challengeAnchor(date), "week");
  const start = full.start < challengeStart ? challengeStart : full.start;
  const end = full.end > challengeEnd ? challengeEnd : full.end;
  const dates = Array.from(
    { length: Math.round((timestamp(end) - timestamp(start)) / DAY) + 1 },
    (_, i) => new Date(timestamp(start) + i * DAY).toISOString().slice(0, 10),
  );
  return {
    start,
    end,
    dates,
    fullStart: full.start,
    partial: start !== full.start || end !== full.end,
  };
}
export function challengeYearProgress(today: string) {
  const total = 365;
  const elapsed = Math.max(
    0,
    Math.min(
      total,
      Math.floor((timestamp(today) - timestamp(challengeStart)) / DAY) + 1,
    ),
  );
  return {
    elapsed,
    total,
    remaining: total - elapsed,
    percent: Math.round((elapsed / total) * 100),
    before: today < challengeStart,
    finished: today > challengeEnd,
  };
}
export function challengeGoalProgress(
  goal: ChallengeGoal,
  days: Record<string, Day>,
  anchor: string,
  today: string,
) {
  const week = challengeWeek(anchor);
  let value = 0,
    knownDays = 0;
  const daily: { date: string; state: boolean | null }[] = [];
  for (const date of week.dates) {
    const day = days[date];
    let known = false,
      amount = 0,
      state: boolean | null = null;
    if (day && date <= today) {
      switch (goal.source) {
        case "steps":
          known = day.steps !== null;
          amount = day.steps ?? 0;
          break;
        case "sleepAverage":
          known = day.sleep !== null;
          amount = (day.sleep ?? 0) * 60;
          break;
        case "dietDays":
          known = day.meals.length > 0;
          amount = dailyColor(day) === "green" ? 1 : 0;
          state = known ? amount === 1 : null;
          break;
        case "activityDays": {
          const names = [day.strength, ...day.activities].filter(Boolean);
          known = names.length > 0;
          amount = names.some(
            (name) => normalize(name) === normalize(goal.activityName),
          )
            ? 1
            : 0;
          state = known ? amount === 1 : null;
          break;
        }
        case "swimDistance":
        case "walkDistance": {
          const kind = goal.source === "swimDistance" ? "swimming" : "walking";
          for (const name of day.activities) {
            const distance = day.activityDetails?.[name]?.distanceMeters;
            if (activityKind(name) === kind && distance != null) {
              known = true;
              amount += distance;
            }
          }
          break;
        }
      }
    }
    if (known) {
      knownDays++;
      value += amount;
    }
    daily.push({ date, state });
  }
  const actual = knownDays
    ? goal.source === "sleepAverage"
      ? value / knownDays
      : value
    : null;
  return {
    week,
    daily,
    value: actual,
    knownDays,
    percent: actual === null ? null : Math.round((actual / goal.target) * 100),
    achieved: actual !== null && actual >= goal.target,
  };
}
export function formatChallengeValue(
  goal: ChallengeGoal,
  value: number | null,
) {
  if (value === null) return "Sin datos";
  if (goal.source === "sleepAverage") {
    const minutes = Math.round(value);
    return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  }
  return `${value.toLocaleString("es-ES", { maximumFractionDigits: 1 })} ${goal.source === "steps" ? "pasos" : goal.source === "dietDays" || goal.source === "activityDays" ? (value === 1 ? "día" : "días") : "m"}`;
}
