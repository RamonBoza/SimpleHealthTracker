import { test, expect, request } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { emptyDay } from "../../lib/model";

test("buffon muestra y ejecuta el botón de restablecer contraseña", async ({
  page,
}) => {
  const baseURL = "http://127.0.0.1:3100";
  const headers = { Origin: baseURL };
  const target = await request.newContext({
    baseURL,
    extraHTTPHeaders: headers,
  });
  const username = `ResetUI${Date.now()}`;
  const newPassword = "ClaveDesdeAdmin2026!";
  try {
    expect(
      (
        await target.post("/api/register", {
          data: {
            username,
            email: `${username}@example.com`,
            password: "ClaveAnterior2026!",
            consent: true,
          },
        })
      ).ok(),
    ).toBeTruthy();
    expect(
      (
        await page.request.post("/api/login", {
          headers,
          data: { identity: "buffon", password: "SoloPruebasBuffon2026!" },
        })
      ).ok(),
    ).toBeTruthy();
    await page.goto("/");
    await page
      .getByRole("button", { name: "Administración", exact: true })
      .click();
    await page.getByLabel("Buscar cuenta").fill(username);
    await expect(
      page.getByRole("button", { name: "Resetear contraseña", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Resetear contraseña", exact: true })
      .click();
    await page
      .getByLabel("Motivo (sin copiar datos sensibles)")
      .fill("Restablecimiento solicitado para la cuenta de prueba");
    await page
      .getByLabel("Nueva contraseña del usuario", { exact: true })
      .fill(newPassword);
    await page
      .getByLabel("Repetir contraseña del usuario", { exact: true })
      .fill(newPassword);
    await page.screenshot({
      path: "test-results/admin-password-reset.png",
      fullPage: true,
    });
    const saved = page.waitForResponse(
      (r) => r.url().endsWith("/api/admin") && r.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: "Confirmar acción", exact: true })
      .click();
    expect((await saved).ok()).toBeTruthy();
    expect((await target.get("/api/me")).status()).toBe(401);
    expect(
      (
        await target.post("/api/login", {
          data: { identity: username, password: newPassword },
        })
      ).ok(),
    ).toBeTruthy();
  } finally {
    await target.dispose();
  }
});

test("buffon y contraseñas: permisos, cambio personal, reset y revocación", async ({
  page,
}) => {
  const baseURL = "http://127.0.0.1:3100";
  const headers = { Origin: baseURL };
  const suffix = Date.now();
  const username = `Password${suffix}`;
  const original = "ClaveAnterior2026!";
  const changed = "ClaveCambiada2026!";
  const assigned = "ClaveAsignada2026!";
  const admin = await request.newContext({
    baseURL,
    extraHTTPHeaders: headers,
  });
  const other = await request.newContext({
    baseURL,
    extraHTTPHeaders: headers,
  });
  try {
    expect(
      (
        await page.request.post("/api/register", {
          headers,
          data: {
            username,
            email: `${username}@example.com`,
            password: original,
            consent: true,
          },
        })
      ).ok(),
    ).toBeTruthy();
    const user = await (await page.request.get("/api/me")).json();
    expect(
      (
        await page.request.put("/api/days/2026-11-07", {
          headers,
          data: { ...emptyDay(), notes: "Conservar mi historial" },
        })
      ).ok(),
    ).toBeTruthy();
    expect(
      (
        await page.request.post("/api/register", {
          headers,
          data: {
            username: "buffon",
            email: `reserved${suffix}@example.com`,
            password: original,
            consent: true,
          },
        })
      ).status(),
    ).toBe(409);
    expect(
      (
        await admin.post("/api/login", {
          data: { identity: "buffon", password: "Incorrecta2026!" },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await admin.post("/api/login", {
          data: { identity: "buffon", password: "SoloPruebasBuffon2026!" },
        })
      ).ok(),
    ).toBeTruthy();
    const manager = await (await admin.get("/api/me")).json();
    expect(manager.admin).toBe(true);
    expect(manager.passwordManaged).toBe(true);
    const reset = {
      target: user.id,
      action: "reset-password",
      reason: "Restablecimiento solicitado por el titular",
      newPassword: assigned,
    };
    expect(
      (
        await page.request.post("/api/admin", { headers, data: reset })
      ).status(),
    ).toBe(403);
    expect(
      (
        await other.post("/api/login", {
          data: { identity: username, password: original },
        })
      ).ok(),
    ).toBeTruthy();
    expect(
      (
        await page.request.put("/api/password", {
          headers,
          data: { currentPassword: "Incorrecta2026!", newPassword: changed },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await page.request.put("/api/password", {
          headers,
          data: { currentPassword: original, newPassword: "corta" },
        })
      ).status(),
    ).toBe(400);
    const resetToken = "d".repeat(64);
    const db = new DatabaseSync("data/e2e/health.sqlite");
    db.prepare(
      "INSERT OR REPLACE INTO resets(token,user_id,expires) VALUES(?,?,?)",
    ).run(
      createHash("sha256").update(resetToken).digest("hex"),
      user.id,
      new Date(Date.now() + 3600000).toISOString(),
    );
    db.close();
    await page.goto("/");
    await page.getByRole("button", { name: "Opciones", exact: true }).click();
    await page
      .getByLabel("Contraseña anterior", { exact: true })
      .fill(original);
    await page.getByLabel("Nueva contraseña", { exact: true }).fill(changed);
    await page
      .getByLabel("Repetir nueva contraseña", { exact: true })
      .fill(changed);
    await page
      .getByRole("button", { name: "Actualizar contraseña", exact: true })
      .click();
    await expect(
      page.getByRole("status").filter({ hasText: "Contraseña actualizada" }),
    ).toBeVisible();
    expect((await page.request.get("/api/me")).ok()).toBeTruthy();
    expect((await other.get("/api/me")).status()).toBe(401);
    expect(
      (
        await other.post("/api/reset", {
          data: { token: resetToken, password: original },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await other.post("/api/login", {
          data: { identity: username, password: original },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await other.post("/api/login", {
          data: { identity: username, password: changed },
        })
      ).ok(),
    ).toBeTruthy();
    expect(
      (
        await admin.post("/api/admin", {
          data: { ...reset, newPassword: "corta" },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await admin.post("/api/admin", {
          data: { ...reset, target: manager.id },
        })
      ).status(),
    ).toBe(400);
    expect((await admin.post("/api/admin", { data: reset })).ok()).toBeTruthy();
    expect((await page.request.get("/api/me")).status()).toBe(401);
    expect((await other.get("/api/me")).status()).toBe(401);
    expect(
      (
        await other.post("/api/login", {
          data: { identity: username, password: changed },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await other.post("/api/login", {
          data: { identity: username, password: assigned },
        })
      ).ok(),
    ).toBeTruthy();
    const days = await (await other.get("/api/days")).json();
    expect(days["2026-11-07"].notes).toBe("Conservar mi historial");
    const audit = await (await admin.get("/api/admin/audit")).json();
    expect(
      audit.some(
        (a: any) => a.target === user.id && a.action === "reset-password",
      ),
    ).toBeTruthy();
    expect(JSON.stringify(audit)).not.toContain(assigned);
    expect(
      (
        await admin.put("/api/password", {
          data: {
            currentPassword: "SoloPruebasBuffon2026!",
            newPassword: changed,
          },
        })
      ).status(),
    ).toBe(400);
  } finally {
    await admin.dispose();
    await other.dispose();
  }
});
