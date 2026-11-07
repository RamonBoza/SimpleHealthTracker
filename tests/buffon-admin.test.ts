import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { init, query, closeDb } from "../lib/db";
import { buffonId, buffonEmail, ensureBuffonAdmin } from "../lib/buffon-admin";
import { defaultSettings } from "../lib/model";

test("buffon no eleva cuentas existentes y rotar el secreto revoca sesiones", async () => {
  const keys = [
    "DATA_DIR",
    "DATABASE_URL",
    "POSTGRES_URL",
    "VERCEL",
    "BUFFON_ADMIN_PASSWORD",
  ] as const;
  const previous = Object.fromEntries(
    keys.map((key) => [key, process.env[key]]),
  );
  process.env.DATA_DIR = resolve("data", `buffon-test-${randomUUID()}`);
  process.env.DATABASE_URL = "";
  process.env.POSTGRES_URL = "";
  process.env.VERCEL = "";
  delete process.env.BUFFON_ADMIN_PASSWORD;
  try {
    await init();
    assert.equal(await ensureBuffonAdmin(), false);
    process.env.BUFFON_ADMIN_PASSWORD = "PrimeraClaveAdmin2026!";
    const collision = randomUUID();
    await query(
      "INSERT INTO users(id,username,username_key,email,password,settings,created,consent) VALUES(?,?,?,?,?,?,?,?)",
      [
        collision,
        "buffon",
        "buffon",
        "collision@example.com",
        await bcrypt.hash("ClaveUsuario2026!", 4),
        JSON.stringify(defaultSettings()),
        new Date().toISOString(),
        "test",
      ],
    );
    await assert.rejects(ensureBuffonAdmin(), /identidad/);
    assert.equal(
      (await query("SELECT role FROM users WHERE id=?", [collision]))[0].role,
      "user",
    );
    await query("DELETE FROM users WHERE id=?", [collision]);
    assert.equal(await ensureBuffonAdmin(), true);
    const [created] = await query("SELECT * FROM users WHERE id=?", [buffonId]);
    assert.equal(created.role, "admin");
    assert.equal(created.email, buffonEmail);
    assert.notEqual(created.password, process.env.BUFFON_ADMIN_PASSWORD);
    await query("INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)", [
      "session",
      buffonId,
      new Date(Date.now() + 3600000).toISOString(),
    ]);
    await query("INSERT INTO resets(token,user_id,expires) VALUES(?,?,?)", [
      "reset",
      buffonId,
      new Date(Date.now() + 3600000).toISOString(),
    ]);
    process.env.BUFFON_ADMIN_PASSWORD = "SegundaClaveAdmin2026!";
    assert.equal(await ensureBuffonAdmin(), true);
    const [rotated] = await query("SELECT password FROM users WHERE id=?", [
      buffonId,
    ]);
    assert.equal(
      await bcrypt.compare("SegundaClaveAdmin2026!", rotated.password),
      true,
    );
    assert.equal(
      await bcrypt.compare("PrimeraClaveAdmin2026!", rotated.password),
      false,
    );
    assert.equal(
      (await query("SELECT * FROM sessions WHERE user_id=?", [buffonId]))
        .length,
      0,
    );
    assert.equal(
      (await query("SELECT * FROM resets WHERE user_id=?", [buffonId])).length,
      0,
    );
    delete process.env.BUFFON_ADMIN_PASSWORD;
    assert.equal(await ensureBuffonAdmin(), false);
  } finally {
    await closeDb();
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
