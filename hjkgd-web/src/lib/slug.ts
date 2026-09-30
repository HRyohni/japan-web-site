/** Croatian-aware slugifier: đ/ž/š/č/ć map to their ASCII pairs. */

const MAP: Record<string, string> = {
  č: 'c', ć: 'c', đ: 'd', š: 's', ž: 'z',
  Č: 'c', Ć: 'c', Đ: 'd', Š: 's', Ž: 'z',
  á: 'a', à: 'a', ä: 'a', â: 'a', é: 'e', è: 'e', ë: 'e', ê: 'e',
  í: 'i', ì: 'i', ï: 'i', î: 'i', ó: 'o', ò: 'o', ö: 'o', ô: 'o',
  ú: 'u', ù: 'u', ü: 'u', û: 'u', ñ: 'n', ç: 'c',
};

export function slugify(input: string): string {
  const mapped = Array.from(input.trim())
    .map((ch) => MAP[ch] ?? ch)
    .join('');

  const base = mapped
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  // Japanese-only titles slugify to nothing; give them a stable stand-in.
  return base || `objava-${Date.now().toString(36)}`;
}

/** Append -2, -3 ... until `taken` no longer contains the slug. */
export function uniqueSlug(base: string, taken: (slug: string) => boolean): string {
  if (!taken(base)) return base;
  let n = 2;
  while (taken(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
