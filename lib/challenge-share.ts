export type ChallengeShareSnapshot = {
  start: string;
  end: string;
  yearDay: string;
  rows: {
    title: string;
    actual: string;
    target: string;
    percent: number | null;
    achieved: boolean;
    coverage: string;
  }[];
};
export function challengeShareText(snapshot: ChallengeShareSnapshot) {
  return [
    `Mi Reto 2027`,
    `${snapshot.start} – ${snapshot.end}`,
    `Datos registrados hasta ${snapshot.yearDay}`,
    ...snapshot.rows.map(
      (row) =>
        `${row.title}: ${row.actual} / ${row.target}${row.achieved ? " · Objetivo alcanzado" : ""} · ${row.coverage}`,
    ),
    "SimpleHealthTracker",
  ].join("\n");
}
export async function challengeShareImage(snapshot: ChallengeShareSnapshot) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = Math.max(1350, 370 + snapshot.rows.length * 165);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se ha podido generar la imagen.");
  ctx.fillStyle = "#f0f3ff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#012d1d";
  ctx.font = "700 65px system-ui";
  ctx.fillText("Mi Reto 2027", 70, 110);
  ctx.font = "28px system-ui";
  ctx.fillText(`${snapshot.start} – ${snapshot.end}`, 70, 166);
  ctx.fillStyle = "#536777";
  ctx.font = "24px system-ui";
  ctx.fillText(
    "Progreso personal · Datos registrados hasta " + snapshot.yearDay,
    70,
    212,
  );
  snapshot.rows.forEach((row, index) => {
    const y = 260 + index * 165;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(55, y, 970, 146, 22);
    ctx.fill();
    ctx.fillStyle = "#163e30";
    ctx.font = "600 30px system-ui";
    let title = row.title;
    while (ctx.measureText(title).width > 870 && title.length > 1)
      title = title.slice(0, -2) + "…";
    ctx.fillText(title, 85, y + 39);
    ctx.font = "26px system-ui";
    ctx.fillText(`${row.actual} / ${row.target}`, 85, y + 78);
    ctx.fillStyle = "#627184";
    ctx.font = "20px system-ui";
    ctx.fillText(row.coverage, 85, y + 108);
    ctx.fillStyle = "#e7eeff";
    ctx.fillRect(85, y + 124, 870, 7);
    ctx.fillStyle = row.achieved ? "#236b4c" : "#86af99";
    ctx.fillRect(85, y + 124, (870 * Math.min(100, row.percent ?? 0)) / 100, 7);
  });
  ctx.fillStyle = "#274e3d";
  ctx.font = "26px system-ui";
  ctx.fillText("SimpleHealthTracker · Paso a paso", 70, canvas.height - 55);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) =>
        value
          ? resolve(value)
          : reject(new Error("No se ha podido generar la imagen.")),
      "image/png",
    ),
  );
  return new File([blob], `reto-2027-${snapshot.start}.png`, {
    type: "image/png",
  });
}
