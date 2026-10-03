import 'server-only';

import { getDb, json, stringify, nowIso } from './db';
import type { I18nText } from '@/blocks/types';
import type { BlockInstance } from '@/blocks/types';

/**
 * Data access. Every localised text column comes back parsed into an
 * `I18nText` object, so callers only ever deal with plain objects.
 */

export type Status = 'draft' | 'published';

export interface Media {
  id: number;
  filename: string;
  originalName: string;
  mime: string;
  size: number;
  alt: I18nText;
  url: string;
  createdAt: string;
}

export interface Post {
  id: number;
  slug: string;
  division: string;
  category: string;
  status: Status;
  publishedAt: string | null;
  coverId: number | null;
  cover: Media | null;
  title: I18nText;
  excerpt: I18nText;
  body: I18nText;
  tags: string[];
  sourceUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface Page {
  id: number;
  slug: string;
  division: string;
  status: Status;
  title: I18nText;
  blocks: BlockInstance[];
  seo: I18nText;
  navOrder: number;
  /** Stoji li stranica u glavnom izborniku. */
  inNav: boolean;
  updatedAt: string;
}

export interface Section {
  id: number;
  slug: string;
  division: string;
  name: I18nText;
  lead: string;
  leadRole: I18nText;
  body: I18nText;
  orderIndex: number;
  status: Status;
}

export interface Publication {
  id: number;
  year: number | null;
  title: I18nText;
  fileUrl: string;
  note: I18nText;
  orderIndex: number;
  status: Status;
}

export interface LinkItem {
  id: number;
  group: string;
  title: I18nText;
  url: string;
  address: string;
  phone: string;
  fax: string;
  email: string;
  orderIndex: number;
}

/* ---------- row mappers ------------------------------------------------ */

type Row = Record<string, unknown>;

export function mediaUrl(filename: string): string {
  return `/api/media/${encodeURIComponent(filename)}`;
}

function toMedia(r: Row): Media {
  const filename = String(r.filename);
  return {
    id: Number(r.id),
    filename,
    originalName: String(r.original_name ?? ''),
    mime: String(r.mime ?? ''),
    size: Number(r.size ?? 0),
    alt: json<I18nText>(r.alt, {}),
    url: mediaUrl(filename),
    createdAt: String(r.created_at ?? ''),
  };
}

function toPost(r: Row): Post {
  return {
    id: Number(r.id),
    slug: String(r.slug),
    division: String(r.division),
    category: String(r.category),
    status: String(r.status) as Status,
    publishedAt: r.published_at ? String(r.published_at) : null,
    coverId: r.cover_id == null ? null : Number(r.cover_id),
    cover:
      r.cover_filename == null
        ? null
        : toMedia({
            id: r.cover_id,
            filename: r.cover_filename,
            original_name: r.cover_original_name,
            mime: r.cover_mime,
            size: 0,
            alt: r.cover_alt,
            created_at: '',
          }),
    title: json<I18nText>(r.title, {}),
    excerpt: json<I18nText>(r.excerpt, {}),
    body: json<I18nText>(r.body, {}),
    tags: json<string[]>(r.tags, []),
    sourceUrl: String(r.source_url ?? ''),
    createdAt: String(r.created_at ?? ''),
    updatedAt: String(r.updated_at ?? ''),
  };
}

function toPage(r: Row): Page {
  return {
    id: Number(r.id),
    slug: String(r.slug),
    division: String(r.division),
    status: String(r.status) as Status,
    title: json<I18nText>(r.title, {}),
    blocks: json<BlockInstance[]>(r.blocks, []),
    seo: json<I18nText>(r.seo, {}),
    navOrder: Number(r.nav_order ?? 0),
    // Stupac je dodan naknadno; stariji redci ga nemaju, pa je zadano "da".
    inNav: r.in_nav == null ? true : Number(r.in_nav) !== 0,
    updatedAt: String(r.updated_at ?? ''),
  };
}

function toSection(r: Row): Section {
  return {
    id: Number(r.id),
    slug: String(r.slug),
    division: String(r.division),
    name: json<I18nText>(r.name, {}),
    lead: String(r.lead ?? ''),
    leadRole: json<I18nText>(r.lead_role, {}),
    body: json<I18nText>(r.body, {}),
    orderIndex: Number(r.order_index ?? 0),
    status: String(r.status) as Status,
  };
}

function toPublication(r: Row): Publication {
  return {
    id: Number(r.id),
    year: r.year == null ? null : Number(r.year),
    title: json<I18nText>(r.title, {}),
    fileUrl: String(r.file_url ?? ''),
    note: json<I18nText>(r.note, {}),
    orderIndex: Number(r.order_index ?? 0),
    status: String(r.status) as Status,
  };
}

function toLink(r: Row): LinkItem {
  return {
    id: Number(r.id),
    group: String(r.group_name ?? 'general'),
    title: json<I18nText>(r.title, {}),
    url: String(r.url ?? ''),
    address: String(r.address ?? ''),
    phone: String(r.phone ?? ''),
    fax: String(r.fax ?? ''),
    email: String(r.email ?? ''),
    orderIndex: Number(r.order_index ?? 0),
  };
}

/* ---------- posts ------------------------------------------------------ */

const POST_SELECT = `
  SELECT p.*,
         m.filename      AS cover_filename,
         m.original_name AS cover_original_name,
         m.mime          AS cover_mime,
         m.alt           AS cover_alt
    FROM posts p
    LEFT JOIN media m ON m.id = p.cover_id
`;

export interface PostQuery {
  division?: string;
  category?: string;
  status?: Status;
  limit?: number;
  offset?: number;
}

export function listPosts(q: PostQuery = {}): Post[] {
  const where: string[] = [];
  const params: unknown[] = [];

  if (q.division) {
    // 'both' posts surface in either division.
    where.push("(p.division = ? OR p.division = 'both')");
    params.push(q.division);
  }
  if (q.category) {
    where.push('p.category = ?');
    params.push(q.category);
  }
  if (q.status) {
    where.push('p.status = ?');
    params.push(q.status);
  }

  const sql = `${POST_SELECT}
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY COALESCE(p.published_at, p.created_at) DESC, p.id DESC
    ${q.limit ? 'LIMIT ?' : ''} ${q.limit && q.offset ? 'OFFSET ?' : ''}`;

  if (q.limit) params.push(q.limit);
  if (q.limit && q.offset) params.push(q.offset);

  return getDb()
    .prepare(sql)
    .all(...(params as never[]))
    .map((r) => toPost(r as Row));
}

export function countPosts(q: PostQuery = {}): number {
  const where: string[] = [];
  const params: unknown[] = [];
  if (q.division) {
    where.push("(division = ? OR division = 'both')");
    params.push(q.division);
  }
  if (q.status) {
    where.push('status = ?');
    params.push(q.status);
  }
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) AS n FROM posts ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`,
    )
    .get(...(params as never[])) as { n: number };
  return Number(row?.n ?? 0);
}

export function getPostBySlug(slug: string): Post | null {
  const row = getDb().prepare(`${POST_SELECT} WHERE p.slug = ?`).get(slug) as Row | undefined;
  return row ? toPost(row) : null;
}

export function getPost(id: number): Post | null {
  const row = getDb().prepare(`${POST_SELECT} WHERE p.id = ?`).get(id) as Row | undefined;
  return row ? toPost(row) : null;
}

export interface PostInput {
  slug: string;
  division: string;
  category: string;
  status: Status;
  publishedAt: string | null;
  coverId: number | null;
  title: I18nText;
  excerpt: I18nText;
  body: I18nText;
  tags: string[];
  sourceUrl?: string;
}

export function createPost(input: PostInput): number {
  const r = getDb()
    .prepare(
      `INSERT INTO posts
        (slug, division, category, status, published_at, cover_id, title, excerpt, body, tags, source_url, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      input.slug,
      input.division,
      input.category,
      input.status,
      input.publishedAt,
      input.coverId,
      stringify(input.title),
      stringify(input.excerpt),
      stringify(input.body),
      stringify(input.tags),
      input.sourceUrl ?? '',
      nowIso(),
      nowIso(),
    );
  return Number(r.lastInsertRowid);
}

