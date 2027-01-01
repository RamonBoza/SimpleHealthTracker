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

/** Use Drive's own viewer for individual files, never an arbitrary iframe URL. */
export function drivePreviewUrl(value: string): string | null {
  if (!photoUrlSchema.safeParse(value).success) return null;
  const url = new URL(value.trim());
  if (url.hostname.toLowerCase().replace(/\.$/, "") !== "drive.google.com")
    return null;
  const pathId = url.pathname.match(
    /^\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{1,256})(?:\/(?:view|preview|edit))?\/?$/,
  )?.[1];
  const queryId = /^\/(?:u\/\d+\/)?(?:open|uc)\/?$/.test(url.pathname)
    ? url.searchParams.get("id")
    : null;
  const id = pathId || queryId;
  if (!id || !/^[A-Za-z0-9_-]{1,256}$/.test(id)) return null;
  const preview = new URL(`https://drive.google.com/file/d/${id}/preview`);
  const resourceKey = url.searchParams.get("resourcekey");
  if (resourceKey) {
    if (!/^[A-Za-z0-9_-]{1,256}$/.test(resourceKey)) return null;
    preview.searchParams.set("resourcekey", resourceKey);
  }
  return preview.toString();
}

/** Raster images load directly; Drive files use its viewer; other shared pages remain links. */
export function photoPresentation(value: string): {
  preview: boolean;
  provider: string;
  embedUrl?: string;
} {
  const parsed = photoUrlSchema.safeParse(value);
  if (!parsed.success) return { preview: false, provider: "Enlace externo" };
  const url = new URL(parsed.data);
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const belongsTo = (domain: string) =>
    host === domain || host.endsWith("." + domain);
  if (belongsTo("photos.google.com") || belongsTo("photos.app.goo.gl"))
    return { preview: false, provider: "Google Photos" };
  if (belongsTo("drive.google.com"))
    return {
      preview: false,
      provider: "Google Drive",
      embedUrl: drivePreviewUrl(value) ?? undefined,
    };
  if (belongsTo("imgur.com")) return { preview: false, provider: "Imgur" };
  return {
    preview: /\.(?:jpe?g|png|webp|gif|avif)$/i.test(url.pathname),
    provider: host,
  };
}
