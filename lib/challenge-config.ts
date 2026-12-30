import { z } from "zod";

export const challengeSources = [
  "swimDistance",
  "walkDistance",
  "steps",
  "dietDays",
  "activityDays",
  "sleepAverage",
] as const;
export type ChallengeSource = (typeof challengeSources)[number];
export const challengeGoalSchema = z
  .object({
    id: z.uuid(),
    title: z.string().trim().min(1).max(80),
    source: z.enum(challengeSources),
    target: z.number().finite().positive(),
    enabled: z.boolean(),
    activityName: z.string().trim().max(100).default(""),
  })
  .superRefine((goal, ctx) => {
    const max =
      goal.source === "steps"
        ? 1400000
        : goal.source === "sleepAverage"
          ? 1440
          : goal.source === "dietDays" || goal.source === "activityDays"
            ? 7
            : 7000000;
    if (!Number.isInteger(goal.target) || goal.target > max)
      ctx.addIssue({
        code: "custom",
        path: ["target"],
        message: `El objetivo debe ser un entero entre 1 y ${max}.`,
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
  return { ...choices[source], source, enabled: true };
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
