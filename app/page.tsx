"use client";
import { useEffect, useState, useRef } from "react";
import {
  Heart,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Settings2,
  LogOut,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Utensils,
  Dumbbell,
  Footprints,
  Moon,
  Building2,
  Activity,
  Check,
  ArrowRight,
  X,
  LoaderCircle,
  Coffee,
  Sandwich,
  Soup,
  Apple,
  Cookie,
  Waves,
  Bike,
  Mountain,
  Trophy,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import {
  Day,
  Settings,
  IndicatorKey,
  emptyDay,
  dailyColor,
  stepsGoalColor,
  localDate,
  officeCount,
  indicators,
  extraMetrics,
  evolutionMetrics,
  meals,
} from "@/lib/model";
import {
  activityKind,
  paceSeconds,
  formatPace,
  formatDuration,
  activityPeriod,
  activityTotals,
  type ActivityMeasurement,
} from "@/lib/activity-metrics";
import Challenge2027 from "@/app/components/challenge-2027";
type User = {
  id: string;
  username: string;
  email: string;
  admin: boolean;
  passwordManaged: boolean;
  settings: Settings;
};
type Privacy = {
  controller: string;
  contact: string;
  recovery: boolean;
  ready: boolean;
};
function MealIcon({ type }: { type: string }) {
  const Icon =
    (
      {
        Desayuno: Coffee,
        "Media mañana": Apple,
        Comida: Sandwich,
        Merienda: Cookie,
        Cena: Soup,
      } as Record<string, typeof Coffee>
    )[type] ?? Utensils;
  return <Icon size={21} aria-hidden="true" />;
}
function ActivityIcon({ name }: { name: string }) {
  const text = name.toLowerCase();
  const Icon = /nata|nadar/.test(text)
    ? Waves
    : /bici|cicl/.test(text)
      ? Bike
      : /escala/.test(text)
        ? Mountain
        : /camina|andar|walk|paseo|corr/.test(text)
          ? Footprints
          : Activity;
  return <Icon size={18} aria-hidden="true" />;
}
async function api(path: string, method = "GET", body?: unknown) {
  const res = await fetch("/api/" + path, {
    method,
    headers: method === "GET" ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok)
    throw new Error(data.error || "No se pudo completar la operación");
  return data;
}
const dateLabel = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const shortDate = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
  });
