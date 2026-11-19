import type { Day } from "./model";
export type ActivityKind = "walking" | "swimming";
export type ActivityMeasurement = {
  distanceMeters: number | null;
  durationSeconds: number | null;
};
export function activityKind(name: string): ActivityKind | null {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (/\b(natacion|nadar|swim|swimming)\b/.test(normalized)) return "swimming";
  if (/\b(caminar|andar|caminata|walking|walk|paseo)\b/.test(normalized))
    return "walking";
  return null;
}
export function paceSeconds(
  distance: number | null,
  duration: number | null,
  kind: ActivityKind,
) {
  if (distance == null || duration == null || distance <= 0 || duration <= 0)
    return null;
  return (duration / distance) * (kind === "walking" ? 1000 : 100);
}
export function formatPace(value: number | null, kind: ActivityKind) {
  if (value === null) return "Sin ritmo";
  const seconds = Math.round(value);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} min/${kind === "walking" ? "km" : "100 m"}`;
}
export function formatDuration(value: number | null) {
  if (value === null) return "Sin duración";
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const seconds = value % 60;
  return `${hours ? `${hours} h ` : ""}${minutes} min${seconds ? ` ${seconds} s` : ""}`;
}
export function activityPeriod(date: string, period: "week" | "month") {
  const d = new Date(date + "T12:00:00Z");
  const start = new Date(d);
  const end = new Date(d);
  if (period === "week") {
    start.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    // Start can be in the previous month; derive end from its full date.
    end.setTime(start.getTime() + 6 * 86400000);
  } else {
    start.setUTCDate(1);
    end.setUTCMonth(d.getUTCMonth() + 1, 0);
  }
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}
export function activityTotals(
  days: Record<string, Day>,
  kind: ActivityKind,
  start: string,
  end: string,
) {
  let sessions = 0,
    distances = 0,
    durations = 0,
    pairedSessions = 0;
  let distanceMeters = 0,
    durationSeconds = 0,
    pairedDistance = 0,
    pairedDuration = 0;
  for (const [date, day] of Object.entries(days)) {
    if (date < start || date > end) continue;
    for (const name of day.activities) {
      if (activityKind(name) !== kind) continue;
      sessions++;
      const detail = day.activityDetails?.[name];
      if (!detail) continue;
      if (detail.distanceMeters !== null) {
        distanceMeters += detail.distanceMeters;
        distances++;
      }
      if (detail.durationSeconds !== null) {
        durationSeconds += detail.durationSeconds;
        durations++;
      }
      if (
        (detail.distanceMeters ?? 0) > 0 &&
        (detail.durationSeconds ?? 0) > 0
      ) {
        pairedDistance += detail.distanceMeters!;
        pairedDuration += detail.durationSeconds!;
        pairedSessions++;
      }
    }
  }
  return {
    sessions,
    distances,
    durations,
    pairedSessions,
    distanceMeters: distances ? distanceMeters : null,
    durationSeconds: durations ? durationSeconds : null,
    pace: paceSeconds(pairedDistance, pairedDuration, kind),
  };
}
