import bcrypt from "bcryptjs";
import { query } from "./db";
import { defaultSettings } from "./model";

export const buffonId = "f1eabb38-9de1-4ac0-a7dc-3e8c51d503da";
export const buffonEmail = "buffon@simplehealthtracker.invalid";
export const isBuffonIdentity = (identity: string) =>
  ["buffon", buffonEmail].includes(identity.trim().toLowerCase());

// Never promote an existing account based on its public username or email.
export async function ensureBuffonAdmin() {
  const secret = process.env.BUFFON_ADMIN_PASSWORD;
  if (!secret) return false;
  if (secret.length < 12 || Buffer.byteLength(secret, "utf8") > 72)
    throw new Error(
      "BUFFON_ADMIN_PASSWORD debe tener al menos 12 caracteres y como máximo 72 bytes.",
    );
  let [user] = await query("SELECT * FROM users WHERE id=?", [buffonId]);
  if (!user) {
    await query(
      "INSERT INTO users(id,username,username_key,email,password,settings,created,consent,role) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING",
      [
        buffonId,
        "buffon",
        "buffon",
        buffonEmail,
        await bcrypt.hash(secret, 12),
        JSON.stringify(defaultSettings()),
        new Date().toISOString(),
        "health-v1:managed-admin",
        "admin",
      ],
    );
    [user] = await query("SELECT * FROM users WHERE id=?", [buffonId]);
  }
  if (
    !user ||
    user.role !== "admin" ||
    user.username_key !== "buffon" ||
    user.email !== buffonEmail
  )
    throw new Error(
      "No se puede crear buffon: la identidad está ocupada o no corresponde al administrador configurado.",
    );
  if (!(await bcrypt.compare(secret, user.password))) {
    const updated = await query(
      "UPDATE users SET password=? WHERE id=? AND password=? RETURNING id",
      [await bcrypt.hash(secret, 12), buffonId, user.password],
    );
    if (updated.length) {
      await query("DELETE FROM sessions WHERE user_id=?", [buffonId]);
      await query("DELETE FROM resets WHERE user_id=?", [buffonId]);
    }
  }
  return true;
}
