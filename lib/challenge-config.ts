import { z } from "zod";

export const challengeSources = [
  "swimDistance",
  "walkDistance",
  "steps",
  "dietDays",
  "activityDays",
  "sleepAverage",
  "weight",
  "fat",
  "muscle",
  "visceral",
  "quality",
] as const;
export type ChallengeSource = (typeof challengeSources)[number];
export const pointMetrics = {
  weight: {
    title: "Peso objetivo",
    unit: "kg",
    max: 500,
    target: 90,
    comparison: "atMost",
  },
  fat: {
    title: "Masa grasa",
    unit: "%",
    max: 100,
    target: 22,
    comparison: "atMost",
  },
  muscle: {
    title: "Masa muscular",
    unit: "%",
    max: 100,
    target: 33,
    comparison: "atLeast",
  },
  visceral: {
    title: "Grasa visceral",
    unit: "%",
    max: 100,
    target: 9,
    comparison: "atMost",
  },
  quality: {
    title: "Calidad del sueño",
    unit: "puntos",
    max: 100,
    target: 90,
    comparison: "atLeast",
  },
} as const;
export function isPointSource(
  source: ChallengeSource,
): source is keyof typeof pointMetrics {
  return source in pointMetrics;
}
export const challengeGoalSchema = z
  .object({
    id: z.uuid(),
    title: z.string().trim().min(1).max(80),
    source: z.enum(challengeSources),
    target: z.number().finite().positive(),
    enabled: z.boolean(),
    activityName: z.string().trim().max(100).default(""),
    comparison: z.enum(["atLeast", "atMost"]).default("atLeast"),
  })
  .superRefine((goal, ctx) => {
    const max = isPointSource(goal.source)
      ? pointMetrics[goal.source].max
      : goal.source === "steps"
        ? 1400000
        : goal.source === "sleepAverage"
          ? 1440
          : goal.source === "dietDays" || goal.source === "activityDays"
            ? 7
            : 7000000;
    if (
      (!isPointSource(goal.source) || goal.source === "quality") &&
      !Number.isInteger(goal.target)
    )
      ctx.addIssue({
        code: "custom",
        path: ["target"],
        message: `El objetivo debe ser un entero entre 1 y ${max}.`,
      });
    if (goal.target > max)
      ctx.addIssue({
        code: "custom",
        path: ["target"],
        message: `El objetivo no puede superar ${max}.`,
      });
    if (!isPointSource(goal.source) && goal.comparison !== "atLeast")
      ctx.addIssue({
        code: "custom",
        path: ["comparison"],
        message:
          "Los objetivos semanales se alcanzan al llegar a la meta o superarla.",
      });
    if (goal.enabled && goal.source === "activityDays" && !goal.activityName)
      ctx.addIssue({
        code: "custom",
        path: ["activityName"],
        message: "Indica el nombre de la actividad del diario.",
      });
  });
export type ChallengeGoal = z.infer<typeof challengeGoalSchema>;
export function newGoalDefaults(source: ChallengeSource) {
  if (isPointSource(source)) {
    const metric = pointMetrics[source];
    return {
      title: metric.title,
      target: metric.target,
      source,
      enabled: true,
      activityName: "",
      comparison: metric.comparison,
    };
  }
  const choices = {
    swimDistance: { title: "Natación semanal", target: 7000, activityName: "" },
    walkDistance: {
      title: "Distancia caminada",
      target: 10000,
      activityName: "",
    },
    steps: { title: "Pasos semanales", target: 70000, activityName: "" },
    dietDays: { title: "Seguir mi dieta", target: 6, activityName: "" },
    activityDays: {
      title: "Calistenia matutina",
      target: 5,
      activityName: "Calistenia",
    },
    sleepAverage: { title: "Horas de sueño", target: 450, activityName: "" },
  };
  return {
    ...choices[source],
    source,
    enabled: true,
    comparison: "atLeast" as const,
  };
}
export function defaultChallenge2027() {
  const sources: ChallengeSource[] = [
    "swimDistance",
    "dietDays",
    "steps",
    "activityDays",
    "sleepAverage",
  ];
  return {
    enabled: false,
    goals: sources.map((source, index) => ({
      ...newGoalDefaults(source),
      id: `5339b7ac-b227-4777-a627-${String(index + 1).padStart(12, "0")}`,
    })),
  };
}
export const challengeSchema = z
  .object({
    enabled: z.boolean(),
    goals: z.array(challengeGoalSchema).max(12),
  })
  .refine(
    (value) =>
      new Set(value.goals.map((goal) => goal.id)).size === value.goals.length,
    "Los objetivos deben tener identificadores únicos.",
  );
export type ChallengeConfig = z.infer<typeof challengeSchema>;
