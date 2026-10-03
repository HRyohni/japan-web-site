'use server';

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { UPLOAD_DIR } from '@/lib/db';
import { authenticate, createSession, destroySession, requireUser } from '@/lib/auth';
import { slugify, uniqueSlug } from '@/lib/slug';
import type { BlockInstance, I18nText } from '@/blocks/types';
import {
  createMedia,
  createPage,
  createPost,
  deleteLink,
  deleteMedia,
  deletePage,
  deletePost,
  deletePublication,
  getMedia,
  postSlugTaken,
  setSetting,
  updatePage,
  updatePost,
  updateSectionById,
  nextNavOrder,
  createSection,
  deleteSection,
  sectionSlugTaken,
  nextSectionOrder,
  upsertLink,
  upsertPublication,
  type Status,
} from '@/lib/repo';

/* ---------- helpers ---------------------------------------------------- */

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === 'string' ? v : '';
}

function int(fd: FormData, key: string, fallback = 0): number {
  const n = Number(str(fd, key));
  return Number.isFinite(n) ? n : fallback;
}

/** Read hr/en/ja variants of one field posted as `name.hr`, `name.en`, ... */
function i18n(fd: FormData, key: string): I18nText {
  const out: I18nText = {};
  for (const l of ['hr', 'en', 'ja'] as const) {
    const v = str(fd, `${key}.${l}`).trim();
    if (v) out[l] = v;
  }
  return out;
}

function status(fd: FormData, key = 'status'): Status {
  return str(fd, key) === 'published' ? 'published' : 'draft';
}

function parseJson<T>(raw: string, fallback: T): T {
  try {
    const v = JSON.parse(raw);
    return v == null ? fallback : (v as T);
  } catch {
    return fallback;
  }
}

/* ---------- auth ------------------------------------------------------- */

export async function loginAction(_prev: unknown, fd: FormData) {
  const email = str(fd, 'email');
  const password = str(fd, 'password');
  if (!email || !password) return { error: 'Unesite e-mail i lozinku.' };

  const user = authenticate(email, password);
  if (!user) return { error: 'Neispravan e-mail ili lozinka.' };

  await createSession(user.id);
  redirect('/admin');
}

export async function logoutAction() {
  await destroySession();
  redirect('/admin/login');
}

/* ---------- posts ------------------------------------------------------ */

export async function savePostAction(fd: FormData) {
  await requireUser();

  const id = int(fd, 'id', 0);
  const title = i18n(fd, 'title');
  const requested = str(fd, 'slug').trim();
  const base = slugify(requested || title.hr || title.en || title.ja || 'objava');
  const slug = uniqueSlug(base, (s) => postSlugTaken(s, id || undefined));

  const publishedRaw = str(fd, 'publishedAt').trim();
  const coverId = int(fd, 'coverId', 0);

  const input = {
    slug,
    division: str(fd, 'division') || 'kulturno',
    category: str(fd, 'category') || 'vijesti',
    status: status(fd),
    publishedAt: publishedRaw ? new Date(publishedRaw).toISOString() : new Date().toISOString(),
    coverId: coverId > 0 ? coverId : null,
    title,
    excerpt: i18n(fd, 'excerpt'),
    body: i18n(fd, 'body'),
    tags: str(fd, 'tags')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    sourceUrl: str(fd, 'sourceUrl'),
  };

  if (id) updatePost(id, input);
  else createPost(input);

  revalidatePath('/admin/posts');
  revalidatePath('/', 'layout');
  redirect('/admin/posts?saved=1');
}

export async function deletePostAction(fd: FormData) {
  await requireUser();
  deletePost(int(fd, 'id'));
  revalidatePath('/admin/posts');
  revalidatePath('/', 'layout');
  redirect('/admin/posts?deleted=1');
}

/* ---------- pages ------------------------------------------------------ */

export async function savePageAction(fd: FormData) {
  await requireUser();

  const id = int(fd, 'id', 0);
  const title = i18n(fd, 'title');
  const slug = slugify(str(fd, 'slug').trim() || title.hr || 'stranica');

  const division = str(fd, 'division') || 'kulturno';

  const input = {
    slug,
    division,
    status: status(fd),
    title,
    blocks: parseJson<BlockInstance[]>(str(fd, 'blocks'), []),
    seo: i18n(fd, 'seo'),
    // Nova stranica ide na kraj izbornika, da ne preskoci postojece stavke.
    navOrder: int(fd, 'navOrder', 0) || (id ? 0 : nextNavOrder()),
    inNav: str(fd, 'inNav') === 'on',
  };

  if (id) updatePage(id, input);
  else createPage(input);

  revalidatePath('/admin/pages');
  revalidatePath('/', 'layout');
  redirect('/admin/pages?saved=1');
}

export async function deletePageAction(fd: FormData) {
  await requireUser();
  deletePage(int(fd, 'id'));
  revalidatePath('/admin/pages');
  revalidatePath('/', 'layout');
  redirect('/admin/pages?deleted=1');
}

/* ---------- sections --------------------------------------------------- */

