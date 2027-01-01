import { test, expect } from "@playwright/test";

test("Drive: enlaces existentes muestran visor, conservan permisos y original, móvil y edición", async ({
  page,
}) => {
  const headers = { Origin: "http://127.0.0.1:3100" };
  const suffix = Date.now();
  expect(
    (
      await page.request.post("/api/register", {
        headers,
        data: {
          username: `Drive${suffix}`,
          email: `drive${suffix}@example.com`,
          password: "ClaveDrive2027Pruebas!",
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
  const original =
    "https://drive.google.com/file/d/test-file/view?resourcekey=0-key&usp=sharing";
  for (const [date, url] of [
    ["2027-01-01", original],
    ["2027-01-02", "https://drive.google.com/open?id=private-file"],
    ["2027-01-03", "https://drive.google.com/drive/folders/example"],
  ]) {
    expect(
      (
        await page.request.post("/api/photo-links", {
          headers,
          data: { date, url },
        })
      ).ok(),
    ).toBeTruthy();
  }
  const requests: { url: string; referer?: string }[] = [];
  await page.route("https://drive.google.com/**", async (route) => {
    requests.push({
      url: route.request().url(),
      referer: route.request().headers().referer,
    });
    await route.fulfill({
      contentType: "text/html",
      body: route.request().url().includes("private-file")
        ? "<html lang='es'><body>Necesitas acceso al archivo</body></html>"
        : "<html lang='es'><body>Visor Drive de prueba</body></html>",
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  const photos = page.getByRole("region", {
    name: "Fotos de evolución",
    exact: true,
  });
  const card = photos.getByRole("article", {
    name: "Foto del 1 de enero de 2027",
  });
  const frame = card.locator("iframe");
  await frame.scrollIntoViewIfNeeded();
  await expect(frame).toHaveAttribute(
    "src",
    "https://drive.google.com/file/d/test-file/preview?resourcekey=0-key",
  );
  await expect(frame).toHaveAttribute(
    "sandbox",
    "allow-scripts allow-same-origin allow-popups",
  );
  await expect(frame).toHaveAttribute("referrerpolicy", "no-referrer");
  await expect(
    card.frameLocator("iframe").getByText("Visor Drive de prueba"),
  ).toBeVisible();
  await expect(
    card.getByRole("link", { name: "Abrir original" }),
  ).toHaveAttribute("href", original);
  expect(
    requests.find((request) => request.url.includes("test-file"))?.referer,
  ).toBeUndefined();
  const privateCard = photos.getByRole("article", {
    name: "Foto del 2 de enero de 2027",
  });
  await privateCard.locator("iframe").scrollIntoViewIfNeeded();
  await expect(
    privateCard.frameLocator("iframe").getByText("Necesitas acceso al archivo"),
  ).toBeVisible();
  await expect(
    privateCard.getByRole("link", { name: "Abrir original" }),
  ).toBeVisible();
  await expect(
    privateCard.getByText(
      "Si Drive solicita acceso, comprueba los permisos del archivo o abre el original.",
    ),
  ).toBeVisible();
  const folder = photos.getByRole("article", {
    name: "Foto del 3 de enero de 2027",
  });
  await expect(folder.locator("iframe")).toHaveCount(0);
  await expect(
    folder.getByText(
      "Para verla aquí, añade el enlace individual del archivo de Drive.",
    ),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await frame.scrollIntoViewIfNeeded();
  const bounds = await frame.boundingBox();
  expect(bounds!.width).toBeGreaterThan(200);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await card.screenshot({ path: "test-results/drive-photo-mobile.png" });
  await card
    .getByRole("button", {
      name: "Editar enlace de la foto del 1 de enero de 2027",
    })
    .click();
  const form = photos.getByRole("form", { name: "Registrar foto por enlace" });
  await form
    .getByLabel("Enlace de la foto o álbum")
    .fill("https://drive.google.com/file/d/updated-file/view");
  await form
    .getByRole("button", { name: "Guardar enlace", exact: true })
    .click();
  await expect(form).toHaveCount(0);
  await expect(frame).toHaveAttribute(
    "src",
    "https://drive.google.com/file/d/updated-file/preview",
  );
  await page.reload();
  await page.getByRole("button", { name: "Reto 2027", exact: true }).click();
  await expect(frame).toHaveAttribute(
    "src",
    "https://drive.google.com/file/d/updated-file/preview",
  );
  expect(
    await (await page.request.get("/api/photo-links")).json(),
  ).toHaveLength(3);
});
