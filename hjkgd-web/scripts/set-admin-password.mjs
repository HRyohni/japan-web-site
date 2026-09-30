/**
 * Postavlja lozinku administratora na vrijednost iz HJKGD_ADMIN_PASSWORD.
 *
 *   npm run admin:password
 *
 * Treba kad je baza prenesena s drugog mjesta, pa je seed preskocen i
 * korisnik u njoj nosi staru lozinku. Namjerno se NE pokrece pri svakom
 * deployu — inace bi pregazio lozinku koju je urednik promijenio u CMS-u.
 */
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = process.env.HJKGD_DATA_DIR
  ? path.resolve(process.env.HJKGD_DATA_DIR)
  : path.join(ROOT, 'data');

const email = (process.env.HJKGD_ADMIN_EMAIL || 'admin@hjkgd.hr').toLowerCase();
const password = process.env.HJKGD_ADMIN_PASSWORD;

if (!password) {
  console.error('Greska: HJKGD_ADMIN_PASSWORD nije postavljen.');
  process.exit(1);
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

const db = new DatabaseSync(path.join(DATA_DIR, 'hjkgd.db'));
const existing = db.prepare('SELECT id FROM users ORDER BY id LIMIT 1').get();

if (existing) {
  db.prepare('UPDATE users SET email = ?, password_hash = ? WHERE id = ?').run(
    email,
    hashPassword(password),
    existing.id,
  );
  console.log(`azuriran postojeci korisnik (id ${existing.id})`);
} else {
  db.prepare(
    "INSERT INTO users (email, password_hash, name, role) VALUES (?,?,'Urednik','admin')",
  ).run(email, hashPassword(password));
  console.log('stvoren novi korisnik');
}

// Ne vjeruj na rijec — provjeri da nova lozinka doista prolazi.
const row = db.prepare('SELECT email, password_hash FROM users WHERE email = ?').get(email);
const [, saltHex, keyHex] = String(row.password_hash).split('$');
const expected = Buffer.from(keyHex, 'hex');
const ok = crypto.timingSafeEqual(
  expected,
  crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length),
);

console.log(`${row.email}: ${ok ? 'lozinka radi' : 'PROVJERA NIJE PROSLA'}`);
process.exit(ok ? 0 : 1);