export async function saveSectionAction(fd: FormData) {
  await requireUser();

  const id = int(fd, 'id', 0);
  const name = i18n(fd, 'name');
  const division = str(fd, 'division') || 'kulturno';

  const fields = {
    division,
    name,
    lead: str(fd, 'lead'),
    leadRole: i18n(fd, 'leadRole'),
    body: i18n(fd, 'body'),
    orderIndex: int(fd, 'orderIndex', 0),
    status: status(fd),
  };

  if (id) {
    updateSectionById(id, fields);
  } else {
    // Slug je javna adresa sekcije, pa mora biti jedinstven.
    const base = slugify(str(fd, 'slug').trim() || name.hr || name.en || 'sekcija');
    const slug = uniqueSlug(base, (s) => sectionSlugTaken(s));
    createSection({
      ...fields,
      slug,
      orderIndex: fields.orderIndex || nextSectionOrder(division),
    });
  }

  revalidatePath('/admin/sekcije');
  revalidatePath('/', 'layout');
  redirect('/admin/sekcije?saved=1');
}

export async function deleteSectionAction(fd: FormData) {
  await requireUser();
  deleteSection(int(fd, 'id'));
  revalidatePath('/admin/sekcije');
  revalidatePath('/', 'layout');
  redirect('/admin/sekcije?deleted=1');
}

/* ---------- publications ----------------------------------------------- */

export async function savePublicationAction(fd: FormData) {
  await requireUser();
  const id = int(fd, 'id', 0);
  upsertPublication({
    id: id || undefined,
    year: int(fd, 'year', 0) || null,
    title: i18n(fd, 'title'),
    fileUrl: str(fd, 'fileUrl'),
    note: i18n(fd, 'note'),
    orderIndex: int(fd, 'orderIndex', 0),
    status: status(fd),
  });
  revalidatePath('/admin/publikacije');
  revalidatePath('/', 'layout');
  redirect('/admin/publikacije?saved=1');
}

export async function deletePublicationAction(fd: FormData) {
  await requireUser();
  deletePublication(int(fd, 'id'));
  revalidatePath('/admin/publikacije');
  revalidatePath('/', 'layout');
  redirect('/admin/publikacije?deleted=1');
}

/* ---------- links ------------------------------------------------------ */

export async function saveLinkAction(fd: FormData) {
  await requireUser();
  const id = int(fd, 'id', 0);
  upsertLink({
    id: id || undefined,
    group: str(fd, 'group') || 'general',
    title: i18n(fd, 'title'),
    url: str(fd, 'url'),
    address: str(fd, 'address'),
    phone: str(fd, 'phone'),
    fax: str(fd, 'fax'),
    email: str(fd, 'email'),
    orderIndex: int(fd, 'orderIndex', 0),
  });
  revalidatePath('/admin/linkovi');
  revalidatePath('/', 'layout');
  redirect('/admin/linkovi?saved=1');
}

export async function deleteLinkAction(fd: FormData) {
  await requireUser();
  deleteLink(int(fd, 'id'));
  revalidatePath('/admin/linkovi');
  revalidatePath('/', 'layout');
  redirect('/admin/linkovi?deleted=1');
}

/* ---------- settings --------------------------------------------------- */

export async function saveSettingsAction(fd: FormData) {
  await requireUser();
  setSetting('contact', {
    name: str(fd, 'name'),
    address: str(fd, 'address'),
    email: str(fd, 'email'),
    phone: str(fd, 'phone'),
    oib: str(fd, 'oib'),
    iban: str(fd, 'iban'),
  });
  setSetting('society', { founded: str(fd, 'founded') });
  revalidatePath('/', 'layout');
  redirect('/admin/postavke?saved=1');
}

/* ---------- media ------------------------------------------------------ */

const ALLOWED = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/svg+xml',
  'application/pdf',
]);

const EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};

const MAX_BYTES = 12 * 1024 * 1024;

/** Upload one or more files into data/uploads and register them in `media`. */
export async function uploadMediaAction(fd: FormData) {
  await requireUser();

  const files = fd.getAll('files').filter((f): f is File => f instanceof File);
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  for (const file of files) {
    if (!file.size || file.size > MAX_BYTES) continue;
    if (!ALLOWED.has(file.type)) continue;

    const ext = EXT[file.type] ?? path.extname(file.name).toLowerCase();
    const stem = slugify(path.basename(file.name, path.extname(file.name))).slice(0, 48);
    const filename = `${stem || 'datoteka'}-${crypto.randomBytes(4).toString('hex')}${ext}`;

    const buf = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), buf);

    createMedia({
      filename,
      originalName: file.name,
      mime: file.type,
      size: file.size,
    });
  }

  revalidatePath('/admin/media');
  redirect('/admin/media?uploaded=1');
}

export async function deleteMediaAction(fd: FormData) {
  await requireUser();
  const id = int(fd, 'id');
  const m = getMedia(id);
  if (m) {
    const full = path.join(UPLOAD_DIR, path.basename(m.filename));
    if (full.startsWith(UPLOAD_DIR) && fs.existsSync(full)) fs.unlinkSync(full);
    deleteMedia(id);
  }
  revalidatePath('/admin/media');
  redirect('/admin/media?deleted=1');
}
