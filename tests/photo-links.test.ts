import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  photoInputSchema,
  photoPresentation,
  photoUrlSchema,
} from "../lib/photo-links";
import { schemaStatements } from "../lib/schema";

test("fotos: enlaces HTTPS públicos, fechas reales y rechazo de esquemas/locales/credenciales", () => {
  assert.equal(
    photoInputSchema.parse({
      date: "2024-02-29",
      url: " https://images.example.com/photo.jpg?token=abc ",
    }).url,
    "https://images.example.com/photo.jpg?token=abc",
  );
  assert.equal(
    photoInputSchema.safeParse({
      date: "2027-02-29",
      url: "https://example.com/photo.jpg",
    }).success,
    false,
  );
  for (const url of [
    "javascript:alert(1)",
    "data:image/png;base64,abc",
    "file:///photo.jpg",
    "http://example.com/photo.jpg",
    "https://user:password@example.com/photo.jpg",
    "https://127.0.0.1/photo.jpg",
    "https://2130706433/photo.jpg",
    "https://[::1]/photo.jpg",
    "https://localhost./photo.jpg",
    "https://box.local/photo.jpg",
    "https://example.com:8443/photo.jpg",
    "<img src=x onerror=alert(1)>",
  ]) {
    assert.equal(photoUrlSchema.safeParse(url).success, false, url);
  }
});

test("fotos: solo enlaces directos raster generan vista previa; no se convierten álbumes ni HTML", () => {
  assert.equal(
    photoPresentation("https://images.example.com/image.JPG?token=abc").preview,
    true,
  );
  for (const url of [
    "https://photos.app.goo.gl/shared",
    "https://photos.google.com/share/album",
    "https://drive.google.com/file/d/example/view",
    "https://drive.google.com/drive/folders/example",
    "https://imgur.com/gallery/example",
    "https://i.imgur.com/example.jpg",
    "https://example.com/page.html",
    "https://example.com/vector.svg",
  ]) {
    assert.equal(photoPresentation(url).preview, false, url);
  }
  assert.equal(
    photoPresentation("https://drive.google.com/file/d/example/view").provider,
    "Google Drive",
  );
  assert.equal(
    photoPresentation("https://photos.app.goo.gl/shared").provider,
    "Google Photos",
  );
  assert.equal(
    photoPresentation("https://drive.google.com.example.com/photo.jpg")
      .provider,
    "drive.google.com.example.com",
  );
});

test("fotos: esquema idempotente y borrado en cascada de todos los enlaces al eliminar cuenta", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA foreign_keys=ON");
    for (let i = 0; i < 2; i++)
      for (const sql of schemaStatements) db.exec(sql);
    const userId = randomUUID();
    db.prepare(
      "INSERT INTO users(id,username,username_key,email,password,settings,created,consent) VALUES(?,?,?,?,?,?,?,?)",
    ).run(
      userId,
      "Photo",
      "photo",
      "photo@example.com",
      "test-only",
      "{}",
      "2027-01-01",
      "test",
    );
    db.prepare(
      "INSERT INTO photo_links(id,user_id,date,url) VALUES(?,?,?,?)",
    ).run(randomUUID(), userId, "2027-01-01", "https://example.com/photo.png");
    assert.equal(
      db.prepare("SELECT COUNT(*) AS count FROM photo_links").get()?.count,
      1,
    );
    db.prepare("DELETE FROM users WHERE id=?").run(userId);
    assert.equal(
      db.prepare("SELECT COUNT(*) AS count FROM photo_links").get()?.count,
      0,
    );
    assert.deepEqual(
      db
        .prepare("PRAGMA table_info(photo_links)")
        .all()
        .map((row) => row.name),
      ["id", "user_id", "date", "url"],
    );
  } finally {
    db.close();
  }
});
