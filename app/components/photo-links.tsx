"use client";

import { useEffect, useState } from "react";
import {
  Camera,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { localDate } from "@/lib/model";
import {
  photoInputSchema,
  photoLinkSchema,
  photoPresentation,
  type PhotoLink,
} from "@/lib/photo-links";

const dateText = (date: string) =>
  new Date(date + "T12:00:00Z").toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
const sorted = (photos: PhotoLink[]) =>
  [...photos].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
  );
async function request(
  path = "",
  method = "GET",
  data?: unknown,
  signal?: AbortSignal,
) {
  const response = await fetch("/api/photo-links" + path, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(data ?? {}),
    signal,
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "No se ha podido guardar el enlace.");
  return result;
}

function PhotoPreview({ photo }: { photo: PhotoLink }) {
  const [failed, setFailed] = useState(false);
  const presentation = photoPresentation(photo.url);
  return (
    <div className="photo-link-preview">
      {presentation.embedUrl && !failed ? (
        <iframe
          src={presentation.embedUrl}
          title={`Vista previa de Google Drive del ${dateText(photo.date)}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-popups"
          allowFullScreen
          onError={() => setFailed(true)}
        />
      ) : presentation.preview && !failed ? (
        <img
          src={photo.url}
          alt={`Foto de evolución del ${dateText(photo.date)}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="photo-link-placeholder">
          <Camera size={30} aria-hidden="true" />
          <strong>
            {failed ? "Vista previa no disponible" : presentation.provider}
          </strong>
          <p>
            {failed
              ? "Abre el original para comprobar el enlace o sus permisos."
              : presentation.provider === "Google Drive"
                ? "Para verla aquí, añade el enlace individual del archivo de Drive."
                : "Abre el original para ver la foto o el álbum en su servicio."}
          </p>
        </div>
      )}
    </div>
  );
}

export default function PhotoLinks({
  onPending,
}: {
  onPending: (pending: boolean) => void;
}) {
  const [photos, setPhotos] = useState<PhotoLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState<{ date: string; url: string } | null>(
    null,
  );
  const [initial, setInitial] = useState<typeof draft>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pending =
    busy ||
    (!!draft && (draft.date !== initial?.date || draft.url !== initial?.url));
  useEffect(() => {
    onPending(pending);
    return () => onPending(false);
  }, [pending, onPending]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    request("", "GET", undefined, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted)
          setPhotos(sorted(photoLinkSchema.array().parse(result)));
      })
      .catch((e) => {
        if (!controller.signal.aborted) setLoadError((e as Error).message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);

  function edit(photo?: PhotoLink) {
    const value = photo
      ? { date: photo.date, url: photo.url }
      : { date: localDate(), url: "" };
    setDraft(value);
    setInitial(value);
    setEditingId(photo?.id ?? null);
    setError("");
    setNotice("");
  }
  async function remove(photo: PhotoLink) {
    if (
      !confirm(
        `¿Eliminar el enlace de la foto del ${dateText(photo.date)}? La imagen original no se borrará.`,
      )
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request("/" + photo.id, "DELETE");
      setPhotos((current) => current.filter((item) => item.id !== photo.id));
      setNotice("Enlace eliminado. La foto original se conserva.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card photo-links" aria-label="Fotos de evolución">
      <div className="photo-links-heading">
        <div>
          <h2>
            <Camera size={21} aria-hidden="true" /> Fotos de evolución
          </h2>
          <p className="hint">
            Tus fotos por fecha, mediante enlaces. No subimos los archivos.
          </p>
        </div>
        <button
          type="button"
          className="secondary"
          disabled={busy || loading || !!draft || !!loadError}
          onClick={() => edit()}
        >
          <Plus size={16} /> Añadir foto por enlace
        </button>
      </div>
      <p className="hint">
        Los permisos se gestionan en el servicio externo. Un enlace público
        puede abrirse fuera de esta app. Al cargar una vista previa, tu
        navegador contacta con ese servicio.
      </p>
      {loading && <p role="status">Cargando enlaces…</p>}
      {loadError && (
        <div>
          <p className="error" role="alert">
            {loadError}
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => setRetry((value) => value + 1)}
          >
            Reintentar carga de fotos
          </button>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {draft && (
        <form
          className="photo-link-form"
          aria-label="Registrar foto por enlace"
          onSubmit={async (e) => {
            e.preventDefault();
            const parsed = photoInputSchema.safeParse(draft);
            if (!parsed.success) {
              setError(
                parsed.error.issues[0]?.message ??
                  "Revisa la fecha y el enlace.",
              );
              return;
            }
            setBusy(true);
            setError("");
            setNotice("");
            try {
              const saved = photoLinkSchema.parse(
                await request(
                  editingId ? "/" + editingId : "",
                  editingId ? "PUT" : "POST",
                  parsed.data,
                ),
              );
              setPhotos((current) =>
                sorted([
                  ...current.filter((item) => item.id !== saved.id),
                  saved,
                ]),
              );
              setDraft(null);
              setInitial(null);
              setEditingId(null);
              setNotice("Enlace guardado.");
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <h3>{editingId ? "Editar enlace" : "Añadir foto"}</h3>
          <fieldset disabled={busy}>
            <label>
              Fecha de la foto
              <input
                type="date"
                required
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              />
            </label>
            <label>
              Enlace de la foto o álbum
              <input
                type="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                required
                maxLength={2048}
                placeholder="https://…"
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
              />
            </label>
            <p className="hint">
              Los enlaces directos JPG, PNG, WebP, GIF o AVIF compatibles
              muestran una vista previa. Los archivos individuales de Drive se
              muestran con su visor. Google Photos, carpetas de Drive e Imgur se
              abren en el original.
            </p>
            <div className="challenge-actions">
              <button type="submit" className="primary">
                {busy ? "Guardando enlace…" : "Guardar enlace"}
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setDraft(null);
                  setInitial(null);
                  setEditingId(null);
                  setError("");
                }}
              >
                Cancelar
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {!loading && !loadError && !photos.length && (
        <p className="empty-small">Aún no has añadido fotos.</p>
      )}
      <div className="photo-links-grid">
        {photos.map((photo) => (
          <article
            className="photo-link-card"
            key={photo.id}
            aria-label={`Foto del ${dateText(photo.date)}`}
          >
            <PhotoPreview key={photo.id + photo.url} photo={photo} />
            <div className="photo-link-info">
              <h3>{dateText(photo.date)}</h3>
              <span className="hint">
                <Link2 size={13} aria-hidden="true" />{" "}
                {photoPresentation(photo.url).provider}
              </span>
              {photoPresentation(photo.url).embedUrl && (
                <p className="hint">
                  Si Drive solicita acceso, comprueba los permisos del archivo o
                  abre el original.
                </p>
              )}
              <div className="challenge-actions">
                <a
                  className="secondary"
                  href={photo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="no-referrer"
                >
                  <ExternalLink size={15} /> Abrir original
                </a>
                <button
                  type="button"
                  className="icon-button"
                  disabled={busy || !!draft}
                  aria-label={`Editar enlace de la foto del ${dateText(photo.date)}`}
                  onClick={() => edit(photo)}
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="icon-button danger"
                  disabled={busy || !!draft}
                  aria-label={`Eliminar enlace de la foto del ${dateText(photo.date)}`}
                  onClick={() => {
                    void remove(photo);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
