"use client";
import { useEffect, useRef, useState } from "react";
import ChallengeYearMap from "./challenge-year-map";
import PhotoLinks from "./photo-links";
import {
  Trophy,
  Waves,
  Footprints,
  Utensils,
  Dumbbell,
  Moon,
  Plus,
  Trash2,
  Settings2,
  Share2,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Scale,
} from "lucide-react";
import { type Day, type Settings, localDate } from "@/lib/model";
import {
  type ChallengeGoal,
  type ChallengeSource,
  type ChallengeConfig,
  challengeSchema,
  newGoalDefaults,
  isPointSource,
  pointMetrics,
} from "@/lib/challenge-config";
import {
  challengeAnchor,
  challengeWeek,
  challengeGoalProgress,
  challengeYearProgress,
  formatChallengeValue,
  formatChallengeTarget,
} from "@/lib/challenge-2027";
import {
  challengeShareImage,
  challengeShareText,
  type ChallengeShareSnapshot,
} from "@/lib/challenge-share";

const sourceNames: Record<ChallengeSource, string> = {
  swimDistance: "Natación · metros semanales",
  walkDistance: "Caminar · metros semanales",
  steps: "Pasos semanales",
  dietDays: "Días siguiendo la dieta",
  activityDays: "Días con una actividad o rutina",
  sleepAverage: "Promedio de sueño",
  weight: "Peso · último registro",
  fat: "Masa grasa · último registro",
  muscle: "Masa muscular · último registro",
  visceral: "Grasa visceral · último registro",
  quality: "Calidad del sueño · último registro",
};
const icons = {
  swimDistance: Waves,
  walkDistance: Footprints,
  steps: Footprints,
  dietDays: Utensils,
  activityDays: Dumbbell,
  sleepAverage: Moon,
  weight: Scale,
  fat: Scale,
  muscle: Dumbbell,
  visceral: Scale,
  quality: Moon,
};
const dateText = (value: string) =>
  new Date(value + "T12:00:00Z").toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export default function Challenge2027({
  days,
  settings,
  onSave,
  onDiary,
  onPending,
}: {
  days: Record<string, Day>;
  settings: Settings;
  onSave: (settings: Settings) => Promise<void>;
  onDiary: (date: string) => void;
  onPending: (value: boolean) => void;
}) {
  const today = localDate();
  const [anchor, setAnchor] = useState(challengeAnchor(today));
  const [editing, setEditing] = useState(!settings.challenge2027.enabled);
  const [draft, setDraft] = useState<ChallengeConfig>(() =>
    structuredClone(settings.challenge2027),
  );
  const [changed, setChanged] = useState(false);
  const [photosPending, setPhotosPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{
    file: File;
    url: string;
    text: string;
  } | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [shareNotice, setShareNotice] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const week = challengeWeek(anchor);
  const annual = challengeYearProgress(today);
  const goals = settings.challenge2027.enabled
    ? settings.challenge2027.goals.filter((goal) => goal.enabled)
    : [];
  const names = [
    ...new Set(
      Object.values(days)
        .flatMap((day) => [day.strength, ...day.activities])
        .filter(Boolean),
    ),
  ].sort();
  const rows = goals.map((goal) => ({
    goal,
    progress: challengeGoalProgress(goal, days, anchor, today),
  }));
  useEffect(() => {
    onPending(changed || photosPending);
    return () => onPending(false);
  }, [changed, photosPending, onPending]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );
  useEffect(() => {
    setCanShare(!!preview && !!navigator.canShare?.({ files: [preview.file] }));
    if (preview) dialogRef.current?.showModal();
  }, [preview]);
  function changeGoal(id: string, patch: Partial<ChallengeGoal>) {
    setDraft((config) => ({
      ...config,
      goals: config.goals.map((goal) =>
        goal.id === id ? { ...goal, ...patch } : goal,
      ),
    }));
    setChanged(true);
  }
  function shift(n: number) {
    const date = new Date(anchor + "T12:00:00Z");
    date.setUTCDate(date.getUTCDate() + n * 7);
    setAnchor(challengeAnchor(date.toISOString().slice(0, 10)));
  }
  async function createShare() {
    setBusy(true);
    setError("");
    setShareNotice("");
    const snapshot: ChallengeShareSnapshot = {
      start: dateText(week.start),
      end: dateText(week.end),
      yearDay: dateText(today),
      rows: rows.map(({ goal, progress }) => ({
        title: goal.title,
        actual: formatChallengeValue(goal, progress.value),
        target: formatChallengeTarget(goal),
        percent: progress.percent,
        achieved: progress.achieved,
        coverage: isPointSource(goal.source)
          ? progress.valueDate
            ? `Último registro: ${dateText(progress.valueDate)}`
            : "Sin mediciones en 2027"
          : `${progress.knownDays} de ${week.dates.length} días con datos`,
      })),
    };
    try {
      const file = await challengeShareImage(snapshot);
      setPreview({
        file,
        url: URL.createObjectURL(file),
        text: challengeShareText(snapshot),
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="challenge-page">
      <div className="challenge-actions">
        <span className="badge green">
          <Trophy size={15} /> OBJETIVO ANUAL · 2027
        </span>
        <button
          type="button"
          className="secondary"
          disabled={busy || changed || !goals.length}
          onClick={() => {
            void createShare();
          }}
        >
          <Share2 size={16} />
          Compartir resumen
        </button>
        <button
          type="button"
          className="primary"
          disabled={busy || changed}
          onClick={() => {
            setDraft(structuredClone(settings.challenge2027));
            setEditing(true);
            setChanged(false);
            setError("");
          }}
        >
          <Settings2 size={16} />
          Configurar objetivos
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {editing && (
        <form
          className="card challenge-config"
          aria-label="Configurar Reto 2027"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            const parsed = challengeSchema.safeParse({
              ...draft,
              enabled: true,
            });
            if (!parsed.success) {
              setError(
                parsed.error.issues[0]?.message ?? "Revisa los objetivos.",
              );
              return;
            }
            setBusy(true);
            try {
              await onSave({ ...settings, challenge2027: parsed.data });
              setChanged(false);
              setEditing(false);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>Tus objetivos para 2027</h2>
          <p className="hint">
            Adapta las propuestas a tus metas. Se calculan con el Diario. Los
            cambios se aplican también a las semanas que consultes del
            historial.
          </p>
          {draft.goals.map((goal, index) => (
            <fieldset
              key={goal.id}
              className="challenge-goal-editor"
              disabled={busy}
            >
              <legend>Objetivo {index + 1}</legend>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={goal.enabled}
                  onChange={(e) =>
                    changeGoal(goal.id, { enabled: e.target.checked })
                  }
                />
                Activo
              </label>
              <label>
                Nombre del objetivo
                <input
                  value={goal.title}
                  required
                  maxLength={80}
                  onChange={(e) =>
                    changeGoal(goal.id, { title: e.target.value })
                  }
                />
              </label>
              <label>
                Dato del Diario
                <select
                  value={goal.source}
                  onChange={(e) =>
                    changeGoal(
                      goal.id,
                      newGoalDefaults(e.target.value as ChallengeSource),
                    )
                  }
                >
                  {Object.entries(sourceNames).map(([source, label]) => (
                    <option key={source} value={source}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {goal.source === "activityDays" && (
                <label>
                  Actividad o rutina exacta
                  <input
                    list={`challenge-activity-${goal.id}`}
                    value={goal.activityName}
                    required={goal.enabled}
                    maxLength={100}
                    onChange={(e) =>
                      changeGoal(goal.id, { activityName: e.target.value })
                    }
                  />
                  <datalist id={`challenge-activity-${goal.id}`}>
                    {names.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                  <small>
                    Debe coincidir con el nombre registrado en fuerza u otras
                    actividades.
                  </small>
                </label>
              )}
              {goal.source === "sleepAverage" ? (
                <div className="field-row">
                  <label>
                    Horas de sueño
                    <input
                      type="number"
                      min={0}
                      max={24}
                      step={1}
                      required
                      value={Math.floor(goal.target / 60)}
                      onChange={(e) =>
                        changeGoal(goal.id, {
                          target:
                            Number(e.target.value) * 60 + (goal.target % 60),
                        })
                      }
                    />
                  </label>
                  <label>
                    Minutos de sueño
                    <input
                      type="number"
                      min={0}
                      max={59}
                      step={1}
                      required
                      value={goal.target % 60}
                      onChange={(e) =>
                        changeGoal(goal.id, {
                          target:
                            Math.floor(goal.target / 60) * 60 +
                            Number(e.target.value),
                        })
                      }
                    />
                  </label>
                </div>
              ) : isPointSource(goal.source) ? (
                <>
                  <label>
                    Objetivo ({pointMetrics[goal.source].unit})
                    <input
                      type="number"
                      min={goal.source === "quality" ? 1 : 0.1}
                      max={pointMetrics[goal.source].max}
                      step={goal.source === "quality" ? 1 : 0.1}
                      required
                      value={goal.target}
                      onChange={(e) =>
                        changeGoal(goal.id, { target: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label>
                    Condición de la meta
                    <select
                      value={goal.comparison}
                      onChange={(e) =>
                        changeGoal(goal.id, {
                          comparison: e.target
                            .value as ChallengeGoal["comparison"],
                        })
                      }
                    >
                      <option value="atMost">
                        Alcanzar este valor o menos
                      </option>
                      <option value="atLeast">Alcanzar este valor o más</option>
                    </select>
                  </label>
                  <p className="hint">
                    Se utiliza la última medición de 2027 registrada hasta la
                    semana que consultes. No es una suma semanal.
                  </p>
                </>
              ) : (
                <label>
                  {goal.source === "steps"
                    ? "Pasos por semana"
                    : goal.source === "dietDays" ||
                        goal.source === "activityDays"
                      ? "Días por semana"
                      : "Metros por semana"}
                  <input
                    type="number"
                    min={1}
                    max={
                      goal.source === "steps"
                        ? 1400000
                        : goal.source === "dietDays" ||
                            goal.source === "activityDays"
                          ? 7
                          : 7000000
                    }
                    step={1}
                    required
                    value={goal.target}
                    onChange={(e) =>
                      changeGoal(goal.id, { target: Number(e.target.value) })
                    }
                  />
                </label>
              )}
              <button
                type="button"
                className="text-button"
                aria-label={`Quitar objetivo ${index + 1}`}
                onClick={() => {
                  setDraft((config) => ({
                    ...config,
                    goals: config.goals.filter((item) => item.id !== goal.id),
                  }));
                  setChanged(true);
                }}
              >
                <Trash2 size={15} />
                Quitar objetivo
              </button>
            </fieldset>
          ))}
          <div className="challenge-actions">
            <button
              type="button"
              className="secondary"
              disabled={busy || draft.goals.length >= 12}
              onClick={() => {
                setDraft((config) => ({
                  ...config,
                  goals: [
                    ...config.goals,
                    {
                      ...newGoalDefaults("activityDays"),
                      id: crypto.randomUUID(),
                      title: "Nueva actividad",
                      activityName: "",
                    },
                  ],
                }));
                setChanged(true);
              }}
            >
              <Plus size={16} />
              Añadir objetivo
            </button>
            <button type="submit" className="primary" disabled={busy}>
              Guardar objetivos
            </button>
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() => {
                setChanged(false);
                setEditing(false);
                setDraft(structuredClone(settings.challenge2027));
                setError("");
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
      <section
        className="card challenge-year-summary"
        aria-label="Calendario del reto"
      >
        <div>
          <h2>Progreso anual 2027</h2>
          <p>
            {annual.before
              ? "El reto comienza el 1 de enero de 2027."
              : annual.finished
                ? "Reto finalizado. Puedes revisar cualquier semana de 2027."
                : `${annual.elapsed} de ${annual.total} días del año · ${annual.remaining} días restantes`}
          </p>
        </div>
        <progress
          max={annual.total}
          value={annual.elapsed}
          aria-label="Avance del año 2027"
        />
        <small>
          El avance del año mide el calendario, no el cumplimiento de objetivos.
        </small>
      </section>
      <section className="card challenge-week-selector">
        <div className="date-controls">
          <button
            type="button"
            className="icon-button"
            aria-label="Semana anterior del reto"
            disabled={anchor <= "2027-01-01"}
            onClick={() => shift(-1)}
          >
            <ChevronLeft size={20} />
          </button>
          <label>
            Semana del reto
            <input
              type="date"
              min="2027-01-01"
              max="2027-12-31"
              value={anchor}
              onChange={(e) => {
                if (
                  e.target.value >= "2027-01-01" &&
                  e.target.value <= "2027-12-31"
                )
                  setAnchor(e.target.value);
              }}
            />
          </label>
          <button
            type="button"
            className="icon-button"
            aria-label="Semana siguiente del reto"
            disabled={anchor >= "2027-12-31"}
            onClick={() => shift(1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
        <p>
          {dateText(week.start)} – {dateText(week.end)}
        </p>
        {week.partial && (
          <p className="hint">
            Semana parcial del reto: se mantiene la meta semanal completa.
          </p>
        )}
        {week.start > today && (
          <p className="hint">
            Semana futura. Los registros futuros aún no se cuentan.
          </p>
        )}
      </section>
      <section aria-label="Objetivos del Reto 2027">
        <h2>
          Mis objetivos del reto <small>· {goals.length} activos</small>
        </h2>
        {!goals.length && (
          <div className="card empty-small">
            <p>
              Configura y guarda tus objetivos para empezar. Los registros de tu
              Diario se conectarán automáticamente.
            </p>
          </div>
        )}
        <div className="challenge-goals">
          {rows.map(({ goal, progress }) => {
            const Icon = icons[goal.source];
            return (
              <article
                className="card challenge-goal"
                key={goal.id}
                aria-label={goal.title}
              >
                <div className="challenge-goal-heading">
                  <span className="tile-icon mint">
                    <Icon size={22} />
                  </span>
                  <div>
                    <h3>{goal.title}</h3>
                    <p>
                      {formatChallengeValue(goal, progress.value)} /{" "}
                      {formatChallengeTarget(goal)}
                    </p>
                  </div>
                  <span
                    className={`badge ${progress.achieved ? "green" : "neutral"}`}
                  >
                    {progress.achieved ? (
                      <>
                        <Check size={14} />
                        Alcanzado
                      </>
                    ) : progress.value === null ? (
                      "Sin datos"
                    ) : (
                      "En progreso"
                    )}
                  </span>
                </div>
                <progress
                  max={100}
                  value={Math.min(100, progress.percent ?? 0)}
                  aria-label={`Progreso de ${goal.title}`}
                />
                <p className="hint">
                  {progress.percent === null ? "—" : `${progress.percent}%`} ·{" "}
                  {isPointSource(goal.source)
                    ? progress.valueDate
                      ? `Último registro: ${dateText(progress.valueDate)}`
                      : "Sin mediciones en 2027"
                    : `${progress.knownDays} de ${week.dates.length} días con datos`}
                  {goal.source === "sleepAverage"
                    ? " · Promedio solo de noches registradas"
                    : ""}
                </p>
                {isPointSource(goal.source) && progress.baseline !== null && (
                  <p className="hint">
                    Progreso desde el primer registro de 2027:{" "}
                    {formatChallengeValue(goal, progress.baseline)}.
                  </p>
                )}
                {(goal.source === "activityDays" ||
                  goal.source === "dietDays") && (
                  <div
                    className="challenge-days"
                    aria-label={`Días de ${goal.title}`}
                  >
                    {progress.daily.map((day) => (
                      <span
                        key={day.date}
                        className={day.state === true ? "done" : ""}
                        title={`${dateText(day.date)}: ${day.state === true ? "Objetivo diario registrado" : day.state === false ? "Registrado sin cumplir" : "Sin registro"}`}
                      >
                        <small>
                          {new Date(day.date + "T12:00:00Z").toLocaleDateString(
                            "es-ES",
                            { weekday: "short", timeZone: "UTC" },
                          )}
                        </small>
                        {day.state === true ? <Check size={15} /> : "—"}
                      </span>
                    ))}
                  </div>
                )}
                {goal.source === "activityDays" && (
                  <p className="hint">
                    Se cuenta «{goal.activityName}» en fuerza u otras
                    actividades.
                  </p>
                )}
                <ChallengeYearMap goal={goal} days={days} today={today} />
                <button
                  type="button"
                  className="text-button"
                  disabled={changed || busy}
                  onClick={() => onDiary(anchor > today ? today : anchor)}
                >
                  Registrar en Diario
                </button>
              </article>
            );
          })}
        </div>
      </section>
      <PhotoLinks onPending={setPhotosPending} />
      {preview && (
        <dialog
          ref={dialogRef}
          className="card challenge-share"
          aria-label="Compartir resumen del reto"
          onClose={() => setPreview(null)}
          onCancel={() => setPreview(null)}
        >
          <button
            type="button"
            className="icon-button"
            aria-label="Cerrar resumen"
            onClick={() => setPreview(null)}
          >
            <X size={20} />
          </button>
          <h2>Tu resumen para compartir</h2>
          <p className="hint">Revisa la imagen antes de compartirla.</p>
          <img
            src={preview.url}
            alt="Vista previa del resumen semanal de tus objetivos del Reto 2027"
          />
          <div className="challenge-actions">
            {canShare && (
              <button
                type="button"
                className="primary"
                onClick={async () => {
                  try {
                    await navigator.share({
                      title: "Mi Reto 2027",
                      files: [preview.file],
                    });
                  } catch (e) {
                    if ((e as Error).name !== "AbortError")
                      setShareNotice(
                        "No se ha podido compartir. Puedes descargar la imagen.",
                      );
                  }
                }}
              >
                Compartir imagen
              </button>
            )}
            <a
              className="secondary"
              href={preview.url}
              download={preview.file.name}
            >
              Descargar imagen
            </a>
            <button
              type="button"
              className="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(preview.text);
                  setShareNotice("Resumen copiado.");
                } catch {
                  setShareNotice("No se ha podido copiar el resumen.");
                }
              }}
            >
              Copiar texto
            </button>
          </div>
          {shareNotice && <p role="status">{shareNotice}</p>}
        </dialog>
      )}
    </div>
  );
}
