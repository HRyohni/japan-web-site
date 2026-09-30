import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { listMedia } from '@/lib/repo';
import { uploadMediaAction, deleteMediaAction } from '../actions';

export const dynamic = 'force-dynamic';

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default async function MediaLibrary({
  searchParams,
}: {
  searchParams: Promise<{ uploaded?: string; deleted?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { uploaded, deleted } = await searchParams;
  const media = listMedia(500);

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Medijateka</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Slike i PDF-ovi. Datoteke se spremaju u <code>data/uploads</code>.
        </p>
      </header>

      {uploaded ? (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">
          Datoteke su dodane.
        </p>
      ) : null}
      {deleted ? (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">
          Datoteka je obrisana.
        </p>
      ) : null}

      <form
        action={uploadMediaAction}
        className="mb-8 rounded-xl border border-dashed border-[var(--line)] bg-white p-6"
      >
        <label className="field-label mb-2 block" htmlFor="files">
          Dodaj datoteke
        </label>
        <input
          id="files"
          name="files"
          type="file"
          multiple
          accept="image/*,application/pdf"
          className="block w-full text-sm"
        />
        <p className="mt-2 text-xs text-[var(--ink-muted)]">
          JPG, PNG, GIF, WebP, AVIF, SVG ili PDF. Najviše 12 MB po datoteci.
        </p>
        <button
          type="submit"
          className="mt-4 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-white"
        >
          Prenesi
        </button>
      </form>

      {media.length === 0 ? (
        <p className="text-sm text-[var(--ink-muted)]">Medijateka je prazna.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((m) => (
            <figure
              key={m.id}
              className="overflow-hidden rounded-xl border border-[var(--line)] bg-white"
            >
              {m.mime.startsWith('image/') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-[var(--bg-alt)] text-sm font-bold text-[var(--ink-muted)]">
                  PDF
                </div>
              )}
              <figcaption className="p-3">
                <p className="truncate text-xs font-bold" title={m.originalName}>
                  {m.originalName || m.filename}
                </p>
                <p className="mt-0.5 text-[0.7rem] text-[var(--ink-muted)]">
                  {humanSize(m.size)}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[0.7rem] font-bold text-[var(--accent)]"
                  >
                    Otvori
                  </a>
                  <form action={deleteMediaAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className="text-[0.7rem] font-bold text-red-600">
                      Obriši
                    </button>
                  </form>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
