import { dailyColor, type Day } from "./model";
import { activityKind, activityPeriod } from "./activity-metrics";
import {
  isPointSource,
  pointMetrics,
  type ChallengeGoal,
} from "./challenge-config";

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
  if (isPointSource(goal.source)) {
    const cutoff = week.end < today ? week.end : today;
    const samples = Object.entries(days)
      .filter(
        ([date, day]) =>
          date >= challengeStart &&
          date <= cutoff &&
          challengeDayValue(goal, day) !== null,
      )
      .sort(([a], [b]) => a.localeCompare(b));
    const last = samples.at(-1);
    const value = last ? challengeDayValue(goal, last[1]) : null;
    const first = samples[0] ? challengeDayValue(goal, samples[0][1]) : null;
    return {
      week,
      daily: week.dates.map((date) => ({
        date,
        state: null as boolean | null,
      })),
      value,
      knownDays: samples.filter(([date]) => date >= week.start).length,
      valueDate: last?.[0] ?? null,
      baseline: meaningfulBaseline(goal, first) ? first : null,
      percent: value === null ? null : pointProgress(goal, value, first),
      achieved: value !== null && pointAchieved(goal, value),
    };
  }
  let value = 0,
    knownDays = 0;
  const daily: { date: string; state: boolean | null }[] = [];
  for (const date of week.dates) {
    const amount = date <= today ? challengeDayValue(goal, days[date]) : null;
    if (amount !== null) {
      knownDays++;
      value += amount;
    }
    daily.push({
      date,
      state:
        amount === null ||
        (goal.source !== "dietDays" && goal.source !== "activityDays")
          ? null
          : amount > 0,
    });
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
    valueDate: null,
    baseline: null,
  };
}

export const pointAchieved = (goal: ChallengeGoal, value: number) =>
  goal.comparison === "atMost" ? value <= goal.target : value >= goal.target;
function meaningfulBaseline(goal: ChallengeGoal, first: number | null) {
  return first !== null && !pointAchieved(goal, first);
}
function pointProgress(
  goal: ChallengeGoal,
  value: number,
  first: number | null,
) {
  if (!meaningfulBaseline(goal, first))
    return pointAchieved(goal, value) ? 100 : 0;
  const distance = goal.target - first!;
  return Math.max(0, Math.round(((value - first!) / distance) * 100));
}

/** A recorded zero differs from no measurement. Sleep is expressed in minutes. */
export function challengeDayValue(
  goal: ChallengeGoal,
  day?: Day,
): number | null {
  if (!day) return null;
  if (isPointSource(goal.source)) return day[goal.source];
  switch (goal.source) {
    case "steps":
      return day.steps;
    case "sleepAverage":
      return day.sleep === null ? null : day.sleep * 60;
    case "dietDays":
      return day.meals.length ? (dailyColor(day) === "green" ? 1 : 0) : null;
    case "activityDays": {
      const names = [day.strength, ...day.activities].filter(Boolean);
      return names.length
        ? Number(
            names.some(
              (name) => normalize(name) === normalize(goal.activityName),
            ),
          )
        : null;
    }
    case "swimDistance":
    case "walkDistance": {
      const kind = goal.source === "swimDistance" ? "swimming" : "walking";
      const distances = day.activities
        .filter((name) => activityKind(name) === kind)
        .map((name) => day.activityDetails?.[name]?.distanceMeters)
        .filter((value): value is number => value != null);
      return distances.length
        ? distances.reduce((sum, value) => sum + value, 0)
        : null;
    }
  }
}

export function challengeYearMap(
  goal: ChallengeGoal,
  days: Record<string, Day>,
  today: string,
) {
  const offset = (new Date(timestamp(challengeStart)).getUTCDay() + 6) % 7;
  const firstDate = isPointSource(goal.source)
    ? Object.keys(days)
        .filter(
          (date) =>
            date >= challengeStart &&
            date <= challengeEnd &&
            date <= today &&
            challengeDayValue(goal, days[date]) !== null,
        )
        .sort()[0]
    : undefined;
  const baseline = firstDate ? challengeDayValue(goal, days[firstDate]) : null;
  const cells = Array.from(
    { length: Math.ceil((offset + 365) / 7) * 7 },
    (_, index) => {
      const date = new Date(timestamp(challengeStart) + (index - offset) * DAY)
        .toISOString()
        .slice(0, 10);
      const outside = date < challengeStart || date > challengeEnd;
      const future = !outside && date > today;
      const value =
        outside || future ? null : challengeDayValue(goal, days[date]);
      const reference =
        goal.source === "steps" ||
        goal.source === "swimDistance" ||
        goal.source === "walkDistance"
          ? goal.target / 7
          : goal.target;
      const ratio =
        value === null
          ? 0
          : isPointSource(goal.source)
            ? pointProgress(goal, value, baseline) / 100
            : value / reference;
      const level =
        value === null
          ? 0
          : goal.source === "activityDays"
            ? value > 0
              ? 4
              : 1
            : ratio >= 1
              ? 4
              : ratio >= 0.5
                ? 3
                : ratio > 0
                  ? 2
                  : 1;
      const diet =
        goal.source === "dietDays" && value !== null
          ? dailyColor(days[date])
          : null;
      return { date, outside, future, value, level, diet };
    },
  );
  const months = Array.from({ length: 12 }, (_, month) => {
    const date = new Date(Date.UTC(2027, month, 1, 12));
    return {
      label: date.toLocaleDateString("es-ES", {
        month: "short",
        timeZone: "UTC",
      }),
      column:
        Math.floor(
          (offset +
            Math.round((date.getTime() - timestamp(challengeStart)) / DAY)) /
            7,
        ) + 1,
    };
  });
  return {
    cells,
    months,
    recordedDays: cells.filter((cell) => cell.value !== null).length,
  };
}
export function formatChallengeValue(
  goal: ChallengeGoal,
  value: number | null,
) {
  if (value === null) return "Sin datos";
  if (isPointSource(goal.source))
    return `${value.toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${pointMetrics[goal.source].unit}`;
  if (goal.source === "sleepAverage") {
    const minutes = Math.round(value);
    return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  }
  return `${value.toLocaleString("es-ES", { maximumFractionDigits: 1 })} ${goal.source === "steps" ? "pasos" : goal.source === "dietDays" || goal.source === "activityDays" ? (value === 1 ? "día" : "días") : "m"}`;
}

export function formatChallengeTarget(goal: ChallengeGoal) {
  return `${formatChallengeValue(goal, goal.target)}${isPointSource(goal.source) ? (goal.comparison === "atMost" ? " o menos" : " o más") : ""}`;
}
