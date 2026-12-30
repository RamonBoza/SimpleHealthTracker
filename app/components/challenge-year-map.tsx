"use client";

import { useMemo } from "react";
import type { Day } from "@/lib/model";
import { isPointSource, type ChallengeGoal } from "@/lib/challenge-config";
import {
  challengeYearMap,
  formatChallengeValue,
  formatChallengeTarget,
} from "@/lib/challenge-2027";

const dietLabels: Record<string, string> = {
  green: "Sigue la dieta",
  yellow: "Parcial",
  red: "Fuera de la dieta",
};
const fullDate = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function ChallengeYearMap({
  goal,
  days,
  today,
}: {
  goal: ChallengeGoal;
  days: Record<string, Day>;
  today: string;
}) {
  const map = useMemo(
    () => challengeYearMap(goal, days, today),
    [goal, days, today],
  );
  const weeklyTotal = ["steps", "swimDistance", "walkDistance"].includes(
    goal.source,
  );
  return (
    <figure
      className="challenge-year-map"
      aria-label={`Evolución anual de ${goal.title}`}
    >
      <figcaption>
        <strong>Tu 2027, día a día</strong>
        <span>{map.recordedDays} días con datos</span>
      </figcaption>
      <div className="challenge-map-months" aria-hidden="true">
        {map.months.map((month) => (
          <span
            key={month.label}
            style={{ gridColumn: `${month.column} / span 3` }}
          >
            {month.label}
          </span>
        ))}
      </div>
      <div
        className="challenge-map-grid"
        role="img"
        aria-label={`Mapa horizontal de 2027 para ${goal.title}. Una casilla por día, de lunes a domingo en cada columna. ${map.recordedDays} días con datos.`}
      >
        {map.cells.map((cell) => {
          const date = fullDate.format(new Date(cell.date + "T12:00:00Z"));
          const label = cell.future
            ? "Día futuro"
            : cell.value === null
              ? "Sin registro"
              : cell.diet
                ? dietLabels[cell.diet]
                : formatChallengeValue(goal, cell.value);
          return (
            <span
              key={cell.date}
              aria-hidden="true"
              data-date={cell.outside ? undefined : cell.date}
              className={`challenge-map-cell level-${cell.level}${cell.outside ? " outside" : cell.future ? " future" : ""}${cell.diet ? ` diet-${cell.diet}` : ""}`}
              title={cell.outside ? undefined : `${date}: ${label}`}
            />
          );
        })}
      </div>
      <div className="challenge-map-legend">
        <span>
          <i className="challenge-map-cell level-0" />
          Sin registro
        </span>
        <span>
          <i className="challenge-map-cell future" />
          Futuro
        </span>
        {goal.source === "dietDays" ? (
          <>
            <span>
              <i className="challenge-map-cell diet-green" />
              Sigue la dieta
            </span>
            <span>
              <i className="challenge-map-cell diet-yellow" />
              Parcial
            </span>
            <span>
              <i className="challenge-map-cell diet-red" />
              Fuera
            </span>
          </>
        ) : goal.source === "activityDays" ? (
          <>
            <span>
              <i className="challenge-map-cell level-1" />
              Sin esta actividad
            </span>
            <span>
              <i className="challenge-map-cell level-4" />
              Registrada
            </span>
          </>
        ) : isPointSource(goal.source) ? (
          <span>
            Lejos de la meta{" "}
            {[1, 2, 3, 4].map((level) => (
              <i key={level} className={`challenge-map-cell level-${level}`} />
            ))}{" "}
            Meta
          </span>
        ) : (
          <span>
            Menos{" "}
            {[1, 2, 3, 4].map((level) => (
              <i key={level} className={`challenge-map-cell level-${level}`} />
            ))}{" "}
            Más
          </span>
        )}
      </div>
      {isPointSource(goal.source) ? (
        <p className="challenge-map-note">
          Más intenso: más cerca de {formatChallengeTarget(goal)} desde la
          primera medición de 2027. Solo se colorean días con medición.
        </p>
      ) : weeklyTotal ? (
        <p className="challenge-map-note">
          Intensidad diaria · referencia visual:{" "}
          {formatChallengeValue(goal, goal.target / 7)} (meta semanal ÷ 7). La
          meta sigue siendo semanal.
        </p>
      ) : goal.source === "sleepAverage" ? (
        <p className="challenge-map-note">
          Intensidad según horas dormidas · referencia:{" "}
          {formatChallengeValue(goal, goal.target)}.
        </p>
      ) : null}
    </figure>
  );
}
