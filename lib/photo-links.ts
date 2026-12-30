import { z } from "zod";
import { dateSchema } from "./model";

export const photoUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase().replace(/\.$/, "");
      return (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        !url.port &&
        host.includes(".") &&
        !host.startsWith("[") &&
        !/^[\d.]+$/.test(host) &&
        !["localhost", "local", "internal", "localhost.localdomain"].some(
          (suffix) => host === suffix || host.endsWith("." + suffix),
        )
      );
    } catch {
      return false;
    }
  }, "Introduce un enlace HTTPS de un servicio público, sin usuario ni contraseña en la URL.");

export const photoInputSchema = z.object({
  date: dateSchema,
  url: photoUrlSchema,
});
export const photoLinkSchema = photoInputSchema.extend({ id: z.uuid() });
export type PhotoLink = z.infer<typeof photoLinkSchema>;

/** Only direct raster image links are embedded. Shared pages remain ordinary links. */
export function photoPresentation(value: string) {
  const parsed = photoUrlSchema.safeParse(value);
  if (!parsed.success) return { preview: false, provider: "Enlace externo" };
  const url = new URL(parsed.data);
  const host = url.hostname.toLowerCase();
  const belongsTo = (domain: string) =>
    host === domain || host.endsWith("." + domain);
  if (belongsTo("photos.google.com") || belongsTo("photos.app.goo.gl"))
    return { preview: false, provider: "Google Photos" };
  if (belongsTo("drive.google.com"))
    return { preview: false, provider: "Google Drive" };
  if (belongsTo("imgur.com")) return { preview: false, provider: "Imgur" };
  return {
    preview: /\.(?:jpe?g|png|webp|gif|avif)$/i.test(url.pathname),
    provider: host,
  };
}
