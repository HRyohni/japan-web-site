import 'server-only';

import { listMedia } from './repo';
import { DIVISION_SLUGS, DIVISIONS } from '@/config/divisions';
import { pick } from './i18n';
import type { MediaOption } from '@/components/admin/FieldInput';

/** Media list shaped for the admin pickers. */
export function mediaOptions(): MediaOption[] {
  return listMedia(500).map((m) => ({
    id: m.id,
    url: m.url,
    name: m.originalName || m.filename,
    isImage: m.mime.startsWith('image/'),
  }));
}

/**
 * Where a page or post can live. "site" is the shared area - the home page,
 * about, contact, bulletins - which belongs to neither domain.
 */
export function divisionOptions() {
  return [
    { slug: 'site', name: 'Cijela stranica (zajedničko)' },
    ...DIVISION_SLUGS.map((slug) => ({
      slug,
      name: pick(DIVISIONS[slug].fullName, 'hr'),
    })),
  ];
}

/** ISO timestamp -> the yyyy-mm-dd a date input expects. */
export function toDateInput(iso: string | null): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? new Date().toISOString().slice(0, 10)
    : d.toISOString().slice(0, 10);
}