const colorName = {
  green: "Sigue la dieta",
  yellow: "Sigue parcialmente la dieta",
  red: "Fuera de la dieta",
};
function ErrorText({ message }: { message: string }) {
  return message ? (
    <p className="error" role="alert">
      {message}
    </p>
  ) : null;
}
function PrivacyText({ privacy }: { privacy: Privacy | null }) {
  return (
    <div className="privacy-copy">
      <h3>Tu información, con cuidado</h3>
      <p>
        Guardamos tu cuenta y los registros que introduces para ofrecerte el
        diario y las gráficas. Los datos de salud se tratan con tu
        consentimiento explícito; puedes retirarlo y solicitar la eliminación de
        tu cuenta.
      </p>
      <p>
        Los demás usuarios no pueden ver tus datos. Administración puede
        consultar contenido en casos justificados de soporte o moderación,
        registrando el acceso y su motivo.
      </p>
      <p>
        Responsable:{" "}
        {privacy?.controller ||
          "Pendiente de configurar para abrir el servicio"}
        . Contacto y ejercicio de derechos:{" "}
        {privacy?.contact || "Pendiente de configurar"}.
      </p>
      <p>
        Puedes solicitar acceso, rectificación, supresión y, cuando corresponda,
        portabilidad mediante ese contacto, incluso si la cuenta está bloqueada.
        Conservamos los registros hasta que los elimines o solicites borrar la
        cuenta. Las copias de seguridad siguen la política de conservación del
        despliegue.
      </p>
      <p>
        Usamos una cookie necesaria para mantener tu sesión. No usamos analítica
        ni cookies publicitarias.
      </p>
    </div>
  );
}
function Auth({
  onLogin,
  privacy,
}: {
  onLogin: () => void;
  privacy: Privacy | null;
}) {
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState("");
  const [showPrivacy, setShowPrivacy] = useState(false);
  useEffect(() => {
    const token = new URLSearchParams(location.search).get("reset");
    if (token) {
      setReset(token);
      setMode("reset");
      history.replaceState(null, "", location.pathname);
    }
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      if (mode === "login") {
        await api("login", "POST", {
          identity: f.get("identity"),
          password: f.get("password"),
        });
        onLogin();
      }
      if (mode === "register") {
        await api("register", "POST", {
          username: f.get("username"),
          email: f.get("email"),
          password: f.get("password"),
          consent: f.get("consent") === "on",
        });
        onLogin();
      }
      if (mode === "forgot") {
        const r = await api("forgot", "POST", { email: f.get("email") });
        setNotice(r.message);
      }
      if (mode === "reset") {
        await api("reset", "POST", {
          token: reset,
          password: f.get("password"),
        });
        setMode("login");
        setNotice("Contraseña actualizada. Inicia sesión.");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-layout">
      <section className="auth-story">
        <a className="brand" href="/">
          <span className="brand-icon">
            <Heart size={22} />
          </span>
          SimpleHealth<span>Tracker</span>
        </a>
        <div>
          <span className="eyebrow">UN POCO CADA DÍA</span>
          <h1>
            Tu salud.
            <br />
            Tu ritmo.
            <br />
            <em>Tu camino.</em>
          </h1>
          <p>
            Un espacio sencillo para registrar tus hábitos y ver cómo avanzas,
            día a día.
          </p>
          <div className="story-pills">
            <span>
              <Utensils size={16} /> Alimentación
            </span>
            <span>
              <Activity size={16} /> Movimiento
            </span>
            <span>
              <Moon size={16} /> Descanso
            </span>
          </div>
        </div>
        <small>Cada dato cuenta. Tú decides cuáles registrar.</small>
      </section>
      <section className="auth-side">
        <div className="auth-card">
          <span className="eyebrow">BIENVENIDO A TU DIARIO</span>
          <h2>
            {mode === "register"
              ? "Empieza tu camino"
              : mode === "forgot"
                ? "Recupera tu acceso"
                : mode === "reset"
                  ? "Una nueva contraseña"
                  : "Qué bueno verte"}
          </h2>
          <p className="muted">
            {mode === "login"
              ? "Entra y continúa donde lo dejaste."
              : "Tu información estará en tu propia cuenta."}
          </p>
          <form onSubmit={submit} key={mode}>
            {mode === "login" && (
              <label>
                Usuario o correo
                <input
                  name="identity"
                  autoComplete="username"
                  required
                  maxLength={254}
                />
              </label>
            )}
            {mode === "register" && (
              <label>
                Nombre de usuario
                <input
                  name="username"
                  autoComplete="username"
                  minLength={3}
                  maxLength={40}
                  required
                />
              </label>
            )}
            {(mode === "register" || mode === "forgot") && (
              <label>
                Correo electrónico
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
            )}
            {mode !== "forgot" && (
              <label>
                Contraseña
                <input
                  name="password"
                  aria-label="Contraseña"
                  type="password"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                  minLength={mode === "login" ? 1 : 12}
                  maxLength={72}
                />
                {mode !== "login" && <small>Al menos 12 caracteres.</small>}
              </label>
            )}
            {mode === "register" && (
              <>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setShowPrivacy(!showPrivacy)}
                >
                  Leer información de privacidad
                </button>
                {showPrivacy && <PrivacyText privacy={privacy} />}
                <label className="checkbox-label">
                  <input name="consent" type="checkbox" required />
                  Consiento explícitamente el tratamiento de mis datos de salud
                  para el diario y las gráficas, según la información de
                  privacidad.
                </label>
              </>
            )}
            <ErrorText message={error} />
            {notice && (
              <p role="status" className="notice">
                {notice}
              </p>
            )}
            <button className="primary wide" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={18} />
              ) : (
                <ArrowRight size={18} />
              )}{" "}
              {mode === "login"
                ? "Entrar"
                : mode === "register"
                  ? "Crear cuenta"
                  : mode === "forgot"
                    ? "Enviar enlace"
                    : "Guardar contraseña"}
            </button>
          </form>
          <div className="auth-links">
            {mode === "login" ? (
              <>
                {privacy?.recovery && (
                  <button
                    onClick={() => {
                      setMode("forgot");
                      setError("");
                    }}
                  >
                    He olvidado mi contraseña
                  </button>
                )}
                <p>
                  ¿Es tu primera vez?{" "}
                  <button
                    onClick={() => {
                      setMode("register");
                      setError("");
                    }}
                  >
                    Crear cuenta
                  </button>
                </p>
              </>
            ) : (
              <button
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
              >
                Volver a iniciar sesión
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
function Suggest({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const choices = options
    .filter(
      (o) =>
        !value || o.toLocaleLowerCase().includes(value.toLocaleLowerCase()),
    )
    .slice(0, 6);
  return (
    <div className="suggest">
      <input
        aria-label={label}
        placeholder={label}
        value={value}
        maxLength={100}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && choices.length > 0 && (
        <div className="suggest-options">
          <small>Usadas recientemente</small>
          {choices.map((o) => (
            <button
              key={o}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange(o);
                setOpen(false);
              }}
            >
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function NumberField({
  label,
  value,
  onChange,
  max,
  step = 0.1,
  suffix,
}: {
  label: string;
  value: number | null;
  onChange: (n: number | null) => void;
  max: number;
  step?: number;
  suffix: string;
}) {
  return (
    <label>
      {label}
      <div className="input-suffix">
        <input
          type="number"
          aria-label={label}
          min={0}
          max={max}
          step={step}
          value={value ?? ""}
          placeholder="Sin registrar"
          onChange={(e) =>
            onChange(e.target.value === "" ? null : Number(e.target.value))
          }
        />
        <span>{suffix}</span>
      </div>
    </label>
  );
}
function TriState({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: Day["office"]) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {[
        ["unset", "Sin registrar"],
        ["yes", "Sí"],
        ["no", "No"],
      ].map(([v, name]) => (
        <button
          type="button"
          aria-pressed={value === v}
          className={value === v ? "selected" : ""}
          key={v}
          onClick={() => onChange(v as Day["office"])}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
function ActivityMeasurements({
  name,
  value,
  onChange,
}: {
  name: string;
  value: ActivityMeasurement;
  onChange: (value: ActivityMeasurement) => void;
}) {
  const kind = activityKind(name)!;
  const time = value.durationSeconds;
  const parts =
    time === null
      ? [null, null, null]
      : [Math.floor(time / 3600), Math.floor((time % 3600) / 60), time % 60];
  function changeTime(index: number, v: number | null) {
    if (
      v !== null &&
      (!Number.isInteger(v) || v < 0 || v > (index === 0 ? 24 : 59))
    )
      return;
    const next = [...parts];
    next[index] = v;
    const seconds = next.every((p) => p === null)
      ? null
      : (next[0] ?? 0) * 3600 + (next[1] ?? 0) * 60 + (next[2] ?? 0);
    if (seconds !== null && seconds > 86400) return;
    onChange({ ...value, durationSeconds: seconds });
  }
  return (
    <fieldset className="activity-measurements">
      <legend>
        <ActivityIcon name={name} /> {name}
      </legend>
      <p className="hint">
        Distancia y duración opcionales. El ritmo se calcula al introducir
        ambas.
      </p>
      <NumberField
        label={`Metros · ${name}`}
        value={value.distanceMeters}
        onChange={(v) => onChange({ ...value, distanceMeters: v })}
        max={1000000}
        step={1}
        suffix="m"
      />
      <div className="activity-time">
        {["Horas", "Minutos", "Segundos"].map((label, index) => (
          <NumberField
            key={label}
            label={`${label} · ${name}`}
            value={parts[index]}
            onChange={(v) => changeTime(index, v)}
            max={index === 0 ? 24 : 59}
            step={1}
            suffix={index === 0 ? "h" : index === 1 ? "min" : "s"}
          />
        ))}
      </div>
      <p className="activity-pace" aria-live="polite">
        Ritmo:{" "}
        <strong>
          {formatPace(
            paceSeconds(value.distanceMeters, value.durationSeconds, kind),
            kind,
          )}
        </strong>
      </p>
      <button
        type="button"
        className="text-button"
        onClick={() =>
          onChange({ distanceMeters: null, durationSeconds: null })
        }
      >
        Quitar mediciones de {name}
      </button>
    </fieldset>
  );
}
function Diary({
  date,
  days,
  onSave,
  onDelete,
  goal,
  onDirty,
  onSaving,
}: {
  date: string;
  days: Record<string, Day>;
  onSave: (d: Day, quiet?: boolean) => Promise<void>;
  onDelete: () => Promise<void>;
  goal: number;
  onDirty: (v: boolean) => void;
  onSaving: (v: boolean) => void;
}) {
  const [draft, setDraft] = useState<Day>(() =>
    structuredClone(days[date] || emptyDay()),
  );
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activity, setActivity] = useState("");
  const version = useRef(0);
  const saving = useRef(false);
  const failedVersion = useRef<number | null>(null);
  const latestSave = useRef(onSave);
  latestSave.current = onSave;
  const [saved, setSaved] = useState(!!days[date]);
  const [editing, setEditing] = useState<string | null>(
    () => days[date]?.meals.find((m) => m.type === "Desayuno")?.id ?? null,
  );
  const [meal, setMeal] = useState<Omit<Day["meals"][number], "id">>({
    type: "Desayuno",
    text: days[date]?.meals.find((m) => m.type === "Desayuno")?.text ?? "",
    color:
      days[date]?.meals.find((m) => m.type === "Desayuno")?.color ?? "green",
  });
  const originalMeal = draft.meals.find((m) => m.id === editing);
  const pendingMeal =
    !!meal.text.trim() &&
    (!originalMeal ||
      originalMeal.text !== meal.text ||
      originalMeal.color !== meal.color ||
      originalMeal.type !== meal.type);
  useEffect(() => {
    onDirty(dirty || pendingMeal || !!activity.trim());
  }, [dirty, meal, editing, draft.meals, activity, onDirty]);
  useEffect(() => {
    onSaving(busy);
  }, [busy, onSaving]);
  function update<K extends keyof Day>(key: K, value: Day[K]) {
    version.current++;
    setDraft((d) => ({
      ...d,
      [key]: value,
      ...(key === "weight" && value === null
        ? { nutritionistWeight: false }
        : {}),
    }));
    setDirty(true);
  }
  const history = Object.entries(days).sort(([a], [b]) => b.localeCompare(a));
  const strengthOptions = [
    ...new Set(history.map(([, d]) => d.strength).filter(Boolean)),
  ];
  const activityOptions = [
    ...new Set(history.flatMap(([, d]) => d.activities)),
  ];
  function updateActivities(activities: string[]) {
    version.current++;
    setDraft((d) => ({
      ...d,
      activities,
      activityDetails: Object.fromEntries(
        Object.entries(d.activityDetails ?? {}).filter(([name]) =>
          activities.includes(name),
        ),
      ),
    }));
    setDirty(true);
  }
  function updateActivityDetail(name: string, detail: ActivityMeasurement) {
    version.current++;
    setDraft((d) => ({
      ...d,
      activityDetails: { ...d.activityDetails, [name]: detail },
    }));
    setDirty(true);
  }
  async function save(e?: React.FormEvent, automatic = false) {
    e?.preventDefault();
    if (saving.current) return;
    const original = draft.meals.find((m) => m.id === editing);
    if (
      !automatic &&
      ((meal.text.trim() &&
        (!original ||
          original.text !== meal.text ||
          original.color !== meal.color)) ||
        activity.trim())
    ) {
      setError("Añade la comida o actividad pendiente antes de guardar.");
      return;
    }
    const snapshotVersion = version.current;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      await latestSave.current(structuredClone(draft), automatic);
      failedVersion.current = null;
      setSaved(true);
      if (version.current === snapshotVersion) setDirty(false);
    } catch (e) {
      failedVersion.current = snapshotVersion;
      setError((e as Error).message);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!dirty || busy || failedVersion.current === version.current) return;
    const timer = setTimeout(() => {
      void save(undefined, true);
    }, 700);
    return () => clearTimeout(timer);
  }, [draft, dirty, busy]);
  function addMeal() {
    if (!meal.text.trim()) {
      setError("Describe la comida antes de añadirla.");
      return;
    }
    const existing = draft.meals.find((m) => m.type === meal.type);
    const item = {
      ...meal,
      id: existing?.id || editing || crypto.randomUUID(),
    };
    update(
      "meals",
      existing || editing
        ? [
            ...draft.meals.filter(
              (m) => m.type !== meal.type && m.id !== editing,
            ),
            item,
          ]
        : [...draft.meals, item],
    );
    const nextType = meals.find(
      (type) => type !== meal.type && !draft.meals.some((m) => m.type === type),
    ) as Day["meals"][number]["type"] | undefined;
    setMeal(nextType ? { type: nextType, text: "", color: "green" } : meal);
    setEditing(nextType ? null : item.id);
    setError("");
  }
  function selectMeal(type: Day["meals"][number]["type"]) {
    const existing = draft.meals.find((m) => m.type === type);
    setEditing(existing?.id ?? null);
    setMeal({
      type,
      text: existing?.text ?? "",
      color: existing?.color ?? "green",
    });
  }
  const sleepMinutes =
    draft.sleep === null ? null : Math.round(draft.sleep * 60);
  function updateSleep(hours: number | null, minutes: number | null) {
    if (
      (hours !== null &&
        (!Number.isInteger(hours) || hours < 0 || hours > 24)) ||
      (minutes !== null &&
        (!Number.isInteger(minutes) || minutes < 0 || minutes > 59)) ||
      (hours === 24 && (minutes ?? 0) > 0)
    )
      return;
    update(
      "sleep",
      hours === null && minutes === null
        ? null
        : ((hours ?? 0) * 60 + (minutes ?? 0)) / 60,
    );
  }
  const count = officeCount({ ...days, [date]: draft }, date.slice(0, 7));
  return (
    <form
      className="diary-grid"
      onSubmit={(e) => {
        void save(e);
      }}
    >
      <section className="card meals-card" id="food-log">
        <div className="card-heading">
          <span className="tile-icon amber">
            <Utensils size={19} />
          </span>
          <div>
            <h2>Alimentación</h2>
            <p>Qué has comido y cómo encaja en tu dieta.</p>
          </div>
          {dailyColor(draft) && (
            <span className={"badge " + dailyColor(draft)}>
              {colorName[dailyColor(draft)!]}
            </span>
          )}
        </div>
        {!draft.meals.length && (
          <div className="empty-small">
            <Utensils size={26} />
            <p>Tu primera comida del día empieza aquí.</p>
          </div>
        )}
        <div className="meal-list">
          {draft.meals
            .filter((m) => m.type !== "Otra")
            .map((m) => (
              <article key={m.id} style={{ order: meals.indexOf(m.type) }}>
                <span className={"meal-type-icon " + m.color}>
                  <MealIcon type={m.type} />
                </span>
                <button
                  type="button"
                  className="meal-detail"
                  onClick={() => {
                    setEditing(m.id);
                    setMeal({ type: m.type, text: m.text, color: m.color });
                  }}
                >
                  <strong>{m.type}</strong>
                  <span>{m.text}</span>
                  <small>{colorName[m.color]} · Editar</small>
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={"Eliminar " + m.type}
                  onClick={() => {
                    update(
                      "meals",
                      draft.meals.filter((x) => x.id !== m.id),
                    );
                    if (editing === m.id) setEditing(null);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </article>
            ))}
          {meals
            .filter(
              (type) =>
                type !== "Otra" && !draft.meals.some((m) => m.type === type),
            )
            .map((type) => (
              <button
                key={type}
                type="button"
                className="meal-placeholder"
                style={{ order: meals.indexOf(type) }}
                onClick={() => {
                  selectMeal(type);
                  document.getElementById("meal-description")?.focus();
                }}
              >
                <span className="meal-type-icon">
                  <MealIcon type={type} />
                </span>
                <span>
                  <strong>{type}</strong>
                  <small>Sin registrar · Opcional</small>
                </span>
                <Plus size={18} aria-hidden="true" />
              </button>
            ))}
          {draft.meals
            .filter((m) => m.type === "Otra")
            .map((m) => (
              <article key={m.id} style={{ order: meals.indexOf(m.type) }}>
                <span className={"meal-type-icon " + m.color}>
                  <MealIcon type={m.type} />
                </span>
                <button
                  type="button"
                  className="meal-detail"
                  onClick={() => selectMeal(m.type)}
                >
                  <strong>{m.type}</strong>
                  <span>{m.text}</span>
                  <small>{colorName[m.color]} · Editar</small>
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Eliminar Otra"
                  onClick={() => {
                    update(
                      "meals",
                      draft.meals.filter((x) => x.id !== m.id),
                    );
                    if (editing === m.id) {
                      setEditing(null);
                      setMeal({ type: "Otra", text: "", color: "green" });
                    }
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </article>
            ))}
        </div>
        <button
          type="button"
          className="text-button extra-meal"
          onClick={() => {
            selectMeal("Otra");
            document.getElementById("meal-description")?.focus();
          }}
        >
          <Plus size={16} />{" "}
          {draft.meals.some((m) => m.type === "Otra")
            ? "Editar otra comida o snack"
            : "Añadir otra comida o snack"}
        </button>
        <div className="meal-entry">
          <div className="field-row">
            <label>
              Comida
              <select
                aria-label="Tipo de comida"
                value={meal.type}
                onChange={(e) =>
                  selectMeal(e.target.value as Day["meals"][number]["type"])
                }
              >
                {meals.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Qué has comido
              <input
                id="meal-description"
                value={meal.text}
                maxLength={1500}
                onChange={(e) => setMeal({ ...meal, text: e.target.value })}
                placeholder="Por ejemplo, café y tostada"
              />
            </label>
          </div>
          <div className="meal-controls">
            <div
              className="color-picker"
              role="group"
              aria-label="Seguimiento de dieta"
            >
              {(["green", "yellow", "red"] as const).map((c) => (
                <button
                  type="button"
                  key={c}
                  title={colorName[c]}
                  aria-label={colorName[c]}
                  aria-pressed={meal.color === c}
                  className={c + (meal.color === c ? " active" : "")}
                  onClick={() => setMeal({ ...meal, color: c })}
                >
                  {meal.color === c ? <Check size={15} /> : <span />}
                  <span>{colorName[c]}</span>
                </button>
              ))}
            </div>
            <button className="secondary" type="button" onClick={addMeal}>
              <Plus size={16} />
              {editing || draft.meals.some((m) => m.type === meal.type)
                ? "Actualizar"
                : "Añadir comida"}
            </button>
            {editing && (
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setEditing(null);
                  setMeal({ type: "Comida", text: "", color: "green" });
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </div>
      </section>
      <section className="card">
        <div className="card-heading">
          <span className="tile-icon mint">
            <Dumbbell size={20} />
          </span>
          <div>
            <h2>Actividad física</h2>
            <p>A tu ritmo, sin rellenar de más.</p>
          </div>
        </div>
        <label>
          Rutina de fuerza
          <Suggest
            label="Nombre de la rutina"
            value={draft.strength}
            onChange={(v) => update("strength", v)}
            options={strengthOptions}
          />
          <small>Una rutina al día. Déjalo vacío si no has hecho.</small>
        </label>
        <div
          className="preset-bar"
          role="group"
          aria-label="Sugerencias de rutina de fuerza"
        >
          {[
            ...new Set([
              "Push A",
              "Pull A",
              "Piernas",
              "Full body",
              ...strengthOptions,
            ]),
          ]
            .slice(0, 8)
            .map((name) => (
              <button
                type="button"
                key={name}
                aria-pressed={draft.strength === name}
                onClick={() =>
                  update("strength", draft.strength === name ? "" : name)
                }
              >
                <Dumbbell size={15} />
                {name}
              </button>
            ))}
        </div>
        <label>Otras actividades físicas</label>
        <div className="activity-entry">
          <Suggest
            label="Natación, caminar, correr…"
            value={activity}
            onChange={setActivity}
            options={activityOptions}
          />
          <button
            type="button"
            className="icon-button add"
            aria-label="Añadir actividad"
            onClick={() => {
              if (
                activity.trim() &&
                !draft.activities.includes(activity.trim())
              ) {
                updateActivities([...draft.activities, activity.trim()]);
                setActivity("");
              }
            }}
          >
            <Plus size={20} />
          </button>
        </div>
        <div className="chips">
          {draft.activities.map((a, index) => (
            <span key={index}>
              <ActivityIcon name={a} />
              {a}
              <button
                type="button"
                aria-label={"Quitar " + a}
                onClick={() =>
                  updateActivities(
                    draft.activities.filter((_, i) => i !== index),
                  )
                }
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
        <div
          className="preset-bar"
          role="group"
          aria-label="Sugerencias de actividades físicas"
        >
          {["Natación", "Caminar", "Correr", "Bicicleta"].map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={draft.activities.includes(name)}
              onClick={() =>
                updateActivities(
                  draft.activities.includes(name)
                    ? draft.activities.filter((a) => a !== name)
                    : [...draft.activities, name],
                )
              }
            >
              <ActivityIcon name={name} />
              {name}
            </button>
          ))}
        </div>
        {draft.activities
          .filter((name) => activityKind(name))
          .map((name) => (
            <ActivityMeasurements
              key={name}
              name={name}
              value={
                draft.activityDetails?.[name] ?? {
                  distanceMeters: null,
                  durationSeconds: null,
                }
              }
              onChange={(v) => updateActivityDetail(name, v)}
            />
          ))}
        <NumberField
          label="Pasos"
          value={draft.steps}
          onChange={(v) => update("steps", v)}
          max={200000}
          step={1}
          suffix="pasos"
        />
      </section>
      <section className="card">
        <div className="card-heading">
          <span className="tile-icon lavender">
            <Moon size={19} />
          </span>
          <div>
            <h2 id="sleep-log">Descanso y sueño</h2>
            <p>La noche que termina este día.</p>
          </div>
        </div>
        <div className="field-row">
          <NumberField
            label="Horas dormidas"
            value={sleepMinutes === null ? null : Math.floor(sleepMinutes / 60)}
            onChange={(v) =>
              updateSleep(
                v,
                v === null && (sleepMinutes ?? 0) % 60 === 0
                  ? null
                  : (sleepMinutes ?? 0) % 60,
              )
            }
            max={24}
            step={1}
            suffix="h"
          />
          <NumberField
            label="Minutos dormidos"
            value={sleepMinutes === null ? null : sleepMinutes % 60}
            onChange={(v) =>
              updateSleep(
                sleepMinutes === null ? null : Math.floor(sleepMinutes / 60),
                v,
              )
            }
            max={59}
            step={1}
            suffix="min"
          />
          <NumberField
            label="Calidad del sueño"
            value={draft.quality}
            onChange={(v) => update("quality", v)}
            max={100}
            step={1}
            suffix="/100"
          />
        </div>
        <p className="hint">
          Introduce la puntuación de tu reloj. Sin siestas.
        </p>
      </section>
      <section className="card">
        <div className="card-heading">
          <span className="tile-icon sky">
            <Building2 size={19} />
          </span>
          <div>
            <h2>Oficina</h2>
            <p>¿Has ido presencialmente?</p>
          </div>
        </div>
        <TriState
          label="Asistencia a oficina"
          value={draft.office}
          onChange={(v) => update("office", v)}
        />
        <div className="progress-label">
          <span>Este mes</span>
          <strong>
            {count} <span>/ {goal} días</span>
          </strong>
        </div>
        <progress value={Math.min(count, goal || 1)} max={goal || 1} />
        <small>
          {goal === 0
            ? "Configura tu objetivo en Opciones."
            : count >= goal
              ? "Objetivo alcanzado"
              : `${goal - count} días para tu objetivo`}
        </small>
      </section>
      <section className="card measurements" id="measurements-log">
        <div className="card-heading">
          <span className="tile-icon mint">
            <Activity size={19} />
          </span>
          <div>
            <h2>Mediciones</h2>
            <p>Solo cuando tengas un dato nuevo.</p>
          </div>
        </div>
        <div className="measurement-fields">
          {indicators.map((i) => (
            <div className="measurement-item" key={i.key}>
              <NumberField
                label={i.name}
                value={draft[i.key]}
                onChange={(v) => update(i.key, v)}
                max={i.limit}
                suffix={i.unit}
              />
              {i.key === "weight" && (
                <>
                  <label className="checkbox-label nutritionist-weight">
                    <input
                      type="checkbox"
                      checked={draft.nutritionistWeight ?? false}
                      disabled={draft.weight === null}
                      onChange={(e) =>
                        update("nutritionistWeight", e.target.checked)
                      }
                    />
                    Medición de la nutricionista
                  </label>
                  <p className="hint">
                    Solo los pesos marcados aparecen en la gráfica de consulta.
                  </p>
                </>
              )}
            </div>
          ))}
        </div>
      </section>
      <section className="card notes">
        <label>
          Notas del día
          <textarea
            value={draft.notes}
            maxLength={5000}
            onChange={(e) => update("notes", e.target.value)}
            placeholder="Un viaje, una celebración, cómo te has sentido…"
            rows={3}
          />
        </label>
      </section>
      <div className="save-bar">
        <div>
          <strong
            role="status"
            aria-label="Estado de guardado"
            aria-live="polite"
          >
            {busy
              ? "Guardando…"
              : error && dirty
                ? "No se pudo guardar"
                : dirty || pendingMeal || !!activity.trim()
                  ? "Cambios pendientes"
                  : saved
                    ? "Guardado"
                    : "Autoguardado activo"}
          </strong>
          <small>
            {pendingMeal || activity.trim()
              ? "Pulsa Añadir para registrar la entrada pendiente."
              : error && dirty
                ? "Tus cambios siguen en esta pantalla. Reintenta."
                : "Los cambios se guardan automáticamente."}
          </small>
          <ErrorText message={error} />
        </div>
        <div className="save-actions">
          {days[date] && (
            <button
              type="button"
              className="icon-button danger"
              aria-label="Eliminar registros del día"
              disabled={busy}
              onClick={async () => {
                if (confirm("¿Eliminar todos los registros de este día?")) {
                  setBusy(true);
                  saving.current = true;
                  try {
                    await onDelete();
                    setDraft(emptyDay());
                    setDirty(false);
                    setSaved(false);
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    saving.current = false;
                    setBusy(false);
                  }
                }
              }}
            >
              <Trash2 size={18} />
            </button>
          )}
          {(dirty || busy) && (
            <button className="primary" disabled={busy || !dirty}>
              {busy ? (
                <LoaderCircle className="spin" size={17} />
              ) : (
                <Check size={17} />
              )}
              {error ? "Reintentar" : "Guardar ahora"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
function WeekStrip({
  date,
  onDate,
  days,
}: {
  date: string;
  onDate: (date: string) => void;
  days: Record<string, Day>;
}) {
  const start = new Date(date + "T12:00:00");
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return (
    <div className="week-strip" aria-label="Días de la semana">
      {Array.from({ length: 7 }, (_, index) => {
        const day = new Date(start);
        day.setDate(start.getDate() + index);
        const key = localDate(day);
        const color = days[key] ? dailyColor(days[key]) : null;
        return (
          <button
            key={key}
            aria-label={"Ir al " + dateLabel(key)}
            aria-pressed={date === key}
            className={date === key ? "selected" : ""}
            onClick={() => onDate(key)}
          >
            <small>
              {day.toLocaleDateString("es-ES", { weekday: "short" })}
            </small>
            <strong>{day.getDate()}</strong>
            <span className={"dot " + (color || "unrecorded")} />
          </button>
        );
      })}
    </div>
  );
}
function FoodYear({
  days,
  year,
  metric,
  stepsGoal,
}: {
  days: Record<string, Day>;
  year: number;
  metric: "food" | "steps";
  stepsGoal: number | null;
}) {
  const isFood = metric === "food";
  const mapName = isFood ? "Alimentación" : "Pasos";
  const colorFor = (date: string) =>
    isFood
      ? days[date]
        ? dailyColor(days[date])
        : null
      : stepsGoalColor(days[date]?.steps, stepsGoal);
  const labels = isFood
    ? {
        green: "Sigue la dieta",
        yellow: "Parcial",
        red: "Fuera de dieta",
        unrecorded: "Sin comidas",
      }
    : {
        green: "Objetivo superado",
        yellow: "No superado",
        red: "",
        unrecorded:
          stepsGoal === null ? "Sin evaluar" : "Sin pasos registrados",
      };
  const first = new Date(Date.UTC(year, 0, 1, 12));
  const offset = (first.getUTCDay() + 6) % 7;
  const count = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const cells = Array.from(
    { length: Math.ceil((offset + count) / 7) * 7 },
    (_, index) => {
      const dayIndex = index - offset;
      return dayIndex < 0 || dayIndex >= count
        ? null
        : new Date(Date.UTC(year, 0, dayIndex + 1, 12))
            .toISOString()
            .slice(0, 10);
    },
  );
  const totals = { green: 0, yellow: 0, red: 0, unrecorded: 0 };
  cells.forEach((d) => {
    if (d) totals[colorFor(d) ?? "unrecorded"]++;
  });
  return (
    <section
      className="food-year"
      aria-label={isFood ? "Mapa anual de alimentación" : "Mapa anual de pasos"}
    >
      <div className="year-layout">
        <aside
          className="year-info"
          aria-label={`Información del mapa anual de ${isFood ? "alimentación" : "pasos"}`}
        >
          <h3>{mapName}</h3>
          {!isFood && (
            <p className="hint">
              {stepsGoal === null
                ? "Configura tu objetivo diario en Opciones para colorear este mapa."
                : `Más de ${stepsGoal.toLocaleString("es-ES")} pasos al día.`}
            </p>
          )}
          <div
            className="year-totals"
            aria-label={`Resumen de ${isFood ? "alimentación" : "pasos"} del año`}
          >
            {(
              [
                ["green", "Sigue la dieta"],
                ["yellow", "Parcial"],
                ["red", "Fuera de dieta"],
                ["unrecorded", "Sin comidas"],
              ] as const
            )
              .filter(([key]) => isFood || key !== "red")
              .map(([key]) => (
                <span key={key}>
                  <span className={"dot " + key} />
                  <span className="year-stat">
                    <strong>{totals[key]}</strong>
                    <span>{labels[key]}</span>
                  </span>
                </span>
              ))}
          </div>
        </aside>
        <div className="year-heatmap" aria-label={`${mapName} de ${year}`}>
          <div className="year-week year-week-heading">
            <span aria-hidden="true" />
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          {Array.from({ length: cells.length / 7 }, (_, row) => {
            const week = cells.slice(row * 7, row * 7 + 7);
            const monthStart = week.find((d) => d?.endsWith("-01"));
            return (
              <div
                className={"year-week" + (monthStart ? " month-start" : "")}
                key={row}
              >
                <span
                  className="year-month"
                  title={
                    monthStart
                      ? new Date(monthStart + "T12:00:00Z").toLocaleDateString(
                          "es-ES",
                          { month: "long", timeZone: "UTC" },
                        )
                      : undefined
                  }
                >
                  {monthStart
                    ? new Date(monthStart + "T12:00:00Z")
                        .toLocaleDateString("es-ES", {
                          month: "long",
                          timeZone: "UTC",
                        })
                        .slice(0, 1)
                        .toUpperCase()
                    : ""}
                </span>
                {week.map((d, index) => {
                  if (!d) return <span key={index} className="year-blank" />;
                  const color = colorFor(d);
                  const future = d > localDate();
                  const label = `${dateLabel(d)}: ${color ? labels[color] : future ? "Futuro, sin registro" : labels.unrecorded}${!isFood && days[d]?.steps != null ? ` · ${days[d].steps} pasos` : ""}`;
                  return (
                    <span
                      role="img"
                      key={d}
                      className={`year-bit ${color ?? "unrecorded"}${future && !color ? " future" : ""}`}
                      aria-label={label}
                      title={label}
                    >
                      <span aria-hidden="true">
                        {color === "green"
                          ? "✓"
                          : color === "yellow"
                            ? "△"
                            : color === "red"
                              ? "×"
                              : ""}
                      </span>
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
function YearOverview({
  days,
  date,
  stepsGoal,
}: {
  days: Record<string, Day>;
  date: string;
  stepsGoal: number | null;
}) {
  const [year, setYear] = useState(Number(date.slice(0, 4)));
  return (
    <section className="card calendar-card annual-card dual-year">
      <div className="date-controls">
        <button
          type="button"
          className="icon-button"
          aria-label="Año anterior"
          disabled={year <= 1900}
          onClick={() => setYear(year - 1)}
        >
          <ChevronLeft size={20} />
        </button>
        <label className="year-picker">
          Año
          <input
            type="number"
            aria-label="Año del calendario"
            min={1900}
            max={2200}
            value={year}
            onChange={(e) => {
              const value = Number(e.target.value);
              if (Number.isInteger(value) && value >= 1900 && value <= 2200)
                setYear(value);
            }}
          />
        </label>
        <button
          type="button"
          className="icon-button"
          aria-label="Año siguiente"
          disabled={year >= 2200}
          onClick={() => setYear(year + 1)}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <p className="hint">
        Una casilla por día, de lunes a domingo. Los días futuros sin registro
        tienen borde discontinuo.
      </p>
      <div className="year-panels">
        <FoodYear days={days} year={year} metric="food" stepsGoal={stepsGoal} />
        <FoodYear
          days={days}
          year={year}
          metric="steps"
          stepsGoal={stepsGoal}
        />
      </div>
    </section>
  );
}
function Calendar({
  days,
  date,
  onDate,
}: {
  days: Record<string, Day>;
  date: string;
  onDate: (d: string) => void;
}) {
  const [month, setMonth] = useState(date.slice(0, 7));
  const [selected, setSelected] = useState(date);
  const [calendarView, setCalendarView] = useState("general");
  const [dietFilter, setDietFilter] = useState("all");
  const selectedDay = days[selected] || emptyDay();
  const selectedColor = dailyColor(selectedDay);
  const base = new Date(month + "-01T12:00:00");
  const offset = (base.getDay() + 6) % 7;
  const total = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const summary = { green: 0, yellow: 0, red: 0, unrecorded: 0 };
  for (let i = 1; i <= total; i++) {
    const day = days[month + "-" + String(i).padStart(2, "0")];
    summary[day ? (dailyColor(day) ?? "unrecorded") : "unrecorded"]++;
  }
  const change = (n: number) => {
    const d = new Date(base);
    d.setMonth(d.getMonth() + n);
    setMonth(localDate(d).slice(0, 7));
    setSelected(localDate(d).slice(0, 7) + "-01");
  };
  return (
    <section className="card calendar-card">
      <div className="monthly-calendar">
        <div className="calendar-heading">
          <div>
            <h2>
              {base.toLocaleDateString("es-ES", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <p>Tu alimentación, de un vistazo.</p>
          </div>
          <div className="date-controls">
            <button
              className="icon-button"
              aria-label="Mes anterior"
              onClick={() => change(-1)}
            >
              <ChevronLeft size={20} />
            </button>
            <input
              type="month"
              aria-label="Mes del calendario"
              value={month}
              onChange={(e) => {
                if (e.target.value) {
                  setMonth(e.target.value);
                  setSelected(e.target.value + "-01");
                }
              }}
            />
            <button
              className="icon-button"
              aria-label="Mes siguiente"
              onClick={() => change(1)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
        <div
          className="preset-bar calendar-views"
          role="group"
          aria-label="Vista del calendario"
        >
          {[
            ["general", "Vista general"],
            ["nutrition", "Solo nutrición"],
            ["health", "Datos de salud"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={calendarView === value}
              onClick={() => setCalendarView(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          className="month-summary"
          role="region"
          aria-label="Resumen de alimentación del mes"
        >
          {(
            [
              ["green", "Sigue la dieta"],
              ["yellow", "Parcial"],
              ["red", "Fuera de la dieta"],
              ["unrecorded", "Sin comidas registradas"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className={key}>
              <span className={"dot " + key} />
              <strong>{summary[key]}</strong>
              <span>{label}</span>
              <small>
                {summary[key] === 1 ? "1 día" : `${summary[key]} días`}
              </small>
              {key !== "unrecorded" && (
                <small>
                  {summary.green + summary.yellow + summary.red
                    ? Math.round(
                        (100 * summary[key]) /
                          (summary.green + summary.yellow + summary.red),
                      ) + "%"
                    : "—"}
                </small>
              )}
            </div>
          ))}
        </div>
        <div
          className="preset-bar calendar-filters"
          role="group"
          aria-label="Filtrar días por alimentación"
        >
          {[
            ["all", "Todo el mes"],
            ["red", `Fuera de dieta (${summary.red})`],
            ["yellow", `Parciales (${summary.yellow})`],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={dietFilter === value}
              onClick={() => {
                setDietFilter(value);
                if (value !== "all") {
                  const match = Object.keys(days)
                    .sort()
                    .find(
                      (d) =>
                        d.startsWith(month) && dailyColor(days[d]) === value,
                    );
                  if (match) setSelected(match);
                }
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="hint">
          Mes completo, incluidos días futuros. Porcentajes sobre días con
          comidas.
        </p>
        <div className="calendar-grid">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
            <span className="weekday" key={d}>
              {d}
            </span>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <div key={"blank" + i} />
          ))}
          {Array.from({ length: total }, (_, i) => {
            const d = month + "-" + String(i + 1).padStart(2, "0");
            const day = days[d];
            const color = day ? dailyColor(day) : null;
            return (
              <button
                key={d}
                className={
                  "calendar-day " +
                  (color || "unrecorded") +
                  (d === localDate() ? " today" : "")
                }
                aria-label={`${dateLabel(d)}: ${color ? colorName[color] : "Sin comidas registradas"}`}
                aria-pressed={selected === d}
                disabled={dietFilter !== "all" && color !== dietFilter}
                onClick={() => setSelected(d)}
              >
                <span>{i + 1}</span>
                {color ? (
                  <span
                    className={"calendar-symbol " + color}
                    aria-hidden="true"
                  >
                    {color === "green" ? "✓" : color === "yellow" ? "△" : "×"}
                  </span>
                ) : (
                  <span className="no-data">—</span>
                )}
                {calendarView !== "health" && (
                  <small>
                    {day?.meals.length
                      ? `${day.meals.length} comida${day.meals.length > 1 ? "s" : ""}`
                      : "Sin registro"}
                  </small>
                )}
                {calendarView !== "nutrition" && (
                  <div className="day-data-icons" aria-hidden="true">
                    {day?.sleep != null && <Moon size={11} />}
                    {day?.steps != null && <Footprints size={11} />}
                    {day?.strength || day?.activities.length ? (
                      <Dumbbell size={11} />
                    ) : null}
                    {day?.weight != null && <Activity size={11} />}
                  </div>
                )}
              </button>
            );
          })}
        </div>
        <div className="calendar-legend">
          {Object.entries(colorName).map(([c, name]) => (
            <span key={c}>
              <span className={"dot " + c} />
              {name}
            </span>
          ))}
          <span>
            <span className="dot unrecorded" />
            Sin datos
          </span>
        </div>
        <p className="hint">
          El color se calcula con las comidas registradas. Selecciona un día
          para consultar sus comidas.
        </p>
      </div>
      <section
        id="calendar-selected-detail"
        className="calendar-detail"
        hidden={dietFilter !== "all" && selectedColor !== dietFilter}
        aria-label="Detalle del día seleccionado"
      >
        <div className="calendar-detail-heading">
          <h2>{dateLabel(selected)}</h2>
          <span className={"badge " + (selectedColor || "neutral")}>
            {selectedColor
              ? colorName[selectedColor]
              : "Sin comidas registradas"}
          </span>
        </div>
        <p className="muted">{selectedDay.meals.length} comidas registradas</p>
        {calendarView !== "nutrition" && (
          <div
            className="calendar-health"
            role="region"
            aria-label="Datos de salud del día"
          >
            {[
              {
                name: "Sueño",
                Icon: Moon,
                value:
                  selectedDay.sleep === null
                    ? "Sin registrar"
                    : `${Math.floor(Math.round(selectedDay.sleep * 60) / 60)} h ${Math.round(selectedDay.sleep * 60) % 60} min`,
              },
              {
                name: "Calidad del sueño",
                Icon: Moon,
                value:
                  selectedDay.quality === null
                    ? "Sin registrar"
                    : `${selectedDay.quality}/100`,
              },
              {
                name: "Pasos",
                Icon: Footprints,
                value:
                  selectedDay.steps === null
                    ? "Sin registrar"
                    : selectedDay.steps.toLocaleString("es-ES"),
              },
              {
                name: "Actividad",
                Icon: Dumbbell,
                value:
                  [selectedDay.strength, ...selectedDay.activities]
                    .filter(Boolean)
                    .join(" · ") || "Sin registrar",
              },
              {
                name: "Peso",
                Icon: Activity,
                value:
                  selectedDay.weight === null
                    ? "Sin registrar"
                    : `${selectedDay.weight.toLocaleString("es-ES")} kg`,
              },
            ].map(({ name, Icon, value }) => (
              <article key={name}>
                <Icon size={20} aria-hidden="true" />
                <div>
                  <small>{name}</small>
                  <strong>{value}</strong>
                </div>
              </article>
            ))}
          </div>
        )}
        {calendarView !== "health" &&
          selectedDay.meals.map((m) => (
            <article className="calendar-meal" key={m.id}>
              <MealIcon type={m.type} />
              <div>
                <strong>{m.type}</strong>
                <p>{m.text}</p>
              </div>
              <span className={"badge " + m.color}>{colorName[m.color]}</span>
            </article>
          ))}
        {calendarView !== "health" && !selectedDay.meals.length && (
          <p className="empty-small">
            No hay comidas registradas en esta fecha.
          </p>
        )}
        <button className="primary wide" onClick={() => onDate(selected)}>
          Ver y editar en Diario <ArrowRight size={18} />
        </button>
      </section>
      {dietFilter !== "all" && selectedColor !== dietFilter && (
        <p className="empty-small">
          No hay un día seleccionado que coincida con este filtro.
        </p>
      )}
    </section>
  );
}
function ActivityProgress({ days }: { days: Record<string, Day> }) {
  const [anchor, setAnchor] = useState(localDate());
  const [period, setPeriod] = useState<"week" | "month">("week");
  const range = activityPeriod(anchor, period);
  return (
    <section
      className="card activity-progress"
      aria-label="Distancias y tiempos de actividad"
    >
      <h2>Caminar y nadar</h2>
      <div className="activity-progress-controls">
        <label>
          Fecha de referencia de actividad
          <input
            type="date"
            value={anchor}
            onChange={(e) => {
              if (e.target.value) setAnchor(e.target.value);
            }}
          />
        </label>
        <div
          className="preset-bar"
          role="group"
          aria-label="Periodo de actividad"
        >
          {(
            [
              ["week", "Semana"],
              ["month", "Mes"],
            ] as const
          ).map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="hint">
        {dateLabel(range.start)} – {dateLabel(range.end)}
        {period === "week" ? " · De lunes a domingo" : ""}
      </p>
      <div className="activity-stats-grid">
        {(["walking", "swimming"] as const).map((kind) => {
          const totals = activityTotals(days, kind, range.start, range.end);
          const name = kind === "walking" ? "Caminar" : "Natación";
          return (
            <section
              className="activity-stat"
              key={kind}
              aria-label={`Resumen de ${name}`}
            >
              <h3>
                <ActivityIcon name={name} />
                {name}
              </h3>
              <dl>
                <div>
                  <dt>Distancia total</dt>
                  <dd>
                    {totals.distanceMeters === null
                      ? "Sin distancia"
                      : totals.distanceMeters >= 1000 && kind === "walking"
                        ? `${(totals.distanceMeters / 1000).toLocaleString("es-ES", { maximumFractionDigits: 3 })} km`
                        : `${totals.distanceMeters.toLocaleString("es-ES")} m`}
                  </dd>
                </div>
                <div>
                  <dt>Tiempo total</dt>
                  <dd>{formatDuration(totals.durationSeconds)}</dd>
                </div>
                <div>
                  <dt>Ritmo medio</dt>
                  <dd>{formatPace(totals.pace, kind)}</dd>
                </div>
              </dl>
              <p className="hint">
                {totals.sessions} registros · {totals.distances} con distancia ·{" "}
                {totals.durations} con duración
              </p>
              <p className="hint">
                El ritmo usa solo los {totals.pairedSessions} registros con
                distancia y duración positivas.
              </p>
            </section>
          );
        })}
      </div>
    </section>
  );
}
function Evolution({
  days,
  settings,
  onDiary,
  onOptions,
}: {
  days: Record<string, Day>;
  settings: Settings;
  onDiary: () => void;
  onOptions: () => void;
}) {
  const [period, setPeriod] = useState("all");
  const metricsFor = (evolutionView: "nutritionist" | "daily") =>
    evolutionMetrics.filter(
      (i) =>
        (evolutionView === "nutritionist"
          ? "min" in i
          : i.key === "weight" || !("min" in i)) &&
        ("min" in i
          ? settings.ranges[i.key].visible
          : settings.chartVisibility[i.key]),
    );
  const cutoff = new Date();
  if (period !== "all") cutoff.setMonth(cutoff.getMonth() - Number(period));
  const all = Object.entries(days).sort(([a], [b]) => a.localeCompare(b));
  return (
    <>
      <div className="view-toolbar">
        <p className="muted">Observa el camino, no solo el último número.</p>
        <div
          className="preset-bar evolution-periods"
          role="group"
          aria-label="Periodo de evolución"
        >
          {[
            ["1", "1 mes"],
            ["3", "3 meses"],
            ["6", "6 meses"],
            ["12", "1 año"],
            ["all", "Todo"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {(["nutritionist", "daily"] as const).map((evolutionView) => (
        <section
          className="evolution-section"
          key={evolutionView}
          aria-label={
            evolutionView === "nutritionist"
              ? "Métricas de la nutricionista"
              : "Otras métricas"
          }
        >
          <h2>
            {evolutionView === "nutritionist"
              ? "Métricas de la nutricionista"
              : "Otras métricas"}
          </h2>
          <p className="hint">
            {evolutionView === "nutritionist"
              ? "El peso incluye solo las mediciones marcadas en el diario, junto con grasa, músculo y grasa visceral."
              : "Todos tus pesajes diarios, pasos, sueño y actividad física."}
          </p>
          <div className="charts-grid">
            {metricsFor(evolutionView).map((i) => {
              const range = "min" in i ? settings.ranges[i.key] : null;
              const values = all
                .filter(
                  ([d, v]) =>
                    v[i.key] !== null &&
                    (i.key !== "weight" ||
                      evolutionView === "daily" ||
                      v.nutritionistWeight === true) &&
                    (period === "all" || d >= localDate(cutoff)),
                )
                .map(([date, d]) => ({
                  date,
                  time: new Date(date + "T12:00:00Z").getTime(),
                  value: d[i.key] as number,
                }));
              const latest = values.at(-1);
              const showYear =
                values.length > 1 &&
                values[0].date.slice(0, 4) !== latest?.date.slice(0, 4);
              const within =
                latest &&
                range &&
                latest.value >= range.min &&
                latest.value <= range.max;
              const low = Math.min(
                range?.min ?? values[0]?.value ?? 0,
                ...values.map((v) => v.value),
              );
              const high = Math.max(
                range?.max ?? values[0]?.value ?? 0,
                ...values.map((v) => v.value),
              );
              const margin = Math.max((high - low) * 0.2, 1);
              const formatValue = (value: number) =>
                i.key === "sleep"
                  ? `${Math.floor(Math.round(value * 60) / 60)} h ${Math.round(value * 60) % 60} min`
                  : value.toLocaleString("es-ES", { maximumFractionDigits: 2 });
              return (
                <section
                  aria-label={`Evolución de ${i.key === "weight" ? (evolutionView === "nutritionist" ? "Peso de consulta" : "Peso diario") : i.name}`}
                  className={
                    "card chart-card " +
                    (i.key === "weight" ? "featured-chart" : "")
                  }
                  key={i.key}
                >
                  <div className="chart-heading">
                    <div>
                      <span className="eyebrow">
                        {i.key === "weight"
                          ? evolutionView === "nutritionist"
                            ? "Peso de consulta"
                            : "Peso diario"
                          : i.name}
                      </span>
                      <h2>
                        {latest ? formatValue(latest.value) : "—"}{" "}
                        <small>{i.key === "sleep" ? "" : i.unit}</small>
                      </h2>
                      <small>
                        {latest
                          ? shortDate(latest.date)
                          : "Todavía sin mediciones"}
                      </small>
                    </div>
                    <span
                      className={
                        "badge " +
                        (latest && range
                          ? within
                            ? "green"
                            : "yellow"
                          : "neutral")
                      }
                    >
                      {latest && range
                        ? within
                          ? "En rango"
                          : "Fuera de rango"
                        : latest
                          ? "Último registro"
                          : "Sin datos"}
                    </span>
                  </div>
                  {range && (
                    <p className="range-label">
                      Rango de referencia: {range.min}–{range.max} {i.unit}
                    </p>
                  )}
                  {values.length ? (
                    <div className="chart-container">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={values}
                          margin={{ top: 12, right: 16, bottom: 8, left: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 5"
                            vertical={false}
                            stroke="#e7ece9"
                          />
                          <XAxis
                            dataKey="time"
                            type="number"
                            domain={["dataMin", "dataMax"]}
                            ticks={[
                              ...new Set(values.map((value) => value.time)),
                            ]}
                            tickFormatter={(v) =>
                              showYear
                                ? new Date(v).toLocaleDateString("es-ES", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                    timeZone: "UTC",
                                  })
                                : shortDate(
                                    new Date(v).toISOString().slice(0, 10),
                                  )
                            }
                            tick={{ fontSize: 11 }}
                            minTickGap={35}
                          />
                          <YAxis
                            allowDecimals={
                              i.key !== "steps" && i.key !== "quality"
                            }
                            domain={[
                              Math.max(0, low - margin),
                              Math.min(i.limit, high + margin),
                            ]}
                            width={38}
                            tickFormatter={(v) =>
                              i.key === "sleep"
                                ? `${Math.floor(Math.round(Number(v) * 60) / 60)}:${String(Math.round(Number(v) * 60) % 60).padStart(2, "0")}`
                                : Number(v).toLocaleString("es-ES", {
                                    maximumFractionDigits: 1,
                                  })
                            }
                            tick={{ fontSize: 11 }}
                          />
                          <Tooltip
                            labelFormatter={(v) =>
                              dateLabel(
                                new Date(Number(v)).toISOString().slice(0, 10),
                              )
                            }
                            formatter={(v) => [
                              `${formatValue(Number(v))}${i.key === "sleep" ? "" : " " + i.unit}`,
                              i.name,
                            ]}
                          />
                          {range && (
                            <>
                              <ReferenceArea
                                y1={range.min}
                                y2={range.max}
                                fill="#cbe8d8"
                                fillOpacity={0.5}
                                strokeOpacity={0}
                              />
                              <ReferenceLine
                                y={range.min}
                                stroke="#a5d0b9"
                                strokeDasharray="3 4"
                                label={{
                                  value: `Mín. ${range.min} ${i.unit}`,
                                  position: "insideTopLeft",
                                  fill: "#1b4332",
                                  fontSize: 10,
                                }}
                              />
                              <ReferenceLine
                                y={range.max}
                                stroke="#a5d0b9"
                                strokeDasharray="3 4"
                                label={{
                                  value: `Máx. ${range.max} ${i.unit}`,
                                  position: "insideBottomLeft",
                                  fill: "#1b4332",
                                  fontSize: 10,
                                }}
                              />
                            </>
                          )}
                          <Line
                            dataKey="value"
                            type="linear"
                            stroke="#267360"
                            strokeWidth={2.5}
                            dot={{
                              r: 4,
                              fill: "#267360",
                              stroke: "#fff",
                              strokeWidth: 2,
                            }}
                            activeDot={{ r: 6 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="chart-empty">
                      <ChartNoAxesCombined size={30} />
                      <p>
                        {i.key === "weight" &&
                        evolutionView === "nutritionist" ? (
                          "Marca un peso como «Medición de la nutricionista» en el diario para verlo en esta gráfica."
                        ) : (
                          <>
                            Añade una medición en el diario
                            <br />
                            para empezar a ver tu evolución.
                          </>
                        )}
                      </p>
                    </div>
                  )}
                  {i.key === "weight" && (
                    <button className="primary wide" onClick={onDiary}>
                      <Plus size={18} />
                      Registrar peso hoy
                    </button>
                  )}
                </section>
              );
            })}
          </div>
          {evolutionView === "daily" && <ActivityProgress days={days} />}
          {!metricsFor(evolutionView).length && (
            <p className="card empty-small">
              No hay indicadores visibles en esta sección. Puedes mostrarlos
              desde Opciones.
            </p>
          )}
        </section>
      ))}
      <section className="reference-note">
        <Settings2 size={22} />
        <div>
          <h3>Rangos personalizados</h3>
          <p>
            Las franjas sombreadas representan tus rangos de referencia. Puedes
            ajustarlos y decidir qué indicadores mostrar.
          </p>
          <button className="text-button" onClick={onOptions}>
            Personalizar rangos y visibilidad <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </>
  );
}
function PasswordChange({ managed }: { managed: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  return (
    <section className="card">
      <h3>Cambiar contraseña</h3>
      {managed ? (
        <p>
          La contraseña de buffon se configura con BUFFON_ADMIN_PASSWORD en
          Vercel.
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = new FormData(form);
            setError("");
            setNotice("");
            if (data.get("newPassword") !== data.get("repeatPassword")) {
              setError("Las contraseñas nuevas no coinciden.");
              return;
            }
            setBusy(true);
            try {
              await api("password", "PUT", {
                currentPassword: data.get("currentPassword"),
                newPassword: data.get("newPassword"),
              });
              form.reset();
              setNotice(
                "Contraseña actualizada. Se han cerrado las demás sesiones y anulado los enlaces de recuperación anteriores.",
              );
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Contraseña anterior
            <input
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              required
              maxLength={72}
            />
          </label>
          <label>
            Nueva contraseña
            <input
              type="password"
              name="newPassword"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={72}
            />
          </label>
          <label>
            Repetir nueva contraseña
            <input
              type="password"
              name="repeatPassword"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={72}
            />
          </label>
          <ErrorText message={error} />
          {notice && <p role="status">{notice}</p>}
          <button className="primary" disabled={busy}>
            Actualizar contraseña
          </button>
        </form>
      )}
    </section>
  );
}
function Options({
  user,
  onSave,
  onDeleted,
  onLogout,
  privacy,
}: {
  user: User;
  onSave: (s: Settings) => Promise<void>;
  onDeleted: () => void;
  onLogout: () => Promise<void>;
  privacy: Privacy | null;
}) {
  const [settings, setSettings] = useState<Settings>(() =>
    structuredClone(user.settings),
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="options-grid">
      <form
        className="card"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await onSave(settings);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2>Tus referencias</h2>
        <p className="muted">Ajusta tus rangos y decide qué indicadores ver.</p>
        <label>
          Objetivo mensual de oficina
          <input
            type="number"
            min={0}
            max={31}
            step={1}
            value={settings.officeGoal}
            onChange={(e) =>
              setSettings({ ...settings, officeGoal: Number(e.target.value) })
            }
            required
          />
        </label>
        <label>
          Objetivo diario de pasos
          <input
            type="number"
            min={1}
            max={200000}
            step={1}
            value={settings.stepsGoal ?? ""}
            placeholder="Sin objetivo"
            onChange={(e) =>
              setSettings({
                ...settings,
                stepsGoal:
                  e.target.value === "" ? null : Number(e.target.value),
              })
            }
          />
          <small>
            El mapa marca los días con más pasos que este objetivo. Cambiarlo
            reevalúa todo el historial; vacío desactiva la comparación.
          </small>
        </label>
        {indicators.map((i) => (
          <fieldset key={i.key}>
            <legend>
              {i.name} ({i.unit})
            </legend>
            <div className="field-row">
              <label>
                Mínimo
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={i.limit}
                  value={settings.ranges[i.key].min}
                  required
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      ranges: {
                        ...settings.ranges,
                        [i.key]: {
                          ...settings.ranges[i.key],
                          min: Number(e.target.value),
                        },
                      },
                    })
                  }
                />
              </label>
              <label>
                Máximo
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={i.limit}
                  value={settings.ranges[i.key].max}
                  required
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      ranges: {
                        ...settings.ranges,
                        [i.key]: {
                          ...settings.ranges[i.key],
                          max: Number(e.target.value),
                        },
                      },
                    })
                  }
                />
              </label>
            </div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={settings.ranges[i.key].visible}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    ranges: {
                      ...settings.ranges,
                      [i.key]: {
                        ...settings.ranges[i.key],
                        visible: e.target.checked,
                      },
                    },
                  })
                }
              />
              Mostrar en evolución
            </label>
          </fieldset>
        ))}
        <fieldset>
          <legend>Actividad y sueño</legend>
          <p className="hint">
            Elige las gráficas que quieres ver. Ocultarlas conserva tus
            registros.
          </p>
          {extraMetrics.map((i) => (
            <label className="checkbox-label" key={i.key}>
              <input
                type="checkbox"
                aria-label={`Mostrar ${i.name} en evolución`}
                checked={settings.chartVisibility[i.key]}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    chartVisibility: {
                      ...settings.chartVisibility,
                      [i.key]: e.target.checked,
                    },
                  })
                }
              />
              {i.name}
            </label>
          ))}
        </fieldset>
        <ErrorText message={error} />
        <button className="primary" disabled={busy}>
          <Check size={17} />
          Guardar opciones
        </button>
      </form>
      <div>
        <section className="card">
          <h2>Tu cuenta</h2>
          <p>
            <strong>{user.username}</strong>
            <br />
            {user.email}
          </p>
          <p className="hint">Ocultar un indicador no borra sus mediciones.</p>
          <button
            className="secondary"
            type="button"
            onClick={async () => {
              try {
                await onLogout();
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </section>
        <section className="card privacy-card">
          <PrivacyText privacy={privacy} />
        </section>
        <PasswordChange managed={user.passwordManaged} />
        <section className="card danger-zone">
          <h3>Eliminar mi cuenta</h3>
          <p>
            Se eliminarán tu cuenta y todos tus registros del sistema activo.
            Esta acción no se puede deshacer.
          </p>
          {!deleting ? (
            <button
              className="secondary danger"
              onClick={() => setDeleting(true)}
            >
              Eliminar cuenta
            </button>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const f = new FormData(e.currentTarget);
                try {
                  await api("account", "DELETE", {
                    password: f.get("password"),
                    confirm: f.get("confirm"),
                  });
                  onDeleted();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <label>
                Tu contraseña
                <input
                  type="password"
                  name="password"
                  required
                  autoComplete="current-password"
                />
              </label>
              <label>
                Escribe ELIMINAR
                <input name="confirm" required pattern="ELIMINAR" />
              </label>
              <button disabled={busy} className="primary danger">
                Eliminar definitivamente
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => setDeleting(false)}
              >
                Cancelar
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
function Admin() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [audit, setAudit] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [target, setTarget] = useState<any>(null);
  const [action, setAction] = useState("inspect");
  const [inspection, setInspection] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  async function load() {
    try {
      const [u, a] = await Promise.all([
        api("admin/users"),
        api("admin/audit"),
      ]);
      setUsers(u);
      setAudit(a);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <div className="admin-view">
      <ErrorText message={error} />
      <section className="card">
        <h2>Cuentas</h2>
        <p className="muted">
          Consulta registros solo ante un caso justificado. Cada acción queda
          registrada.
        </p>
        <label>
          Buscar cuenta
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nombre o correo"
          />
        </label>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users
                .filter((u) =>
                  `${u.username} ${u.email}`
                    .toLocaleLowerCase()
                    .includes(search.toLocaleLowerCase()),
                )
                .map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.username}</strong>
                      <small>{u.email}</small>
                    </td>
                    <td>
                      {u.role === "admin"
                        ? "Administrador"
                        : u.banned_until === "indefinite" ||
                            (u.banned_until &&
                              new Date(u.banned_until) > new Date())
                          ? "Bloqueado"
                          : "Activo"}
                    </td>
                    <td>
                      <div className="admin-actions">
                        {(u.role === "admin"
                          ? ["inspect"]
                          : [
                              "inspect",
                              "ban",
                              "unban",
                              "reset-password",
                              "delete",
                            ]
                        ).map((a) => (
                          <button
                            className="secondary"
                            key={a}
                            onClick={() => {
                              setTarget(u);
                              setAction(a);
                              setInspection(null);
                              setError("");
                            }}
                          >
                            {
                              {
                                inspect: "Consultar",
                                ban: "Bloquear",
                                unban: "Desbloquear",
                                delete: "Eliminar",
                                "reset-password": "Resetear contraseña",
                              }[a]
                            }
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      {target && (
        <section className="card">
          <h3>
            {
              {
                inspect: "Consultar registros",
                ban: "Bloquear cuenta",
                unban: "Desbloquear cuenta",
                delete: "Eliminar cuenta",
                "reset-password": "Restablecer contraseña",
              }[action]
            }{" "}
            · {target.username}
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                action === "reset-password" &&
                f.get("newPassword") !== f.get("repeatPassword")
              ) {
                setError("Las contraseñas nuevas no coinciden.");
                return;
              }
              if (
                action === "delete" &&
                !confirm(
                  "Se eliminarán la cuenta y todos sus registros. ¿Continuar?",
                )
              )
                return;
              setBusy(true);
              setError("");
              try {
                const until = f.get("until");
                const result = await api("admin", "POST", {
                  target: target.id,
                  action,
                  reason: f.get("reason"),
                  until: until ? new Date(String(until)).toISOString() : null,
                  ...(action === "reset-password"
                    ? { newPassword: f.get("newPassword") }
                    : {}),
                });
                if (action === "inspect") setInspection(result);
                else setTarget(null);
                await load();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Motivo (sin copiar datos sensibles)
              <textarea
                name="reason"
                minLength={10}
                maxLength={500}
                required
                rows={2}
              />
            </label>
            {action === "reset-password" && (
              <>
                <p>
                  Se cerrarán las sesiones del usuario y se anularán sus enlaces
                  de recuperación. Deberás comunicarle la nueva contraseña.
                </p>
                <label>
                  Nueva contraseña del usuario
                  <input
                    type="password"
                    name="newPassword"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={72}
                    required
                  />
                </label>
                <label>
                  Repetir contraseña del usuario
                  <input
                    type="password"
                    name="repeatPassword"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={72}
                    required
                  />
                </label>
              </>
            )}
            {action === "ban" && (
              <label>
                Fin del bloqueo (vacío = indefinido)
                <input type="datetime-local" name="until" />
              </label>
            )}
            <button className="primary" disabled={busy}>
              Confirmar acción
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setTarget(null);
                setInspection(null);
              }}
            >
              Cerrar
            </button>
          </form>
          {inspection && (
            <div className="inspection">
              <p>
                Acceso registrado. {Object.keys(inspection.days).length} días.
              </p>
              {Object.entries(inspection.days as Record<string, Day>).map(
                ([date, day]) => (
                  <details key={date}>
                    <summary>{dateLabel(date)}</summary>
                    <dl>
                      {day.meals.map((m) => (
                        <div key={m.id}>
                          <dt>
                            {m.type} · {colorName[m.color]}
                          </dt>
                          <dd>{m.text}</dd>
                        </div>
                      ))}
                      <dt>Fuerza</dt>
                      <dd>{day.strength || "—"}</dd>
                      <dt>Otras actividades</dt>
                      <dd>{day.activities.join(", ") || "—"}</dd>
                      <dt>Oficina / pasos</dt>
                      <dd>
                        {day.office} / {day.steps ?? "—"}
                      </dd>
                      <dt>Sueño</dt>
                      <dd>
                        {day.sleep === null
                          ? "—"
                          : `${Math.floor(Math.round(day.sleep * 60) / 60)} h ${Math.round(day.sleep * 60) % 60} min`}{" "}
                        · {day.quality ?? "—"}/100
                      </dd>
                      {indicators.map((i) => (
                        <div key={i.key}>
                          <dt>{i.name}</dt>
                          <dd>
                            {day[i.key] ?? "—"} {i.unit}
                          </dd>
                        </div>
                      ))}
                      <dt>Notas</dt>
                      <dd>{day.notes || "—"}</dd>
                    </dl>
                  </details>
                ),
              )}
            </div>
          )}
        </section>
      )}
      <section className="card">
        <h2>Registro de administración</h2>
        {audit.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Acción</th>
                  <th>Motivo</th>
                  <th>Identificadores</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id}>
                    <td>{new Date(a.created).toLocaleString("es-ES")}</td>
                    <td>{a.action}</td>
                    <td>{a.reason}</td>
                    <td>
                      <small>
                        Admin: {a.actor || "Eliminado"}
                        <br />
                        Cuenta: {a.target || "Eliminada"}
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">Todavía no hay acciones registradas.</p>
        )}
      </section>
    </div>
  );
}
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [days, setDays] = useState<Record<string, Day>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [view, setView] = useState("diary");
  const [date, setDate] = useState(localDate());
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState("");
  const [privacy, setPrivacy] = useState<Privacy | null>(null);
  const [savingDay, setSavingDay] = useState(false);
  async function load() {
    setLoading(true);
    setLoadError("");
    try {
      const me = await api("me");
      const data = await api("days");
      setUser(me);
      setDays(data);
    } catch (e) {
      const message = (e as Error).message;
      if (message.includes("Inicia sesión") || message.includes("caducado"))
        setUser(null);
      else setLoadError(message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
    api("privacy")
      .then(setPrivacy)
      .catch(() => {});
  }, []);
  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [dirty]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(""), 5000);
      return () => clearTimeout(t);
    }
  }, [notice]);
  function navigate(v: string, d?: string) {
    if (savingDay) {
      setNotice("Espera un momento: estamos guardando tus cambios.");
      return;
    }
    if (dirty && !confirm("Hay cambios sin guardar. ¿Quieres descartarlos?"))
      return;
    setDirty(false);
    setView(v);
    if (d) setDate(d);
  }
  const shift = (n: number) => {
    const d = new Date(date + "T12:00:00");
    d.setDate(d.getDate() + n);
    navigate("diary", localDate(d));
  };
  if (loading)
    return (
      <main className="loading">
        <Heart size={32} />
        <p>Preparando tu diario…</p>
      </main>
    );
  if (loadError)
    return (
      <main className="loading">
        <ErrorText message={loadError} />
        <button className="primary" onClick={load}>
          Reintentar
        </button>
        <button
          className="text-button"
          onClick={async () => {
            await api("logout", "POST", {});
            setLoadError("");
            setUser(null);
          }}
        >
          Volver al acceso
        </button>
      </main>
    );
  if (!user) return <Auth onLogin={load} privacy={privacy} />;
  const tabs = [
    { id: "diary", label: "Diario", icon: BookOpen },
    { id: "calendar", label: "Calendario", icon: CalendarDays },
    { id: "year", label: "Tu año", icon: Heart },
    { id: "challenge", label: "Reto 2027", icon: Trophy },
    { id: "evolution", label: "Evolución", icon: ChartNoAxesCombined },
    { id: "options", label: "Opciones", icon: Settings2 },
    ...(user.admin
      ? [{ id: "admin", label: "Administración", icon: ShieldCheck }]
      : []),
  ];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="/" className="brand">
          <span className="brand-icon">
            <Heart size={21} />
          </span>
          <span>
            SimpleHealth<small>TRACKER</small>
          </span>
        </a>
        <span className="nav-label">TU ESPACIO</span>
        <nav>
          {tabs.map((t) => (
            <button
              key={t.id}
              className={view === t.id ? "active" : ""}
              onClick={() => navigate(t.id)}
            >
              <t.icon size={20} />
              <span>{t.label}</span>
              {view === t.id && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="tile-icon mint">
            <Heart size={18} />
          </span>
          <p>
            Pequeños pasos.
            <br />
            <strong>Un camino que es tuyo.</strong>
          </p>
        </div>
        <div className="profile">
          <span className="avatar">
            {user.username.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <strong>{user.username}</strong>
            <small>Tu diario personal</small>
          </div>
          <button
            className="icon-button"
            aria-label="Cerrar sesión"
            onClick={async () => {
              if (savingDay) {
                setNotice("Espera a que termine el guardado antes de salir.");
                return;
              }
              if (dirty && !confirm("¿Salir sin guardar los cambios?")) return;
              try {
                await api("logout", "POST", {});
                setUser(null);
                setDays({});
                setDirty(false);
                setView("diary");
              } catch (e) {
                setNotice((e as Error).message);
              }
            }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main className="main-content">
        <div className="mobile-topbar">
          <a className="brand" href="/">
            <span className="brand-icon">
              <Heart size={18} />
            </span>
            <span>SimpleHealthTracker</span>
          </a>
          <span className={"save-state " + (dirty ? "pending" : "")}>
            <span className="dot green" />
            {savingDay
              ? "Guardando…"
              : dirty
                ? "Cambios pendientes"
                : days[date]
                  ? "Guardado"
                  : "Sesión activa"}
          </span>
          <button
            className="account-button"
            aria-label="Mi cuenta"
            onClick={() => navigate("options")}
          >
            {user.username.slice(0, 1).toUpperCase()}
          </button>
        </div>
        <header className="page-header">
          <div>
            <span className="eyebrow">
              {view === "diary"
                ? "CADA DATO CUENTA"
                : "TU CAMINO, CON PERSPECTIVA"}
            </span>
            <h1>
              {
                {
                  diary: "Tu día, de un vistazo",
                  calendar: "Un mes de hábitos",
                  year: "Tu año",
                  challenge: "Reto 2027",
                  evolution: "Tu evolución",
                  options: "A tu manera",
                  admin: "Administración",
                }[view]
              }
            </h1>
            <p>
              {view === "diary"
                ? `Hola, ${user.username}. Registra lo que importa hoy.`
                : view === "challenge"
                  ? "Tus objetivos conectados con tu Diario."
                  : view === "year"
                    ? "Tu alimentación y tus pasos de todo el año, de un vistazo."
                    : view === "calendar"
                      ? "Revisa tus comidas y vuelve a cualquier día."
                      : view === "evolution"
                        ? "Tus mediciones y los rangos que quieres alcanzar."
                        : view === "options"
                          ? "Tu cuenta, tus objetivos y tus referencias."
                          : "Gestiona las cuentas con cuidado."}
            </p>
          </div>
          <span className="header-pill">
            <span className="dot green" />
            Tu espacio personal
          </span>
        </header>
        {view === "diary" && (
          <>
            <div className="diary-toolbar">
              <div className="date-controls">
                <button
                  className="icon-button"
                  aria-label="Día anterior"
                  onClick={() => shift(-1)}
                >
                  <ChevronLeft size={19} />
                </button>
                <input
                  aria-label="Fecha del diario"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    if (e.target.value) navigate("diary", e.target.value);
                  }}
                />
                <button
                  className="icon-button"
                  aria-label="Día siguiente"
                  onClick={() => shift(1)}
                >
                  <ChevronRight size={19} />
                </button>
                <button
                  className="text-button"
                  onClick={() => navigate("diary", localDate())}
                >
                  Hoy
                </button>
              </div>
              <span className="muted">
                {new Date(date + "T12:00:00").toLocaleDateString("es-ES", {
                  weekday: "long",
                })}
              </span>
            </div>
            <WeekStrip
              date={date}
              onDate={(d) => navigate("diary", d)}
              days={days}
            />
            <div className="quick-actions" aria-label="Registro rápido">
              <button
                onClick={() =>
                  document
                    .getElementById("food-log")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
              >
                <Utensils size={16} />
                <Plus size={14} />
                Comida
              </button>
              <button
                onClick={() => {
                  document
                    .getElementById("measurements-log")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  document
                    .querySelector<HTMLInputElement>('input[aria-label="Peso"]')
                    ?.focus({ preventScroll: true });
                }}
              >
                <Activity size={16} />
                <Plus size={14} />
                Peso
              </button>
              <button
                onClick={() =>
                  document
                    .getElementById("sleep-log")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
              >
                <Moon size={16} />
                <Plus size={14} />
                Sueño
              </button>
            </div>
            <Diary
              key={date}
              date={date}
              days={days}
              goal={user.settings.officeGoal}
              onDirty={setDirty}
              onSaving={setSavingDay}
              onSave={async (d, quiet) => {
                await api("days/" + date, "PUT", d);
                setDays((prev) => ({ ...prev, [date]: structuredClone(d) }));
                if (!quiet) setNotice("Día guardado");
              }}
              onDelete={async () => {
                await api("days/" + date, "DELETE", {});
                setDays((prev) => {
                  const next = { ...prev };
                  delete next[date];
                  return next;
                });
                setNotice("Registros eliminados");
              }}
            />
          </>
        )}
        {view === "calendar" && (
          <Calendar
            days={days}
            date={date}
            onDate={(d) => navigate("diary", d)}
          />
        )}
        {view === "year" && (
          <YearOverview
            days={days}
            date={date}
            stepsGoal={user.settings.stepsGoal}
          />
        )}
        {view === "evolution" && (
          <Evolution
            days={days}
            settings={user.settings}
            onDiary={() => {
              navigate("diary", localDate());
              setTimeout(
                () =>
                  document
                    .getElementById("measurements-log")
                    ?.scrollIntoView({ behavior: "smooth" }),
                100,
              );
            }}
            onOptions={() => navigate("options")}
          />
        )}
        {view === "challenge" && (
          <Challenge2027
            days={days}
            settings={user.settings}
            onPending={setDirty}
            onDiary={(d) => navigate("diary", d)}
            onSave={async (settings) => {
              await api("settings", "PUT", settings);
              setUser({ ...user, settings });
              setNotice("Objetivos del reto guardados.");
            }}
          />
        )}
        {view === "options" && (
          <Options
            user={user}
            privacy={privacy}
            onLogout={async () => {
              await api("logout", "POST", {});
              setUser(null);
              setDays({});
              setView("diary");
            }}
            onDeleted={() => {
              setUser(null);
              setDays({});
              setView("diary");
            }}
            onSave={async (s) => {
              await api("settings", "PUT", s);
              setUser({ ...user, settings: s });
              setNotice("Opciones guardadas");
            }}
          />
        )}
        {view === "admin" && user.admin && <Admin />}
        <footer>
          SimpleHealthTracker <span>·</span> A tu ritmo, día a día.
        </footer>
      </main>
      {notice && (
        <div className="toast" role="status">
          <Check size={18} />
          {notice}
        </div>
      )}
    </div>
  );
}
