import 'server-only';

import { listMedia, listPages, listSections, listPosts } from './repo';
import { DIVISION_SLUGS, DIVISIONS } from '@/config/divisions';
import { pick } from './i18n';
import { pageUrl, sectionUrl, postUrl } from './urls';
import type { MediaOption, LinkOption } from '@/components/admin/FieldInput';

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
 * Sva odredista na koja se moze pokazati iz uredivaca.
 *
 * Postoji da urednik ne mora znati adrese napamet. Rucni upis i dalje radi —
 * polje se sprema kao obican tekst, pa vanjske adrese i stare vrijednosti
 * ostaju netaknute.
 */
export function linkOptions(): LinkOption[] {
  const out: LinkOption[] = [];

  for (const p of listPages()) {
    if (p.status !== 'published') continue;
    out.push({
      value: pageUrl(p.division, p.slug),
      label: pick(p.title, 'hr') || p.slug,
      group: 'Stranice',
    });
  }

  out.push({ value: '/hr/vijesti', label: 'Sve vijesti', group: 'Stranice' });

  for (const s of listSections()) {
    if (s.status !== 'published') continue;
    out.push({
      value: sectionUrl(s.slug),
      label: pick(s.name, 'hr') || s.slug,
      group: 'Sekcije',
    });
  }

  for (const p of listPosts({ status: 'published', limit: 60 })) {
    out.push({
      value: postUrl(p.slug),
      label: pick(p.title, 'hr') || p.slug,
      group: 'Objave',
    });
  }

  // PDF-ovi: popis dokumenata cesto pokazuje ravno na datoteku.
  for (const m of listMedia(500)) {
    if (m.mime !== 'application/pdf') continue;
    out.push({
      value: m.url,
      label: m.originalName || m.filename,
      group: 'Dokumenti',
    });
  }

  // Ista adresa dvaput u popisu zbunjuje, a i razbija odabir u <select>.
  const seen = new Set<string>();
  return out.filter((o) => (seen.has(o.value) ? false : (seen.add(o.value), true)));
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
