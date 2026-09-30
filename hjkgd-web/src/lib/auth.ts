import 'server-only';

import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb } from './db';

/**
 * Small, self-contained auth: scrypt password hashes in SQLite and a
 * stateless HMAC-signed session cookie. No external auth service.
 */

const COOKIE = 'hjkgd_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // two weeks

function secret(): string {
  return (
    process.env.HJKGD_SESSION_SECRET ||
    // Dev-only fallback so a fresh clone runs without configuration.
    'hjkgd-dev-secret-do-not-use-in-production'
  );
}

/* ---------- passwords -------------------------------------------------- */

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length);
  // Lengths match by construction, so timingSafeEqual is safe to call.
  return crypto.timingSafeEqual(expected, actual);
}

/* ---------- sessions --------------------------------------------------- */

function sign(payload: string): string {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

function encodeToken(userId: number, expiresAt: number): string {
  const payload = `${userId}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

function decodeToken(token: string): { userId: number } | null {
  const idx = token.lastIndexOf('.');
  if (idx < 0) return null;
  const payload = token.slice(0, idx);
  const mac = token.slice(idx + 1);

  const expectedMac = sign(payload);
  const a = Buffer.from(mac);
  const b = Buffer.from(expectedMac);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  const [rawId, rawExp] = payload.split('.');
  const userId = Number(rawId);
  const expiresAt = Number(rawExp);
  if (!Number.isInteger(userId) || !Number.isFinite(expiresAt)) return null;
  if (Date.now() > expiresAt) return null;
  return { userId };
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

export async function createSession(userId: number): Promise<void> {
  const expiresAt = Date.now() + MAX_AGE_SECONDS * 1000;
  const store = await cookies();
  store.set(COOKIE, encodeToken(userId, expiresAt), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

/** The signed-in admin, or null. Safe to call from any server component. */
export async function currentUser(): Promise<AdminUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const decoded = decodeToken(token);
  if (!decoded) return null;

  const row = getDb()
    .prepare('SELECT id, email, name, role FROM users WHERE id = ?')
    .get(decoded.userId) as AdminUser | undefined;
  return row ?? null;
}

/** Throws if not signed in. Use at the top of every admin action. */
export async function requireUser(): Promise<AdminUser> {
  const user = await currentUser();
  if (!user) throw new Error('UNAUTHORIZED');
  return user;
}

export function authenticate(email: string, password: string): AdminUser | null {
  const row = getDb()
    .prepare('SELECT id, email, name, role, password_hash FROM users WHERE email = ?')
    .get(email.trim().toLowerCase()) as
    | (AdminUser & { password_hash: string })
    | undefined;
  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}