export function updatePost(id: number, input: PostInput): void {
  getDb()
    .prepare(
      `UPDATE posts SET
         slug = ?, division = ?, category = ?, status = ?, published_at = ?,
         cover_id = ?, title = ?, excerpt = ?, body = ?, tags = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(
      input.slug,
      input.division,
      input.category,
      input.status,
      input.publishedAt,
      input.coverId,
      stringify(input.title),
      stringify(input.excerpt),
      stringify(input.body),
      stringify(input.tags),
      nowIso(),
      id,
    );
}

export function deletePost(id: number): void {
  getDb().prepare('DELETE FROM posts WHERE id = ?').run(id);
}

export function postSlugTaken(slug: string, exceptId?: number): boolean {
  const row = getDb()
    .prepare('SELECT id FROM posts WHERE slug = ?')
    .get(slug) as { id: number } | undefined;
  if (!row) return false;
  return exceptId == null || row.id !== exceptId;
}

/* ---------- pages ------------------------------------------------------ */

export function listPages(division?: string): Page[] {
  const sql = division
    ? 'SELECT * FROM pages WHERE division = ? ORDER BY nav_order, slug'
    : 'SELECT * FROM pages ORDER BY division, nav_order, slug';
  const rows = division
    ? getDb().prepare(sql).all(division)
    : getDb().prepare(sql).all();
  return rows.map((r) => toPage(r as Row));
}

export function getPage(division: string, slug: string): Page | null {
  const row = getDb()
    .prepare('SELECT * FROM pages WHERE division = ? AND slug = ?')
    .get(division, slug) as Row | undefined;
  return row ? toPage(row) : null;
}

export function getPageById(id: number): Page | null {
  const row = getDb().prepare('SELECT * FROM pages WHERE id = ?').get(id) as Row | undefined;
  return row ? toPage(row) : null;
}

export interface PageInput {
  slug: string;
  division: string;
  status: Status;
  title: I18nText;
  blocks: BlockInstance[];
  seo: I18nText;
  navOrder: number;
  inNav: boolean;
}

export function createPage(input: PageInput): number {
  const r = getDb()
    .prepare(
      `INSERT INTO pages (slug, division, status, title, blocks, seo, nav_order, in_nav, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      input.slug,
      input.division,
      input.status,
      stringify(input.title),
      stringify(input.blocks),
      stringify(input.seo),
      input.navOrder,
      input.inNav ? 1 : 0,
      nowIso(),
      nowIso(),
    );
  return Number(r.lastInsertRowid);
}

export function updatePage(id: number, input: PageInput): void {
  getDb()
    .prepare(
      `UPDATE pages SET slug = ?, division = ?, status = ?, title = ?, blocks = ?, seo = ?,
         nav_order = ?, in_nav = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(
      input.slug,
      input.division,
      input.status,
      stringify(input.title),
      stringify(input.blocks),
      stringify(input.seo),
      input.navOrder,
      input.inNav ? 1 : 0,
      nowIso(),
      id,
    );
}

/** Sljedece slobodno mjesto u izborniku, da nova stranica padne na kraj. */
export function nextNavOrder(): number {
  const row = getDb()
    .prepare("SELECT MAX(nav_order) AS m FROM pages WHERE division = 'site'")
    .get() as { m: number | null } | undefined;
  return Math.max(40, (row?.m ?? 0) + 1);
}

/**
 * Zajednicke stranice koje stoje u glavnom izborniku.
 *
 * Naslovnica ("index") i kontakt se preskacu: naslovnica je logotip, a kontakt
 * je zaseban gumb, pa bi se u izborniku pojavili dvaput.
 */
export function navPages(): Page[] {
  return getDb()
    .prepare(
      `SELECT * FROM pages
        WHERE division = 'site' AND status = 'published'
          AND in_nav = 1 AND slug NOT IN ('index', 'kontakt')
        ORDER BY nav_order, slug`,
    )
    .all()
    .map((r) => toPage(r as Row));
}

export function deletePage(id: number): void {
  getDb().prepare('DELETE FROM pages WHERE id = ?').run(id);
}

/** Upsert by (division, slug) - used by the seeder so it stays idempotent. */
export function upsertPage(input: PageInput): number {
  const existing = getPage(input.division, input.slug);
  if (existing) {
    updatePage(existing.id, input);
    return existing.id;
  }
  return createPage(input);
}

/* ---------- sections --------------------------------------------------- */

export function listSections(division?: string): Section[] {
  const rows = division
    ? getDb()
        .prepare('SELECT * FROM sections WHERE division = ? ORDER BY order_index, id')
        .all(division)
    : getDb().prepare('SELECT * FROM sections ORDER BY division, order_index, id').all();
  return rows.map((r) => toSection(r as Row));
}

export function getSection(slug: string): Section | null {
  const row = getDb().prepare('SELECT * FROM sections WHERE slug = ?').get(slug) as
    | Row
    | undefined;
  return row ? toSection(row) : null;
}

export function upsertSection(s: Omit<Section, 'id'>): void {
  getDb()
    .prepare(
      `INSERT INTO sections (slug, division, name, lead, lead_role, body, order_index, status)
       VALUES (?,?,?,?,?,?,?,?)
       ON CONFLICT(slug) DO UPDATE SET
         division = excluded.division, name = excluded.name, lead = excluded.lead,
         lead_role = excluded.lead_role, body = excluded.body,
         order_index = excluded.order_index, status = excluded.status`,
    )
    .run(
      s.slug,
      s.division,
      stringify(s.name),
      s.lead,
      stringify(s.leadRole),
      stringify(s.body),
      s.orderIndex,
      s.status,
    );
}

export function updateSectionById(id: number, s: Omit<Section, 'id' | 'slug'>): void {
  getDb()
    .prepare(
      `UPDATE sections SET division = ?, name = ?, lead = ?, lead_role = ?, body = ?, order_index = ?, status = ?
       WHERE id = ?`,
    )
    .run(
      s.division,
      stringify(s.name),
      s.lead,
      stringify(s.leadRole),
      stringify(s.body),
      s.orderIndex,
      s.status,
      id,
    );
}

export function getSectionById(id: number): Section | null {
  const row = getDb().prepare('SELECT * FROM sections WHERE id = ?').get(id) as Row | undefined;
  return row ? toSection(row) : null;
}

export function createSection(s: Omit<Section, 'id'>): number {
  const r = getDb()
    .prepare(
      `INSERT INTO sections (slug, division, name, lead, lead_role, body, order_index, status)
       VALUES (?,?,?,?,?,?,?,?)`,
    )
    .run(
      s.slug,
      s.division,
      stringify(s.name),
      s.lead,
      stringify(s.leadRole),
      stringify(s.body),
      s.orderIndex,
      s.status,
    );
  return Number(r.lastInsertRowid);
}

export function deleteSection(id: number): void {
  getDb().prepare('DELETE FROM sections WHERE id = ?').run(id);
}

/** Slug is the section's public address, so it has to stay unique. */
export function sectionSlugTaken(slug: string, exceptId?: number): boolean {
  const row = getDb().prepare('SELECT id FROM sections WHERE slug = ?').get(slug) as
    | { id: number }
    | undefined;
  if (!row) return false;
  return exceptId == null || row.id !== exceptId;
}

/** Next free order index, so a new section lands at the end of its domain. */
export function nextSectionOrder(division: string): number {
  const row = getDb()
    .prepare('SELECT MAX(order_index) AS m FROM sections WHERE division = ?')
    .get(division) as { m: number | null } | undefined;
  return (row?.m ?? 0) + 1;
}

/* ---------- publications ---------------------------------------------- */

export function listPublications(limit?: number): Publication[] {
  const sql = `SELECT * FROM publications WHERE status = 'published'
               ORDER BY order_index, year DESC, id DESC ${limit ? 'LIMIT ?' : ''}`;
  const rows = limit ? getDb().prepare(sql).all(limit) : getDb().prepare(sql).all();
  return rows.map((r) => toPublication(r as Row));
}

export function listAllPublications(): Publication[] {
  return getDb()
    .prepare('SELECT * FROM publications ORDER BY order_index, year DESC, id DESC')
    .all()
    .map((r) => toPublication(r as Row));
}

export function upsertPublication(p: Omit<Publication, 'id'> & { id?: number }): void {
  if (p.id) {
    getDb()
      .prepare(
        `UPDATE publications SET year = ?, title = ?, file_url = ?, note = ?, order_index = ?, status = ? WHERE id = ?`,
      )
      .run(
        p.year,
        stringify(p.title),
        p.fileUrl,
        stringify(p.note),
        p.orderIndex,
        p.status,
        p.id,
      );
    return;
  }
  getDb()
    .prepare(
      `INSERT INTO publications (year, title, file_url, note, order_index, status) VALUES (?,?,?,?,?,?)`,
    )
    .run(p.year, stringify(p.title), p.fileUrl, stringify(p.note), p.orderIndex, p.status);
}

export function deletePublication(id: number): void {
  getDb().prepare('DELETE FROM publications WHERE id = ?').run(id);
}

/* ---------- links ------------------------------------------------------ */

export function listLinks(group?: string): LinkItem[] {
  const rows = group
    ? getDb()
        .prepare('SELECT * FROM links WHERE group_name = ? ORDER BY order_index, id')
        .all(group)
    : getDb().prepare('SELECT * FROM links ORDER BY order_index, id').all();
  return rows.map((r) => toLink(r as Row));
}

export function upsertLink(l: Omit<LinkItem, 'id'> & { id?: number }): void {
  if (l.id) {
    getDb()
      .prepare(
        `UPDATE links SET group_name = ?, title = ?, url = ?, address = ?, phone = ?, fax = ?, email = ?, order_index = ?
         WHERE id = ?`,
      )
      .run(
        l.group,
        stringify(l.title),
        l.url,
        l.address,
        l.phone,
        l.fax,
        l.email,
        l.orderIndex,
        l.id,
      );
    return;
  }
  getDb()
    .prepare(
      `INSERT INTO links (group_name, title, url, address, phone, fax, email, order_index)
       VALUES (?,?,?,?,?,?,?,?)`,
    )
    .run(l.group, stringify(l.title), l.url, l.address, l.phone, l.fax, l.email, l.orderIndex);
}

export function deleteLink(id: number): void {
  getDb().prepare('DELETE FROM links WHERE id = ?').run(id);
}

/* ---------- media ------------------------------------------------------ */

export function listMedia(limit = 500): Media[] {
  return getDb()
    .prepare('SELECT * FROM media ORDER BY created_at DESC, id DESC LIMIT ?')
    .all(limit)
    .map((r) => toMedia(r as Row));
}

export function getMedia(id: number): Media | null {
  const row = getDb().prepare('SELECT * FROM media WHERE id = ?').get(id) as Row | undefined;
  return row ? toMedia(row) : null;
}

export function getMediaByFilename(filename: string): Media | null {
  const row = getDb().prepare('SELECT * FROM media WHERE filename = ?').get(filename) as
    | Row
    | undefined;
  return row ? toMedia(row) : null;
}

export function createMedia(m: {
  filename: string;
  originalName: string;
  mime: string;
  size: number;
  alt?: I18nText;
}): number {
  const r = getDb()
    .prepare(
      `INSERT INTO media (filename, original_name, mime, size, alt, created_at)
       VALUES (?,?,?,?,?,?)
       ON CONFLICT(filename) DO UPDATE SET original_name = excluded.original_name`,
    )
    .run(m.filename, m.originalName, m.mime, m.size, stringify(m.alt ?? {}), nowIso());
  if (Number(r.changes) > 0 && Number(r.lastInsertRowid) > 0) {
    return Number(r.lastInsertRowid);
  }
  return getMediaByFilename(m.filename)?.id ?? 0;
}

export function deleteMedia(id: number): void {
  getDb().prepare('DELETE FROM media WHERE id = ?').run(id);
}

/* ---------- settings --------------------------------------------------- */

export function getSetting<T>(key: string, fallback: T): T {
  const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row ? json<T>(row.value, fallback) : fallback;
}

export function setSetting(key: string, value: unknown): void {
  getDb()
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run(key, stringify(value));
}

/* ---------- users ------------------------------------------------------ */

export function countUsers(): number {
  const row = getDb().prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
  return Number(row?.n ?? 0);
}

export function createUser(u: {
  email: string;
  passwordHash: string;
  name: string;
  role?: string;
}): number {
  const r = getDb()
    .prepare(
      `INSERT INTO users (email, password_hash, name, role) VALUES (?,?,?,?)
       ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, name = excluded.name`,
    )
    .run(u.email.toLowerCase(), u.passwordHash, u.name, u.role ?? 'admin');
  return Number(r.lastInsertRowid);
}
