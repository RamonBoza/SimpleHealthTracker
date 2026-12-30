import { test, expect } from "@playwright/test";

test("fotos: CRUD por cuenta, enlaces originales y vista previa sin proxy con recuperación de errores", async ({
  page,
  browser,
}) => {
  const headers = { Origin: "http://127.0.0.1:3100" };
  const suffix = Date.now();
  const password = "ClaveFotos2027Pruebas!";
  expect(
    (
      await page.request.post("/api/register", {
        headers,
        data: {
          username: `Foto${suffix}`,
          email: `foto${suffix}@example.com`,
          password,
          consent: true,
        },
      })
    ).ok(),
  ).toBeTruthy();
  const user = await (await page.request.get("/api/me")).json();
  expect(
    (
      await page.request.put("/api/settings", {
        headers,
        data: { ...user.settings, challenge2027: { enabled: true, goals: [] } },
      })
    ).ok(),
  ).toBeTruthy();
  const imageHeaders: Record<string, string>[] = [];
  let googleRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("photos.app.goo.gl")) googleRequests++;
  });
  await page.route("https://images.example.com/**", async (route) => {
    imageHeaders.push(route.request().headers());
    if (route.request().url().includes("missing")) {
      await route.fulfill({ status: 404 });
      return;
    }
    await route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6AAAAAElFTkSuQmCC",
        "base64",
      ),
    });
  });
  let rejectNextSave = true;
  await page.route("**/api/photo-links", async (route) => {
    if (route.request().method() === "POST" && rejectNextSave) {
      rejectNextSave = false;
      await route.fulfill({
        status: 503,
        json: { error: "Error de guardado de prueba. Reintenta." },
      });
      return;
    }
    await route.continue();
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  const photos = page.getByRole("region", {
    name: "Fotos de evolución",
    exact: true,
  });
  await expect(photos.getByText("Aún no has añadido fotos.")).toBeVisible();
  await photos.getByRole("button", { name: "Añadir foto por enlace" }).click();
  const form = photos.getByRole("form", { name: "Registrar foto por enlace" });
  await form.getByLabel("Fecha de la foto").fill("2027-01-01");
  await form
    .getByLabel("Enlace de la foto o álbum")
    .fill("https://images.example.com/photo.png");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Diario", exact: true }).click();
  await expect(form).toBeVisible();
  await form
    .getByRole("button", { name: "Guardar enlace", exact: true })
    .click();
  await expect(photos.getByRole("alert")).toHaveText(
    "Error de guardado de prueba. Reintenta.",
  );
  await expect(form.getByLabel("Enlace de la foto o álbum")).toHaveValue(
    "https://images.example.com/photo.png",
  );
  await expect(
    photos.getByText("Enlace guardado.", { exact: true }),
  ).toHaveCount(0);
  await form
    .getByRole("button", { name: "Guardar enlace", exact: true })
    .click();
  await expect(form).toHaveCount(0);
  const image = photos.getByRole("img", {
    name: "Foto de evolución del 1 de enero de 2027",
  });
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(async () =>
      image.evaluate((node) => (node as HTMLImageElement).naturalWidth),
    )
    .toBe(1);
  await expect(image).toHaveAttribute(
    "src",
    "https://images.example.com/photo.png",
  );
  expect(imageHeaders.length).toBeGreaterThan(0);
  expect(imageHeaders[0].referer).toBeUndefined();
  const original = photos
    .getByRole("link", { name: "Abrir original", exact: true })
    .first();
  await expect(original).toHaveAttribute("rel", "noopener noreferrer");
  await expect(original).toHaveAttribute("target", "_blank");
  const stored = await (await page.request.get("/api/photo-links")).json();
  expect(stored).toHaveLength(1);
  expect(
    (
      await page.request.post("/api/photo-links", {
        headers,
        data: { date: "2027-01-01", url: stored[0].url },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await page.request.post("/api/photo-links", {
        headers,
        data: { date: "2027-01-02", url: "javascript:alert(1)" },
      })
    ).status(),
  ).toBe(400);
  await photos
    .getByRole("button", {
      name: "Editar enlace de la foto del 1 de enero de 2027",
    })
    .click();
  await form.getByLabel("Fecha de la foto").fill("2027-01-02");
  await form
    .getByRole("button", { name: "Guardar enlace", exact: true })
    .click();
  await expect(
    photos.getByRole("article", { name: "Foto del 2 de enero de 2027" }),
  ).toBeVisible();
  for (const [date, url] of [
    ["2027-01-03", "https://photos.app.goo.gl/example"],
    ["2027-01-04", "https://images.example.com/missing.png"],
  ]) {
    await photos
      .getByRole("button", { name: "Añadir foto por enlace" })
      .click();
    await form.getByLabel("Fecha de la foto").fill(date);
    await form.getByLabel("Enlace de la foto o álbum").fill(url);
    await form
      .getByRole("button", { name: "Guardar enlace", exact: true })
      .click();
    await expect(form).toHaveCount(0);
  }
  const google = photos.getByRole("article", {
    name: "Foto del 3 de enero de 2027",
  });
  await expect(google.getByRole("img")).toHaveCount(0);
  await expect(
    google.getByRole("link", { name: "Abrir original" }),
  ).toHaveAttribute("href", "https://photos.app.goo.gl/example");
  expect(googleRequests).toBe(0);
  const broken = photos.getByRole("article", {
    name: "Foto del 4 de enero de 2027",
  });
  await broken.scrollIntoViewIfNeeded();
  await expect(broken.getByText("Vista previa no disponible")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await photos.screenshot({ path: "test-results/photo-links-mobile.png" });
  await page.reload();
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  await expect(photos.getByRole("article")).toHaveCount(3);
  expect(await (await page.request.get("/api/days")).json()).toEqual({});
  const second = await browser.newContext();
  expect(
    (
      await second.request.get("http://127.0.0.1:3100/api/photo-links")
    ).status(),
  ).toBe(401);
  expect(
    (
      await second.request.post("http://127.0.0.1:3100/api/register", {
        headers,
        data: {
          username: `OtroFoto${suffix}`,
          email: `otro-foto${suffix}@example.com`,
          password,
          consent: true,
        },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    await (
      await second.request.get("http://127.0.0.1:3100/api/photo-links")
    ).json(),
  ).toEqual([]);
  expect(
    (
      await second.request.put(
        `http://127.0.0.1:3100/api/photo-links/${stored[0].id}`,
        {
          headers,
          data: { date: "2027-01-05", url: "https://example.com/other.png" },
        },
      )
    ).status(),
  ).toBe(404);
  expect(
    (
      await second.request.delete(
        `http://127.0.0.1:3100/api/photo-links/${stored[0].id}`,
        { headers, data: {} },
      )
    ).status(),
  ).toBe(404);
  await second.close();
  const admin = await browser.newContext();
  expect(
    (
      await admin.request.post("http://127.0.0.1:3100/api/login", {
        headers,
        data: { identity: "buffon", password: "SoloPruebasBuffon2026!" },
      })
    ).ok(),
  ).toBeTruthy();
  const inspection = await admin.request.post(
    "http://127.0.0.1:3100/api/admin",
    {
      headers,
      data: {
        action: "inspect",
        target: user.id,
        reason: "Comprobación de enlaces de fotos en cuenta de prueba",
      },
    },
  );
  expect(inspection.ok()).toBeTruthy();
  expect((await inspection.json()).photoLinks).toHaveLength(3);
  const audit = await (
    await admin.request.get("http://127.0.0.1:3100/api/admin/audit")
  ).json();
  expect(
    audit.some(
      (item: { action: string; target: string }) =>
        item.action === "inspect" && item.target === user.id,
    ),
  ).toBeTruthy();
  await admin.close();
  page.once("dialog", (dialog) => dialog.accept());
  await photos
    .getByRole("button", {
      name: "Eliminar enlace de la foto del 2 de enero de 2027",
    })
    .click();
  await expect(photos.getByRole("article")).toHaveCount(2);
  expect(
    (
      await page.request.delete("/api/account", {
        headers,
        data: { password, confirm: "ELIMINAR" },
      })
    ).ok(),
  ).toBeTruthy();
});
