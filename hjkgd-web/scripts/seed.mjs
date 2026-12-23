/**
 * Seeds the CMS with the content recovered from the old hjkgd.hr site.
 *
 *   npm run seed                  fill an empty database; refuses to touch one
 *                                 that already has content
 *   npm run seed -- --overwrite   put the original content back over an existing
 *                                 database. Edits made in the CMS are lost.
 *   npm run reset                 delete the database first, then seed
 *
 * The last two save a copy of the database next to it before changing anything.
 *
 * Bulletins and photographs are copied out of ../hjkgd_scrape/files when that
 * folder is present, so the new site hosts them itself instead of hot-linking
 * the old server.
 */

import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Mora pratiti src/lib/db.ts: u produkciji podaci zive izvan projekta.
const DATA_DIR = process.env.HJKGD_DATA_DIR
  ? path.resolve(process.env.HJKGD_DATA_DIR)
  : path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'hjkgd.db');
const SCRAPE_DIR = path.resolve(ROOT, '..', 'hjkgd_scrape', 'files');

const RESET = process.argv.includes('--reset');
const OVERWRITE = process.argv.includes('--overwrite');

/** Tables an editor fills through the CMS. Any row in them is worth protecting. */
const CONTENT_TABLES = ['posts', 'pages', 'sections', 'publications', 'links', 'settings', 'media'];

function hasContent(conn) {
  return CONTENT_TABLES.some(
    (t) =>
      conn.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t) &&
      conn.prepare(`SELECT 1 FROM ${t} LIMIT 1`).get(),
  );
}

if (fs.existsSync(DB_PATH)) {
  const existing = new DatabaseSync(DB_PATH);
  if (hasContent(existing)) {
    if (!RESET && !OVERWRITE) {
      existing.close();
      console.error(`Baza već ima sadržaj, ništa nije promijenjeno: ${DB_PATH}

  npm run seed -- --overwrite   vrati početni sadržaj preko postojećeg
  npm run reset                 obriši bazu i napuni je ispočetka

Oboje briše izmjene napravljene u CMS-u (prije toga se sprema kopija baze).
Za samu lozinku: npm run admin:password`);
      process.exit(1);
    }
    // VACUUM INTO also captures what is still in the WAL; a file copy would not.
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backup = path.join(DATA_DIR, `hjkgd-prije-seeda-${stamp}.db`);
    existing.prepare('VACUUM INTO ?').run(backup);
    console.log(`· kopija postojeće baze: ${backup}`);
  }
  existing.close();
}

if (RESET && fs.existsSync(DB_PATH)) {
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const p = DB_PATH + suffix;
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  console.log('· obrisana postojeća baza');
}

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// All or nothing: if anything below throws, the database stays as it was.
db.exec('BEGIN IMMEDIATE;');

/* ---------- schema (mirrors src/lib/db.ts) ----------------------------- */

db.exec(`
CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'editor', created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT NOT NULL UNIQUE,
  original_name TEXT NOT NULL DEFAULT '', mime TEXT NOT NULL DEFAULT '',
  size INTEGER NOT NULL DEFAULT 0, alt TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE,
  division TEXT NOT NULL DEFAULT 'kulturno', category TEXT NOT NULL DEFAULT 'vijesti',
  status TEXT NOT NULL DEFAULT 'draft', published_at TEXT,
  cover_id INTEGER REFERENCES media(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT '{}', excerpt TEXT NOT NULL DEFAULT '{}',
  body TEXT NOT NULL DEFAULT '{}', tags TEXT NOT NULL DEFAULT '[]',
  source_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS posts_division_idx ON posts(division, status, published_at DESC);
CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL,
  division TEXT NOT NULL DEFAULT 'kulturno', status TEXT NOT NULL DEFAULT 'draft',
  title TEXT NOT NULL DEFAULT '{}', blocks TEXT NOT NULL DEFAULT '[]',
  seo TEXT NOT NULL DEFAULT '{}', nav_order INTEGER NOT NULL DEFAULT 0,
  in_nav INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(division, slug));
CREATE TABLE IF NOT EXISTS sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE,
  division TEXT NOT NULL DEFAULT 'kulturno', name TEXT NOT NULL DEFAULT '{}',
  lead TEXT NOT NULL DEFAULT '', lead_role TEXT NOT NULL DEFAULT '{}',
  body TEXT NOT NULL DEFAULT '{}', order_index INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published');
CREATE TABLE IF NOT EXISTS publications (
  id INTEGER PRIMARY KEY AUTOINCREMENT, year INTEGER, title TEXT NOT NULL DEFAULT '{}',
  file_url TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '{}',
  order_index INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'published');
CREATE TABLE IF NOT EXISTS links (
  id INTEGER PRIMARY KEY AUTOINCREMENT, group_name TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL DEFAULT '{}', url TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
  fax TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '{}');
`);
// Shema gore vec sadrzi sve iz obje migracije, pa ih oznaci primijenjenima.
for (const m of ['001_init', '002_pages_in_nav']) {
  db.prepare('INSERT OR IGNORE INTO _migrations (id) VALUES (?)').run(m);
}

const J = (v) => JSON.stringify(v ?? null);
const now = () => new Date().toISOString();
const iso = (d) => new Date(d + 'T12:00:00Z').toISOString();

/* ---------- admin user -------------------------------------------------- */

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

const adminEmail = (process.env.HJKGD_ADMIN_EMAIL || 'admin@hjkgd.hr').toLowerCase();
const adminPassword = process.env.HJKGD_ADMIN_PASSWORD || 'hjkgd2026';

// An existing account is left alone; changing its password is the job of
// `npm run admin:password`.
const userExists = Boolean(db.prepare('SELECT 1 FROM users LIMIT 1').get());
if (!userExists) {
  db.prepare(
    "INSERT INTO users (email, password_hash, name, role) VALUES (?,?,?,'admin')",
  ).run(adminEmail, hashPassword(adminPassword), 'Urednik');
}

/* ---------- media: copy files out of the scrape ------------------------- */

const MIME = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

/** filename in the scrape -> media id in the new database */
const mediaByName = new Map();

/**
 * The name a scraped file is stored under: lowercased, punctuation flattened. Must stay
 * identical to the `dest` importMedia() writes, since that is the media.filename the
 * lookups further down match on.
 */
const storedName = (name) => name.toLowerCase().replace(/[^a-z0-9.\-_]/g, '-');

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function importMedia() {
  const files = walk(SCRAPE_DIR);
  if (!files.length) {
    console.log('· hjkgd_scrape/files nije nađen — preskačem uvoz datoteka');
    return;
  }

  let imported = 0;
  for (const full of files) {
    const ext = path.extname(full).toLowerCase();
    const mime = MIME[ext];
    if (!mime) continue; // skip css/js/xls

    const base = path.basename(full);
    // Deterministic destination name so re-running the seed does not duplicate.
    const dest = storedName(base);
    const destPath = path.join(UPLOAD_DIR, dest);

    if (!fs.existsSync(destPath)) fs.copyFileSync(full, destPath);
    const size = fs.statSync(destPath).size;

    db.prepare(
      `INSERT INTO media (filename, original_name, mime, size, alt, created_at)
       VALUES (?,?,?,?,?,?)
       ON CONFLICT(filename) DO UPDATE SET size = excluded.size`,
    ).run(dest, base, mime, size, J({}), now());

    const row = db.prepare('SELECT id FROM media WHERE filename = ?').get(dest);
    mediaByName.set(base.toLowerCase(), { id: row.id, url: `/api/media/${dest}` });
    imported++;
  }
  console.log(`· uvezeno ${imported} datoteka u medijateku`);
}

importMedia();

/**
 * Both lookups answer from the media TABLE when the scrape map is empty.
 *
 * importMedia() returns early on any machine without hjkgd_scrape/, and the server is
 * exactly that. Without the fallback a re-seed there wiped the bulletins — the
 * publications are rebuilt from scratch on every run, and mediaUrl() handing back ''
 * made every one of them skip. Media rows are upserted and never dropped, so the files
 * imported by the first run are still the right answer.
 */
const mediaRow = (name) =>
  db.prepare('SELECT id, filename FROM media WHERE filename = ?').get(storedName(name));

const mediaUrl = (name) => {
  const fromScrape = mediaByName.get(name.toLowerCase())?.url;
  if (fromScrape) return fromScrape;
  const row = mediaRow(name);
  return row ? `/api/media/${row.filename}` : '';
};

const mediaId = (name) => mediaByName.get(name.toLowerCase())?.id ?? mediaRow(name)?.id ?? null;

/** One specific file, by name — imageNamed('nadajapan_04.jpg'). */
const imageNamed = mediaId;

/**
 * First image whose filename contains any of the given fragments.
 *
 * Falls back to the media table for the same reason imageNamed() does, and it matters
 * more here: the server carries no hjkgd_scrape/, so mediaByName is empty there and
 * every keyword-chosen picture used to resolve to null — the pictures would quietly
 * drop off the pages they illustrate on the first re-seed after a deploy.
 *
 * ORDER BY id reproduces the map's own order, since ids are handed out in the order
 * importMedia() walked the scrape.
 */
function findImage(...fragments) {
  for (const frag of fragments) {
    for (const [name, m] of mediaByName) {
      if (name.includes(frag.toLowerCase()) && !name.endsWith('.pdf')) return m.id;
    }
  }
  for (const frag of fragments) {
    const row = db
      .prepare(
        `SELECT id FROM media
          WHERE filename LIKE ? AND filename NOT LIKE '%.pdf'
          ORDER BY id LIMIT 1`,
      )
      .get(`%${frag.toLowerCase()}%`);
    if (row) return row.id;
  }
  return null;
}

/* ---------- settings ---------------------------------------------------- */

const setSetting = (key, value) =>
  db
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?,?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run(key, J(value));

setSetting('contact', {
  name: 'Hrvatsko-japansko kulturno i gospodarsko društvo',
  address: 'Joze Martinovića 11, 10000 Zagreb, Hrvatska',
  email: 'hjkgd.udruga@gmail.com',
  phone: '',
  oib: '42485065883',
  iban: 'HR9823600001103305706',
});
setSetting('society', { founded: '2001' });

/* ---------- sections ---------------------------------------------------- */

const SECTIONS = [
  {
    slug: 'kulturno-umjetnicka',
    division: 'kulturno',
    name: { hr: 'Kulturno-umjetnička sekcija', en: 'Culture & Art', ja: '文化芸術部会' },
    lead: 'Zdravka Slišković',
    leadRole: { hr: 'voditeljica knjižnice „Voltino”', en: 'head of the "Voltino" library' },
    order: 1,
    body: {
      hr: `Sekcija sudjeluje u pripremi izložbi i kulturnih događanja koja predstavljaju japanske umjetnike u Hrvatskoj te promiče kulturnu suradnju dviju zemalja. Okvire za rad sekcije postavila je njezina prva voditeljica, gospođa Zvjezdana Vlahović-Fujimura.

Kulturno-umjetnička sekcija povezuje rad ostalih sekcija kroz skupne i samostalne izložbe, javne nastupe i predavanja, i time aktivnosti pojedinih sekcija čini dostupnima javnosti. Organizira prigodne akcije, izrađuje pozivnice i obavještava medije o događanjima Društva.

U Hrvatskoj nam je želja da prigodne akcije budu prikazane paralelno — japanskim i hrvatskim pristupom. Dobar je primjer izložba jaslica na tradicionalan hrvatski način uz izložbu jaslica u origami tehnici, održana uoči Božića 2002. u knjižnici „Voltino” u suradnji s Origami sekcijom.

## Neke od dosadašnjih akcija

- **Dani japanske kulture u Karlovcu** (20.–21. ožujka 2003.) — izložba, predavanje, radionica origamija i večer haiku poezije u Gradskoj knjižnici
- **Japanska večer** u Kulturnom centru, Centar Kaptol, 25. studenoga 2003., uz gostujuće izvođače, etno-umjetnicu Dunju Knebl i profesora Vladimira Devidéa
- **Kakizome** — prvo pisanje kaligrafije u godini, siječanj 2004., knjižnica „Tin Ujević” u Zagrebu`,
      en: `The section prepares exhibitions and cultural events presenting Japanese artists in Croatia, and promotes cultural cooperation between the two countries. Its working framework was set by its first head, Mrs Zvjezdana Vlahović-Fujimura.

It connects the work of the other sections through joint and solo exhibitions, public performances and lectures, making their activities accessible to the public.`,
    },
  },
  {
    slug: 'origami',
    division: 'kulturno',
    name: { hr: 'Origami sekcija', en: 'Origami', ja: '折り紙部会' },
    lead: 'Dragutin Gerić',
    leadRole: {
      hr: 'dipl. ing. elektrotehnike, član svjetskih udruga za origami',
      en: 'member of international origami associations',
    },
    order: 2,
    body: {
      hr: `Jedna od najaktivnijih sekcija Društva. Članovi održavaju tjedne radionice na kojima razmjenjuju iskustva i razvijaju tradicionalno umijeće slaganja papira. Voditelj sekcije ujedno je i autor knjiga o origamiju.

U suradnji s Kulturno-umjetničkom sekcijom pripremljene su „origami-jaslice” za Božić 2002., izložene u knjižnici „Voltino” u Zagrebu. Sekcija je aktivno sudjelovala i u „Danima japanske kulture” 2003. u Karlovcu, gdje je održala radionicu za djecu u Gradskoj knjižnici.

Sekcija kontinuirano organizira tečajeve origamija u školama i održava suradnju s origamistima u Japanu.

Iz ove je sekcije pokrenut i projekt **„Tisuću ždralova iz Hrvatske za Hirošimu”**, u povodu 60. obljetnice pada atomske bombe na Hirošimu.`,
      en: `One of the society's most active sections. Members hold weekly workshops developing the traditional art of paper folding; the section head is also the author of books on origami.

The project "A Thousand Cranes from Croatia for Hiroshima" began in this section, marking the 60th anniversary of the atomic bombing of Hiroshima.`,
    },
  },
  {
    slug: 'znanstvena',
    division: 'gospodarsko',
    name: { hr: 'Znanstvena sekcija', en: 'Science', ja: '学術部会' },
    lead: 'dr. sc. Stjepan Lugomer',
    leadRole: {
      hr: 'znanstveni savjetnik, Institut „Ruđer Bošković”',
      en: 'senior researcher, Ruđer Bošković Institute',
    },
    order: 1,
    body: {
      hr: `Osnovni je cilj sekcije prikupljanje i objedinjavanje informacija o kontaktima Hrvatske i Japana u različitim područjima prirodnih i društvenih znanosti te promicanje znanstvene suradnje.

## Ciljevi

- Razmjena studenata
- Razmjena studenata poslijediplomskog studija i specijalizanata
- Razmjena znanstvenika
- Razmjena pozvanih predavača i gostujućih profesora

Sekcija predstavlja i promiče svaki pojedinačni i zajednički doprinos hrvatsko-japanskoj suradnji kroz zajedničke projekte, objavljivanje znanstvenih radova te nastupe na međunarodnim konferencijama.

## Temelji rada

Na poziv Japanske agencije za promicanje znanosti (JSPS), dr. Lugomer je kao gostujući profesor boravio u Japanu od 22. travnja do 20. lipnja 2002., gdje je prikazao rezultate postignute u Republici Hrvatskoj. Njegova otkrića u interakcijama lasera i materije potvrdila su dotad samo teorijske spoznaje, a metode i rezultate objavio je u nizu znanstvenih članaka i u knjizi *Laser-Matter Interactions: Surface Self-organization* (Profil Int., Zagreb, 2001.).

Metodu laserskog generiranja vrtložnih filamenata i njihovu analizu dr. Lugomer je prikazao na pozvanim seminarima i predavanjima u istraživačkim centrima i na sveučilištima u Japanu — Kyushu, Hiroshima, Shinshu, Osaka, Tokyo i Kyoto.

Sekcija je otvorena za nove članove i njihove ideje.`,
      en: `The section gathers and consolidates information on contacts between Croatia and Japan across the natural and social sciences, and promotes scientific cooperation: exchanges of students, postgraduates, researchers and invited lecturers.`,
    },
  },
  {
    slug: 'gospodarska',
    division: 'gospodarsko',
    name: { hr: 'Gospodarska sekcija', en: 'Economy', ja: '経済部会' },
    lead: 'Božidar Husinec',
    leadRole: { hr: 'voditelj sekcije', en: 'section head' },
    order: 0,
    body: {
      hr: `Gospodarska sekcija okuplja članove koji rade na povezivanju hrvatskih i japanskih tvrtki i institucija. Kroz sekciju su tekle suradnje s japanskim tvrtkama koje posluju u Hrvatskoj, među njima i one koje su podržale projekt japanskog vrta na zagrebačkom Bundeku.

Sekcija je otvorena za tvrtke, poduzetnike i pojedince zainteresirane za tržišta obiju zemalja.`,
      en: `The economic section brings together members working to connect Croatian and Japanese companies and institutions, including partnerships with Japanese firms operating in Croatia.`,
    },
  },
  {
    slug: 'sportska',
    division: 'kulturno',
    name: { hr: 'Sportska sekcija', en: 'Sports', ja: 'スポーツ部会' },
    lead: 'Nenad Vertovšek',
    leadRole: { hr: 'voditelj sekcije', en: 'section head' },
    order: 3,
    body: {
      hr: `Sportska sekcija prati i potiče sportske veze Hrvatske i Japana — od borilačkih vještina do velikih natjecanja. Društvo je sudjelovalo u promociji Olimpijskih i Paraolimpijskih igara u Tokiju, u suradnji s legendama hrvatskog sporta.

Voditelj sekcije ustupio je i vlastitu zbirku čestitaka i maraka iz Japana za izložbene potrebe Društva.`,
      en: `The sports section follows and encourages sporting ties between Croatia and Japan, from martial arts to major competitions, including the promotion of the Tokyo Olympic and Paralympic Games.`,
    },
  },
  {
    slug: 'planinarska',
    division: 'kulturno',
    name: { hr: 'Planinarska sekcija', en: 'Hiking', ja: '山岳部会' },
    lead: 'Dragica Jedvaj',
    leadRole: {
      hr: 'dipl. ing. farmacije, planinarski vodič',
      en: 'pharmacist and mountain guide',
    },
    order: 4,
    body: {
      hr: `Neposredan povod za osnivanje sekcije bio je izlet članova Društva na Sjeverni Velebit u lipnju 2003. Izletnici su se upoznali s ljepotama Nacionalnog parka Sjeverni Velebit i Premužićeve staze. Među planinarima bili su i uvaženi gosti — njegova ekscelencija Kaname Ikeda, veleposlanik Japana u Hrvatskoj, s kćerkom Yunko, gospodin Yoshinori Kamase te gosti iz Veleposlanstva Japana.

## Planovi

Sekcija organizira planinarsko-turističke izlete čiji je cilj predstaviti ljepote i znamenitosti Hrvatske japanskim državljanima koji borave u našoj zemlji:

- Hrvatsko zagorje
- Srednji Velebit u vrijeme cvatnje velebitske degenije
- Šibenik i Nacionalni park Krka
- Primoštenski vinogradi, nagrađeni na izložbi „Japan flora 2000”
- Dolina Neretve`,
      en: `The section grew out of a members' trip to Northern Velebit in June 2003, attended by the Japanese Ambassador to Croatia. It organises hiking and sightseeing trips introducing Japanese residents of Croatia to the country's landscapes.`,
    },
  },
];

for (const s of SECTIONS) {
  db.prepare(
    `INSERT INTO sections (slug, division, name, lead, lead_role, body, order_index, status)
     VALUES (?,?,?,?,?,?,?, 'published')
     ON CONFLICT(slug) DO UPDATE SET
       division = excluded.division, name = excluded.name, lead = excluded.lead,
       lead_role = excluded.lead_role, body = excluded.body, order_index = excluded.order_index`,
  ).run(s.slug, s.division, J(s.name), s.lead, J(s.leadRole), J(s.body), s.order);
}
console.log(`· ${SECTIONS.length} sekcija`);

/* ---------- publications ------------------------------------------------ */

const BULLETINS = [
  ['Bilten_2025.pdf', 2025],
  ['Bilten_2024.pdf', 2024],
  ['BILTEN_2023.pdf', 2023],
  ['BILTEN_2022.pdf', 2022],
  ['BILTEN_2021.pdf', 2021],
  ['BILTEN_2020.pdf', 2020],
  ['BILTEN_2019.pdf', 2019],
  ['BILTEN_2018.pdf', 2018],
  ['HJKGD_Bilten_2017.pdf', 2017],
  ['HJKGD_Bilten_2016.pdf', 2016],
  ['HJKGD_Bilten_2015.pdf', 2015],
  ['HJKGD_Bilten_2014.pdf', 2014],
  ['HJKGD_Bilten_2013.pdf', 2013],
  ['HJKGD_Bilten_2012.pdf', 2012],
  ['HJKGD_Bilten_2011.pdf', 2011],
  ['HJKGD_Bilten_2009.pdf', 2009],
  ['HJKGD_Bilten_2008.pdf', 2008],
  ['HJKGD_Bilten_2007.pdf', 2007],
];

db.prepare('DELETE FROM publications').run();
let order = 0;
for (const [file, year] of BULLETINS) {
  const url = mediaUrl(file);
  if (!url) continue;
  db.prepare(
    `INSERT INTO publications (year, title, file_url, note, order_index, status)
     VALUES (?,?,?,?,?, 'published')`,
  ).run(year, J({ hr: `Bilten ${year}`, en: `Bulletin ${year}`, ja: `会報 ${year}` }), url, J({}), order++);
}

for (const [file, title] of [
  ['diplacademy.pdf', { hr: 'Prezentacija hrvatsko-japanskih odnosa', en: 'Croatian-Japanese relations' }],
  ['HJKGD_Bilten_English_2005.pdf', { hr: 'Bulletin 2005 (English)', en: 'Bulletin 2005' }],
]) {
  const url = mediaUrl(file);
  if (!url) continue;
  db.prepare(
    `INSERT INTO publications (year, title, file_url, note, order_index, status)
     VALUES (?,?,?,?,?, 'published')`,
  ).run(null, J(title), url, J({}), order++);
}
console.log(`· ${order} publikacija`);

/* ---------- links ------------------------------------------------------- */

db.prepare('DELETE FROM links').run();
const LINKS = [
  {
    group: 'kontakt',
    title: { hr: 'Veleposlanstvo Japana u Hrvatskoj', en: 'Embassy of Japan in Croatia', ja: '在クロアチア日本国大使館' },
    url: 'https://www.hr.emb-japan.go.jp',
    address: 'Boškovićeva 2, 10000 Zagreb, Hrvatska',
    phone: '+385-1-487 06 50',
    fax: '+385-1-466 73 34',
    email: '',
    order: 0,
  },
  {
    group: 'kontakt',
    title: { hr: 'Veleposlanstvo Republike Hrvatske u Japanu', en: 'Embassy of Croatia in Japan', ja: '在日クロアチア共和国大使館' },
    url: '',
    address: '3-3-10 Hiroo, Shibuya-ku, Tokyo 150-0012, Japan',
    phone: '+81-3-5469-3014',
    fax: '+81-3-5469-3015',
    email: '',
    order: 1,
  },
  {
    group: 'kontakt',
    title: { hr: 'Japansko-hrvatsko društvo, Tokyo', en: 'Japan-Croatia Society, Tokyo', ja: '日本クロアチア協会' },
    url: '',
    address: '4-17-8-305 Ebisu, Shibuya-ku, Tokyo 150-0013, Japan',
    phone: '+81-3-5612-7163',
    fax: '+81-3-5612-7164',
    email: '',
    order: 2,
  },
  {
    group: 'kontakt',
    title: { hr: 'Ministarstvo vanjskih i europskih poslova RH', en: 'Croatian Ministry of Foreign Affairs' },
    url: 'https://mvep.gov.hr',
    address: 'Trg N. Š. Zrinskog 7-8, 10000 Zagreb',
    phone: '+385-1-456 98 28',
    fax: '',
    email: '',
    order: 3,
  },
  {
    group: 'footer',
    title: { hr: 'Veleposlanstvo Japana u Hrvatskoj', en: 'Embassy of Japan in Croatia', ja: '在クロアチア日本国大使館' },
    url: 'https://www.hr.emb-japan.go.jp',
    address: '', phone: '', fax: '', email: '', order: 0,
  },
  {
    group: 'footer',
    title: { hr: 'Ministarstvo vanjskih i europskih poslova', en: 'Ministry of Foreign Affairs' },
    url: 'https://mvep.gov.hr',
    address: '', phone: '', fax: '', email: '', order: 1,
  },
];

for (const l of LINKS) {
  db.prepare(
    `INSERT INTO links (group_name, title, url, address, phone, fax, email, order_index)
     VALUES (?,?,?,?,?,?,?,?)`,
  ).run(l.group, J(l.title), l.url, l.address, l.phone, l.fax, l.email, l.order);
}
console.log(`· ${LINKS.length} linkova`);

/* ---------- posts ------------------------------------------------------- */

const POSTS = [
  {
    slug: 'odlazak-veleposlanika-iso-masato-2024',
    division: 'gospodarsko',
    date: '2024-10-24',
    cover: ['veleposlanik', 'predsjednik'],
    title: {
      hr: 'Odlazak veleposlanika Nj. E. Iso Masatoa',
      en: 'Farewell to Ambassador H.E. Masato Iso',
      ja: '磯 正人 大使の離任',
    },
    excerpt: {
      hr: 'Društvo se oprostilo od veleposlanika Japana u Republici Hrvatskoj, Nj. E. Iso Masatoa, na kraju njegova mandata.',
      en: 'The society bid farewell to the Ambassador of Japan to Croatia, H.E. Masato Iso, at the end of his term.',
    },
    body: {
      hr: `Hrvatsko-japansko kulturno i gospodarsko društvo oprostilo se 24. listopada 2024. od veleposlanika Japana u Republici Hrvatskoj, njegove ekscelencije Iso Masatoa, na kraju njegova mandata u Zagrebu.

Tijekom mandata veleposlanik Iso podupirao je rad Društva i sudjelovao na nizu njegovih događanja, od obilježavanja obljetnica diplomatskih odnosa do projekata u zagrebačkom japanskom vrtu.`,
      en: `On 24 October 2024 the society bid farewell to the Ambassador of Japan to the Republic of Croatia, H.E. Masato Iso, at the close of his term in Zagreb.

Throughout his posting the Ambassador supported the society's work and took part in many of its events, from anniversaries of diplomatic relations to projects in the Japanese garden in Zagreb.`,
    },
  },
  {
    slug: 'suhi-zen-vrt-botanicki-vrt-2023',
    division: 'kulturno',
    date: '2023-10-11',
    cover: ['vrt', 'bundek'],
    title: {
      hr: 'Suhi zen vrt u zagrebačkom Botaničkom vrtu',
      en: 'A dry Zen garden in the Zagreb Botanical Garden',
      ja: 'ザグレブ植物園の枯山水',
    },
    excerpt: {
      hr: 'Povodom 30. obljetnice diplomatskih odnosa Hrvatske i Japana u Botaničkom vrtu u Zagrebu uređen je suhi zen vrt.',
      en: 'A dry Zen garden was laid out in the Zagreb Botanical Garden to mark 30 years of Croatian-Japanese diplomatic relations.',
    },
    body: {
      hr: `Povodom 30. obljetnice uspostave diplomatskih odnosa između Republike Hrvatske i Japana, 11. listopada 2023. u Botaničkom vrtu u Zagrebu svečano je otvoren suhi zen vrt — *karesansui*.

Suhi vrt gradi krajolik bez vode: šljunak i kamen zamjenjuju rijeku i otoke, a pažljivo grabljani uzorci pozivaju na mirno promatranje. Riječ je o trajnom obilježju prijateljstva dviju zemalja u srcu Zagreba.`,
      en: `To mark thirty years of diplomatic relations between Croatia and Japan, a dry Zen garden — *karesansui* — was opened in the Zagreb Botanical Garden on 11 October 2023.

A dry garden builds a landscape without water: gravel and stone stand in for river and islands, and the carefully raked patterns invite quiet contemplation.`,
    },
  },
  {
    slug: 'zagreb-kyoto-30-godina-2021',
    division: 'gospodarsko',
    date: '2021-10-22',
    cover: ['gradonacelnik', 'veleposlanik'],
    title: {
      hr: '30 godina prijateljstva Zagreba i Kyota',
      en: '30 years of friendship between Zagreb and Kyoto',
      ja: 'ザグレブ・京都 友好30周年',
    },
    excerpt: {
      hr: 'U Veleposlanstvu Japana obilježena je 30. obljetnica gradova prijatelja Zagreba i Kyota, uz gradonačelnika Zagreba.',
      en: 'The 30th anniversary of the Zagreb-Kyoto sister city relationship was marked at the Embassy of Japan.',
    },
    body: {
      hr: `U Veleposlanstvu Japana u Zagrebu 22. listopada 2021. obilježena je 30. obljetnica prijateljstva gradova Zagreba i Kyota, uz nazočnost gradonačelnika Grada Zagreba.

Veza dvaju gradova jedna je od najdugovječnijih poveznica Hrvatske i Japana, a Dan prijateljstva Zagreba i Kyota ujedno je i godišnjica osnutka našega Društva.`,
      en: `The 30th anniversary of the friendship between Zagreb and Kyoto was marked at the Embassy of Japan in Zagreb on 22 October 2021, in the presence of the Mayor of Zagreb.

The link between the two cities is one of the longest-standing connections between Croatia and Japan.`,
    },
  },
  {
    slug: 'sirenje-japanskog-vrta-toyota-jti-2020',
    division: 'gospodarsko',
    date: '2020-03-05',
    cover: ['vrt', 'bundek', 'tresnja'],
    title: {
      hr: 'Širenje japanskog vrta uz Toyotu i JTI',
      en: 'Expanding the Japanese garden with Toyota and JTI',
      ja: 'トヨタとJTIによる日本庭園の拡張',
    },
    excerpt: {
      hr: 'Japanski vrt na Bundeku proširen je u suradnji s Toyotom i JTI-jem, uz veleposlanicu Japana i gradonačelnika Zagreba.',
      en: 'The Japanese garden at Bundek was expanded with Toyota and JTI, attended by the Ambassador of Japan and the Mayor of Zagreb.',
    },
    body: {
      hr: `Projekt japanskog vrta na zagrebačkom Bundeku koordinira Hrvatsko-japansko kulturno i gospodarsko društvo. Predsjednik Društva Ivan Slade Šilović pozvao je tvrtke s japanskim predznakom koje posluju u Hrvatskoj da se uključe u projekt i pomognu dovršiti prvi japanski vrt u Zagrebu.

Uz JTI, koji projekt podupire od ranije, ove mu se godine pridružila i Toyota. Širenju vrta 5. ožujka 2020. nazočili su veleposlanica Japana i gradonačelnik Grada Zagreba.

Vrt je primjer suradnje u kojoj se gospodarska i kulturna strana rada Društva izravno susreću.`,
      en: `The Japanese garden project at Bundek in Zagreb is coordinated by the society. Its president, Ivan Slade Šilović, invited Japanese-linked companies operating in Croatia to join the project and help complete the first Japanese garden in Zagreb.

Alongside JTI, a long-standing supporter, Toyota joined the project this year. The expansion on 5 March 2020 was attended by the Ambassador of Japan and the Mayor of Zagreb.`,
    },
  },
  {
    slug: 'dan-japana-olimpijske-igre-tokyo-2019',
    division: 'kulturno',
    date: '2019-11-09',
    cover: ['sport', 'olimp'],
    title: {
      hr: 'Dan Japana i promocija Igara u Tokiju',
      en: 'Japan Day and the promotion of the Tokyo Games',
      ja: 'ジャパンデーと東京大会のPR',
    },
    excerpt: {
      hr: 'Uz legende hrvatskog športa, Društvo je organiziralo Dan Japana i promociju Olimpijskih i Paraolimpijskih igara u Tokiju.',
      en: 'The society organised Japan Day and the promotion of the Tokyo Olympic and Paralympic Games with Croatian sporting legends.',
    },
    body: {
      hr: `U organizaciji Hrvatsko-japanskog kulturnog i gospodarskog društva 9. studenoga 2019. održan je Dan Japana s promocijom Olimpijskih i Paraolimpijskih igara u Tokiju.

Programu su se pridružile legende hrvatskoga športa, a posjetitelji su se mogli upoznati s japanskim borilačkim vještinama i pripremama za Igre.`,
      en: `On 9 November 2019 the society organised Japan Day, together with the promotion of the Tokyo Olympic and Paralympic Games.

Croatian sporting legends joined the programme, and visitors were introduced to Japanese martial arts and the preparations for the Games.`,
    },
  },
  {
    slug: 'koncert-25-obljetnica-diplomatskih-odnosa',
    division: 'kulturno',
    date: '2018-11-15',
    cover: ['zbor', 'koncert'],
    title: {
      hr: 'Koncert uz 25. obljetnicu diplomatskih odnosa',
      en: 'Concert marking 25 years of diplomatic relations',
      ja: '外交関係樹立25周年記念演奏会',
    },
    excerpt: {
      hr: 'Svečani koncert u povodu 25. obljetnice uspostave diplomatskih odnosa Republike Hrvatske i Japana.',
      en: 'A gala concert marking 25 years of diplomatic relations between Croatia and Japan.',
    },
    body: {
      hr: `U povodu 25. obljetnice uspostave diplomatskih odnosa između Republike Hrvatske i Japana Društvo je organiziralo svečani koncert.

Program je povezao hrvatske i japanske skladatelje i izvođače, u skladu s dugogodišnjom praksom Društva da obljetnice obilježava glazbom koja govori objema publikama.`,
      en: `To mark 25 years of diplomatic relations between Croatia and Japan, the society organised a gala concert bringing together Croatian and Japanese composers and performers.`,
    },
  },
  {
    slug: 'misa-u-katedrali-i-panel-stem',
    division: 'kulturno',
    date: '2018-03-11',
    cover: ['misa', 'katedrala'],
    title: {
      hr: 'Misa u katedrali i panel o znanosti u Japanu',
      en: 'Mass in the cathedral and a panel on science in Japan',
      ja: '大聖堂のミサと日本の科学技術に関するパネル',
    },
    excerpt: {
      hr: 'Uz tradicionalnu misu za žrtve u Japanu održan je panel „Znanost i tehnologija (STEM) u Japanu i što možemo naučiti od Japana”.',
      en: 'Alongside the traditional mass for the victims in Japan, a panel was held on science and technology in Japan.',
    },
    body: {
      hr: `Povodom 25. obljetnice hrvatsko-japanskih diplomatskih odnosa Društvo je u zagrebačkoj katedrali održalo tradicionalnu misu za žrtve u Japanu.

Uz misu je organiziran i panel pod nazivom **„Znanost i tehnologija (STEM) u Japanu i što možemo naučiti od Japana”** — razgovor sa znanstvenicima o njihovim iskustvima rada u Japanu. Sudjelovali su dr. Tonči Tadić, prof. dr. Zlatan Car, dr. Dražen Brščić i Irma Valčić.

Panel je zamišljen kao inicijativa za obnovu i nastavak Znanstvenog sporazuma između Hrvatske i Japana.`,
      en: `Marking 25 years of Croatian-Japanese diplomatic relations, the society held its traditional mass for the victims in Japan at Zagreb Cathedral.

A panel was held alongside it — "Science and technology (STEM) in Japan and what we can learn from Japan" — with researchers discussing their experience of working in Japan, as an initiative to renew the science agreement between the two countries.`,
    },
  },
  {
    slug: 'orden-izlazeceg-sunca-tonci-tadic',
    division: 'gospodarsko',
    date: '2014-06-06',
    cover: ['tadic', 'orden', 'veleposlanik'],
    title: {
      hr: 'Orden izlazećeg sunca dr. sc. Tončiju Tadiću',
      en: 'Order of the Rising Sun for Dr Tonči Tadić',
      ja: '旭日中綬章 トンチ・タディッチ博士',
    },
    excerpt: {
      hr: 'U rezidenciji veleposlanika održana je svečanost predaje Ordena izlazećeg sunca zlatnih zraka s okovratnikom.',
      en: 'The Order of the Rising Sun, Gold Rays with Neck Ribbon, was presented at the ambassador’s residence.',
    },
    body: {
      hr: `U rezidenciji veleposlanika Idea 6. lipnja održana je svečanost predaje Ordena izlazećeg sunca zlatnih zraka s okovratnikom dr. sc. Tončiju Tadiću, znanstvenom suradniku Instituta „Ruđer Bošković”.

Odlikovanje mu je dodijeljeno za doprinos promicanju prijateljskih odnosa između Japana i Hrvatske te za pomoć u znanstvenoj razmjeni na području nuklearne fizike — kao bivšem predsjedniku Hrvatsko-japanske skupine prijateljstva Odbora za međuparlamentarnu suradnju Hrvatskoga sabora i predsjedniku Hrvatsko-japanskog kulturnog i gospodarskog društva.

Dr. Tadić jedan je od stranih državljana koji su primili Proljetna carska odlikovanja za 2014. godinu.

Krajem 90-ih bio je gostujući znanstveni istraživač na Osaka National Research Institute (ONRI-AIST) kao stipendist Japanske agencije za znanost i tehnologiju. Kao nuklearni fizičar posvetio se znanstvenoj i tehnološkoj suradnji dviju zemalja te je vodio zajednički istraživački program Japanske agencije za znanost i tehnologiju i hrvatskog Ministarstva znanosti, obrazovanja i sporta.`,
      en: `On 6 June, at the residence of Ambassador Ide, the Order of the Rising Sun, Gold Rays with Neck Ribbon, was presented to Dr Tonči Tadić, researcher at the Ruđer Bošković Institute.

The decoration recognises his contribution to friendly relations between Japan and Croatia and to scientific exchange in nuclear physics, as a former chair of the Croatian-Japanese friendship group in the Croatian Parliament and as president of the society.`,
    },
  },
  {
    slug: 'priznanje-ministra-vanjskih-poslova-japana',
    division: 'gospodarsko',
    date: '2014-11-13',
    cover: ['priznanje', 'caren', 'clanovi'],
    title: {
      hr: 'Priznanje japanskog ministra vanjskih poslova Društvu',
      en: 'Foreign Minister’s commendation for the society',
      ja: '外務大臣表彰',
    },
    excerpt: {
      hr: 'Društvu je uručeno priznanje ministra vanjskih poslova Japana, a prvoj predsjednici Nadi Caren priznanje veleposlanika.',
      en: 'The society received the Japanese Foreign Minister’s commendation; its first president received the ambassador’s commendation.',
    },
    body: {
      hr: `U rezidenciji veleposlanika 13. studenoga Hrvatsko-japanskom kulturnom i gospodarskom društvu uručeno je priznanje ministra vanjskih poslova Japana. Priznanje je primio Ivan Slade Šilović, predsjednik Društva.

Društvo je u tom trenutku djelovalo trinaest godina i od samih početaka pridonosilo promociji japansko-hrvatskih prijateljskih odnosa kroz origami radionice među građanstvom i školskom djecom te kroz projekt „Tisuću ždralova iz Hrvatske za Hirošimu”, u sklopu kojeg se origami ždralovi šalju u Memorijalni park mira u Hirošimi.

Nakon velikog potresa i tsunamija koji su 2011. pogodili sjeveroistok Japana, Društvo svake godine na obljetnicu potresa organizira svetu misu u zagrebačkoj katedrali.

Priznanje veleposlanika uručeno je i prvoj predsjednici Društva, gospođi Nadi Caren, koja je utemeljila projekt tisuću ždralova te niz drugih kulturnih projekata i time pridonijela razumijevanju Japana u Hrvatskoj.`,
      en: `On 13 November, at the ambassador's residence, the society received the commendation of the Minister for Foreign Affairs of Japan, accepted by its president Ivan Slade Šilović.

The ambassador's commendation was also presented to the society's first president, Mrs Nada Caren, who founded the thousand cranes project and many other cultural initiatives.`,
    },
  },
  {
    slug: 'misa-zadusnica-za-zrtve-tsunamija-2014',
    division: 'kulturno',
    date: '2014-03-09',
    cover: ['misa', 'katedrala'],
    title: {
      hr: 'Misa zadušnica za žrtve tsunamija u Japanu',
      en: 'Requiem mass for the victims of the tsunami in Japan',
      ja: '東日本大震災犠牲者追悼ミサ',
    },
    excerpt: {
      hr: 'U zagrebačkoj katedrali održana je misa zadušnica za žrtve potresa i tsunamija u Japanu.',
      en: 'A requiem mass for the victims of the earthquake and tsunami in Japan was held at Zagreb Cathedral.',
    },
    body: {
      hr: `U zagrebačkoj katedrali 9. ožujka održana je misa zadušnica za žrtve potresa i tsunamija u Japanu. Misu je predvodio rektor mr. sc. Kuhtić.

Misi su prisustvovali dr. sc. Bartulica, povjerenik za vjerske zajednice Ureda predsjednika RH, g. Slade Šilović, predsjednik Društva, dr. Tadić, dopredsjednik Društva, veleposlanik Ide, članovi Društva te mnoštvo drugih koji su se priključili ovom događaju.`,
      en: `A requiem mass for the victims of the earthquake and tsunami in Japan was held at Zagreb Cathedral on 9 March, led by rector Kuhtić, and attended by the Ambassador of Japan, the society's officers and members, and many others.`,
    },
  },
  {
    slug: 'predstave-trbuhozborke-shizue-fujino',
    division: 'kulturno',
    date: '2014-05-02',
    cover: ['djeca', 'predstava'],
    title: {
      hr: 'Predstave trbuhozborke Shizue Fujino za djecu',
      en: 'Ventriloquist Shizue Fujino performs for children',
      ja: '腹話術師 藤野静枝さんの公演',
    },
    excerpt: {
      hr: 'Društvo je u suradnji s japanskim društvom Makoto organiziralo predstave za djecu iz Nazorove i centra Goljak.',
      en: 'With the Japanese society Makoto, performances were organised for children in Zagreb.',
    },
    body: {
      hr: `Društvo je u suradnji s japanskim društvom Makoto organiziralo predstave trbuhozborke iz Japana, gospođe Shizue Fujino.

Gospođa Fujino volonterka je koja obilazi zemlje diljem svijeta i izvodi predstave u školama, domovima i bolnicama — uvijek na jeziku zemlje u kojoj se nalazi. Ovim je putem došla u Hrvatsku kako bi izvela predstave na hrvatskom jeziku.

Svojom je predstavom razveselila djecu iz doma u Nazorovoj i centra Goljak. Djeca su bila oduševljena i sama su sudjelovala, pjevajući hrvatske dječje pjesme.`,
      en: `Together with the Japanese society Makoto, the society hosted performances by the Japanese ventriloquist Mrs Shizue Fujino.

A volunteer who travels the world performing in schools, care homes and hospitals — always in the language of the country she is visiting — she performed in Croatian for children in Zagreb, who joined in singing Croatian children's songs.`,
    },
  },
  {
    slug: 'prosirenje-japanskog-vrta-bundek-2014',
    division: 'gospodarsko',
    date: '2014-05-12',
    cover: ['bundek', 'vrt'],
    title: {
      hr: 'Proširenje japanskog vrta na Bundeku',
      en: 'Expansion of the Japanese garden at Bundek',
      ja: 'ブンデク日本庭園の拡張',
    },
    excerpt: {
      hr: 'Projekt japanskog vrta na Bundeku nastavljen je uz uključivanje novih partnera iz japanskog gospodarstva.',
      en: 'The Japanese garden project at Bundek continued with new partners from Japanese business.',
    },
    body: {
      hr: `Projekt japanskog vrta na zagrebačkom Bundeku koordinira Hrvatsko-japansko kulturno i gospodarsko društvo.

Predsjednik Društva Ivan Slade Šilović pozvao je i ostale tvrtke s japanskim predznakom koje posluju u Hrvatskoj da se uključe u projekt te tako pomognu dovršiti prvi japanski vrt u Zagrebu. Uz JTI, projektu se pridružila i Toyota.`,
      en: `The Japanese garden project at Bundek is coordinated by the society. Its president invited further Japanese-linked companies operating in Croatia to join and help complete the first Japanese garden in Zagreb; alongside JTI, Toyota joined the project.`,
    },
  },
  {
    slug: 'japanske-tresnje-na-bundeku-2012',
    division: 'kulturno',
    date: '2012-11-15',
    cover: ['tresnja', 'bundek', 'vrt'],
    title: {
      hr: 'Dvadeset japanskih trešanja na Bundeku',
      en: 'Twenty Japanese cherry trees at Bundek',
      ja: 'ブンデク湖畔の桜二十本',
    },
    excerpt: {
      hr: 'Dar Japana Hrvatskoj povodom dvadeset godina diplomatskih odnosa — dvadeset trešanja uz jezero Bundek.',
      en: 'A gift from Japan marking twenty years of diplomatic relations: twenty cherry trees by Bundek lake.',
    },
    body: {
      hr: `U studenome 2012. posađeno je dvadeset japanskih trešanja uz jezero Bundek — dar Japana Hrvatskoj povodom dvadeset godina od uspostave diplomatskih odnosa.

Cvatnjom ovih trešanja u proljeće obilježava se obljetnica suradnje dviju država. Sadnji su nazočili predsjednik Društva Ivan Slade Šilović i potpredsjednik Tonči Tadić, zajedno s veleposlanikom Japana i gradonačelnikom Grada Zagreba.`,
      en: `In November 2012 twenty Japanese cherry trees were planted by Bundek lake — a gift from Japan marking twenty years of diplomatic relations.

Their blossom each spring marks the anniversary of cooperation between the two countries.`,
    },
  },
  {
    slug: 'zdralovi-cvjetni-trg-2012',
    division: 'kulturno',
    date: '2012-05-19',
    cover: ['zdral', 'cvjetni', 'origami'],
    title: {
      hr: 'Ždralovi na Cvjetnom trgu 2012.',
      en: 'Cranes on Cvjetni trg, 2012',
      ja: '2012年 花の広場の折り鶴',
    },
    excerpt: {
      hr: 'U suradnji s MCUK Travno održana je tradicionalna radionica izrade ždralova na Cvjetnom trgu.',
      en: 'The traditional crane-folding workshop was held on Cvjetni trg with MCUK Travno.',
    },
    body: {
      hr: `U suradnji s Međunarodnim centrom u kulturi Travno, 19. svibnja 2012. na Cvjetnom trgu održan je projekt „Tisuću ždralova iz Hrvatske za Hirošimu”.

Gospođa Dragica Jedvaj, naša profesionalka za origami, rado je zainteresirane poučila kako napraviti svojega ždrala za mir u svijetu.

U projektu nas je podržao i japanski veleposlanik u Hrvatskoj, gospodin Masaro Tsuji, koji je pokazao i vlastito umijeće u izradi ždralova.`,
      en: `On 19 May 2012, together with the Travno international cultural centre, the thousand cranes project was held on Cvjetni trg in Zagreb.

Dragica Jedvaj, the society's origami specialist, taught passers-by to fold their own crane for peace; the Ambassador of Japan, Mr Masaro Tsuji, joined in and demonstrated his own folding.`,
    },
  },
  {
    slug: 'misa-za-mir-i-dobrotvorni-koncert-2011',
    division: 'kulturno',
    date: '2011-11-20',
    cover: ['koncert', 'katedrala', 'zbor'],
    title: {
      hr: 'Misa za mir i dobrotvorni koncert u katedrali',
      en: 'Mass for peace and charity concert at the cathedral',
      ja: '平和のためのミサとチャリティ演奏会',
    },
    excerpt: {
      hr: 'Sav prihod koncerta namijenjen je projektu grada Vukovara i Crvenom križu Japana za stradale u potresu i tsunamiju.',
      en: 'All proceeds went to a Vukovar project and to the Japanese Red Cross for victims of the earthquake and tsunami.',
    },
    body: {
      hr: `Zagrebačka nadbiskupija i Hrvatsko-japansko kulturno i gospodarsko društvo, u suradnji s Hrvatskim glazbenim centrom, pozvali su na **misu za mir i dobrotvorni koncert** u zagrebačkoj katedrali u nedjelju 20. studenoga 2011. — u 18 sati sveta misa, u 19 sati koncert.

## Nastupili su

- Vitomir Marof — bariton
- Mayumi Kamei — sopran
- Marijan Huić — bariton
- Robert Palić — bas
- Edmund Andler Borić — orgulje
- Martina Mičija Palić — glasovir
- Wakana Takahashi Vondra — glasovir
- Ženski vokalni sastav „Koralde”
- Mješoviti zbor sv. Josipa, Trešnjevka

Dirigent: Josip Škvorc

Sav prihod od koncerta uplaćen je za projekt grada Vukovara „Asistent u nastavi za djecu s posebnim potrebama” te Crvenom križu Japana za stradale u potresu i tsunamiju.`,
      en: `The Archdiocese of Zagreb and the society, with the Croatian Music Centre, held a mass for peace and a charity concert at Zagreb Cathedral on Sunday 20 November 2011.

All proceeds went to the Vukovar project "Teaching assistant for children with special needs" and to the Japanese Red Cross for the victims of the earthquake and tsunami.`,
    },
  },
  {
    slug: 'mjesec-japanske-kulture-2010',
    division: 'kulturno',
    date: '2010-10-21',
    cover: ['kultura', 'origami'],
    title: {
      hr: 'Mjesec japanske kulture u Travnom',
      en: 'Month of Japanese culture in Travno',
      ja: '日本文化月間',
    },
    excerpt: {
      hr: 'Od 21. listopada do 13. studenoga 2010. u MCUK-u u Travnom održan je Mjesec japanske kulture.',
      en: 'A month of Japanese culture was held in Travno, Zagreb, from 21 October to 13 November 2010.',
    },
    body: {
      hr: `U Međunarodnom centru u kulturi u Travnom, Zagreb, od 21. listopada do 13. studenoga 2010. održan je **Mjesec japanske kulture**.

Program je obuhvatio izložbe, radionice i predavanja i bio je jedan od opsežnijih kulturnih ciklusa koje je Društvo suorganiziralo izvan središta grada.`,
      en: `A month of Japanese culture ran at the Travno international cultural centre in Zagreb from 21 October to 13 November 2010, with exhibitions, workshops and lectures.`,
    },
  },
  {
    slug: 'misa-za-mir-katedrala-2010',
    division: 'kulturno',
    date: '2010-05-29',
    cover: ['misa', 'katedrala'],
    title: {
      hr: 'Molitva i misa za mir u zagrebačkoj katedrali',
      en: 'Prayer and mass for peace at Zagreb Cathedral',
      ja: 'ザグレブ大聖堂 平和のためのミサ',
    },
    excerpt: {
      hr: 'Peta sveta misa na nakanu mira, u povezanosti s Biskupijom Hirošime, održana je u zagrebačkoj katedrali.',
      en: 'The fifth mass for peace, linked with the Diocese of Hiroshima, was held at Zagreb Cathedral.',
    },
    body: {
      hr: `Projekt „Tisuću ždralova iz Hrvatske za Hirošimu” započeo je pet godina ranije kao težnja hrvatske djece da se priključe japanskoj djeci, ali i djeci svijeta, u zauzimanju za mir.

Sve je počelo od djevojčice Sadako, koja je umirala od leukemije kao posljedice pada atomske bombe na Hirošimu. Po japanskoj legendi, tko napravi tisuću papirnatih ždralova ostvari svoju želju; njezina je bila da ozdravi i živi. Sadako je uspjela napraviti 644 ždrala. Njezini su prijatelji nastavili izradu do tisuću, a to danas čine djeca diljem svijeta.

U projektu sudjeluju djeca iz velikog broja hrvatskih gradova — osobito Vukovara, Zagreba, Dubrovnika, Zadra, Šibenika, Rijeke, Pule, Siska, Karlovca, Svetog Đurđa, Šenkovca, Osijeka, Đakova, Buzeta i Vinice.

Uz izradu ždralova postoji i duhovna povezanost s Biskupijom Hirošime. Peta sveta misa slavljena je u zagrebačkoj katedrali 29. svibnja 2010. Slavio ju je rektor mr. sc. Josip Kuhtić, uz koncelebrante iz Vukovara, Salzburga, Zagreba i Kaštel Sućurca.

Misu je svojim pjevanjem pratio Mješoviti zbor Župe sv. Josipa iz Zagreba, a zapjevala je i japanska operna solistica Mayumi Kamei.

Posebna zahvala ide biskupu Hirošime, monsinjoru Josephu A. Misueu, koji je istoga dana u Hirošimi slavio misu na istu nakanu i uputio pismo podrške i blagoslova.`,
      en: `The thousand cranes project began five years earlier, as Croatian children joined children in Japan and around the world in working for peace.

It started with Sadako, a girl dying of leukaemia caused by the atomic bombing of Hiroshima. Japanese legend holds that anyone who folds a thousand paper cranes is granted a wish; hers was to recover and live. She managed 644, and her friends completed the thousand.

The fifth mass for peace was celebrated at Zagreb Cathedral on 29 May 2010, with a letter of support from the Bishop of Hiroshima, who celebrated mass for the same intention in Hiroshima that day.`,
    },
  },
  {
    slug: 'zdralovi-2010-cvjetni-trg',
    division: 'kulturno',
    date: '2010-05-22',
    cover: ['zdral', 'origami', 'cvjetni'],
    title: {
      hr: 'Tisuću ždralova 2010. — završno okupljanje',
      en: 'A thousand cranes 2010 — the final gathering',
      ja: '2010年 千羽鶴の集い',
    },
    excerpt: {
      hr: 'Na Cvjetnom trgu okupljeni su ždralovi iz škola diljem Hrvatske; iz Vinice je stiglo točno 1001 ždral.',
      en: 'Cranes from schools across Croatia were gathered on Cvjetni trg; one school brought exactly 1001.',
    },
    body: {
      hr: `22. svibnja od 10 do 12 sati održana je tradicionalna radionica ždralova na Cvjetnom trgu, u suradnji s MCUK-om Travno.

Od članova Društva bili su prisutni Ivan Slade, Tonči Tadić, Nada Caren, Božica Šorgić, Davor i Emi Margetić, Nada Tušak te Dragica Jedvaj. Neki su članovi došli i sa svojim podmlatkom.

Naša članica iz Siska, Nada Tušak, dovela je Dječji forum „Happy kids” iz OŠ Galdovo s voditeljicama Katom Friš, Željkom Mikić Kraker i Blankom Bukovac. Sa sobom su donijeli već izrađene uratke.

Na dva je štanda bilo vrlo živo — građani iz godine u godinu iskazuju sve veći interes za ovu vrstu umjetnosti. Mnogi su ozbiljno prionuli radionici i izradili svojega ždrala za Hirošimu.

Nastavnica Davorka Petak donijela je uratke djece iz OŠ Sesvetska Sela, a nastavnik Drago Čavlović iz OŠ Žitnjak, gdje su prethodno održane origami radionice.

Najveće su iznenađenje priredile mlade nastavnice Osnovne škole iz Vinice, Božidarka Hošnjak i Dragana Belčak. Samoinicijativno su odradile origami radionice sa svojim učenicima te došle na završno okupljanje u Zagreb s dvjema učenicama i donijele točno **1001 origami ždrala**.

Kako se sakupilo mnogo više od potrebnih tisuću, u Japan je iz svake škole „odletio” reprezentativan uzorak, tako da nitko nije zakinut.

*Dragica Jedvaj*`,
      en: `On 22 May the traditional crane workshop was held on Cvjetni trg in Zagreb together with the Travno cultural centre.

Schools from across Croatia brought cranes folded in advance. Two teachers from the primary school in Vinica had run workshops with their pupils on their own initiative and arrived with exactly 1001 cranes.

Since far more than the necessary thousand had been gathered, a representative sample from every school was sent to Japan.`,
    },
  },
  {
    slug: 'ukiyo-e-u-opatiji-2009',
    division: 'kulturno',
    date: '2009-11-16',
    cover: ['ukiyo', 'izlozba'],
    title: {
      hr: 'Tradicionalna japanska umjetnost u Opatiji',
      en: 'Traditional Japanese art in Opatija',
      ja: 'オパティヤの浮世絵展',
    },
    excerpt: {
      hr: 'Kolekcija ukiyo-e drvoreza postavljena je u povodu druge obljetnice Hrvatskog muzeja turizma.',
      en: 'A collection of ukiyo-e woodblock prints was shown for the second anniversary of the Croatian Museum of Tourism.',
    },
    body: {
      hr: `Kolekcija drvoreza iz škole ukiyo-e, poznate po vrlo složenoj i iznimno preciznoj tehnici izrade slika, postavljena je u povodu druge obljetnice opatijskoga Hrvatskog muzeja turizma.

Drvorezi ukiyo-e danas se uglavnom nalaze u privatnim zbirkama. Eksponati s opatijske izložbe vlasništvo su ukrajinskog povjesničara umjetnosti i kolekcionara Konstantina Akinshe.

*Ukiyo-e* u prijevodu znači „slike plutajućeg svijeta”. Remek-djela japanskih drvoreza izlažu se uglavnom u svjetskim metropolama, a hrvatska ih je publika imala priliku vidjeti tek drugi put.`,
      en: `A collection of ukiyo-e woodblock prints was shown for the second anniversary of the Croatian Museum of Tourism in Opatija.

*Ukiyo-e* means "pictures of the floating world". The prints on show came from the collection of the Ukrainian art historian and collector Konstantin Akinsha.`,
    },
  },
  {
    slug: 'predsjednik-mesic-primio-izaslanstvo-2009',
    division: 'gospodarsko',
    date: '2009-04-14',
    cover: ['predsjednik', 'mesic'],
    title: {
      hr: 'Predsjednik Mesić primio izaslanstvo Društva',
      en: 'President Mesić receives the society’s delegation',
      ja: 'メシッチ大統領が協会代表団を接見',
    },
    excerpt: {
      hr: 'Izaslanstvo Društva uručilo je predsjedniku Republike povelju počasnog člana.',
      en: 'The society’s delegation presented the President with an honorary membership charter.',
    },
    body: {
      hr: `Predsjednik Republike Hrvatske Stjepan Mesić primio je izaslanstvo Hrvatsko-japanskog kulturnog i gospodarskog društva, koje ga je upoznalo s radom i djelovanjem Društva te mu uručilo povelju počasnog člana, u znak zahvalnosti za potporu.

Japansko ministarstvo znanosti vodi nekoliko projekata s hrvatskim znanstvenicima, a nakon ulaska Hrvatske u NATO savez očekivalo se daljnje intenziviranje te suradnje. Najveći se napredak bilježio u dvostrukom povećanju broja japanskih turista, koji pokazuju sve veće zanimanje za dolazak u Hrvatsku.

U izaslanstvu Društva bili su Ivan Slade Šilović, predsjednik, i Tonči Tadić, potpredsjednik.`,
      en: `President Stjepan Mesić received a delegation of the society, which briefed him on its work and presented him with an honorary membership charter in recognition of his support.

The delegation comprised the society's president, Ivan Slade Šilović, and its vice-president, Tonči Tadić.`,
    },
  },
  {
    slug: 'izlozba-svijet-umjetnost-mir-vukovar-2008',
    division: 'kulturno',
    date: '2008-10-22',
    cover: ['izlozba', 'vukovar'],
    title: {
      hr: 'Izložba „Svijet umjetnost — mir” u Vukovaru',
      en: 'Exhibition "World Art Peace" in Vukovar',
      ja: '「世界・芸術・平和」展 ヴコヴァル',
    },
    excerpt: {
      hr: 'Karavana prijateljstva i mira prošla je hrvatskim gradovima i završila središnjim događajem u Muzeju grada Vukovara.',
      en: 'A caravan of friendship and peace travelled Croatian cities, ending at the Vukovar city museum.',
    },
    body: {
      hr: `Pokroviteljstvo izložbe preuzeo je predsjednik Republike Hrvatske Stjepan Mesić. Izložba se sastojala od dva dijela.

Prvi je dio održan u Japanu u srpnju 2008., gdje je Hrvatska predstavljena kao zemlja partner — zemlja koja se uspješno oporavlja od ratnih razaranja — a predstavljen je i grad Vukovar.

Drugi je dio započeo karavanom prijateljstva i mira koja je posjetila Split, Zadar, Rijeku i Pulu. U svakom je gradu, uz nazočnost gradonačelnika, građana i medija, predstavljen projekt i upućena poruka mira i prijateljstva među narodima.

Karavana je završila u Zagrebu, gdje su umjetnici iz Japana 20. listopada održali radionicu u prostorijama Skupštine Grada Zagreba. Gradonačelnik je umjetnike primio na domjenku, a 21. listopada primio ih je i predsjednik Mesić kao pokrovitelj projekta.

Središnji je događaj bio u srijedu 22. listopada 2008. u Muzeju grada Vukovara — svečano otvaranje, umjetničke radionice, glazbeni program, molitva i misa za mir te puštanje lampiona niz rijeku. Iz Vukovara je odaslana poruka mira cijelome svijetu.

Tiskan je i katalog izložbe s porukama predsjednika RH, veleposlanika RH u Japanu dr. Štambuka, gradonačelnika Zagreba i gradonačelnice Vukovara, predsjednice Društva Nade Caren, te s japanske strane japanskog ministra vanjskih poslova, gradonačelnika Hirošime, Nagasakija i Kyota.

*Nada Caren, predsjednica HJKGD-a*`,
      en: `Under the patronage of the President of Croatia, the exhibition came in two parts: the first held in Japan in July 2008, presenting Croatia and the city of Vukovar; the second a caravan of friendship and peace through Split, Zadar, Rijeka and Pula.

The central event was held on 22 October 2008 at the Vukovar city museum, with workshops, a music programme, a mass for peace and paper lanterns set down the river.`,
    },
  },
  {
    slug: 'ceremonija-mira-hirosima-2008',
    division: 'kulturno',
    date: '2008-08-06',
    cover: ['hirosima', 'zdral', 'sadako'],
    title: {
      hr: 'Ceremonija mira u Hirošimi, 63. obljetnica',
      en: 'Peace ceremony in Hiroshima, 63rd anniversary',
      ja: '広島平和記念式典 63周年',
    },
    excerpt: {
      hr: 'Predstavnici Društva položili su tisuću ždralova ispod spomenika Sadako Sasaki.',
      en: 'Representatives of the society laid a thousand cranes beneath the Sadako Sasaki monument.',
    },
    body: {
      hr: `Na dan 6. kolovoza 2008., na 63. obljetnicu pada atomske bombe na Hirošimu, u sklopu projekta „Tisuću ždralova iz Hrvatske za Hirošimu” svečanoj Ceremoniji mira u Hirošimi prisustvovali su i predstavnici Hrvatsko-japanskog kulturnog i gospodarskog društva.

Predsjednica Društva Nada Caren i gvardijan Zlatko Špehar iz Vukovara tom su prilikom ispod spomenika Sadako Sasaki položili tisuću ždralova koje su izradila djeca osnovnih škola diljem Hrvatske.`,
      en: `On 6 August 2008, the 63rd anniversary of the atomic bombing of Hiroshima, representatives of the society attended the Peace Memorial Ceremony.

The society's president, Nada Caren, and Zlatko Špehar from Vukovar laid a thousand cranes folded by primary school children across Croatia beneath the Sadako Sasaki monument.`,
    },
  },
  {
    slug: 'izlozba-ukiyo-e-stari-grad-2008',
    division: 'kulturno',
    date: '2008-08-10',
    cover: ['ukiyo', 'izlozba'],
    title: {
      hr: 'Ukiyo-e u Starom Gradu na Hvaru',
      en: 'Ukiyo-e in Stari Grad on Hvar',
      ja: 'フヴァル島スタリ・グラードの浮世絵展',
    },
    excerpt: {
      hr: 'Izložba „Ukiyo-e / Slike plutajućeg svijeta” postavljena je u Muzeju Starog Grada od 10. kolovoza do 10. listopada 2008.',
      en: 'The exhibition "Ukiyo-e / Pictures of the Floating World" ran at the Stari Grad museum in 2008.',
    },
    body: {
      hr: `U Muzeju Starog Grada u Starom Gradu na Hvaru, u organizaciji dr. sc. Tonćija Tadića u ime Društva te Veleposlanstva Japana u RH, od 10. kolovoza do 10. listopada 2008. postavljena je izložba ukiyo-e otisaka iz kolekcije Akinsha pod naslovom **„Ukiyo-e / Slike plutajućeg svijeta”**.

Na ulazu u prostore izložbe postavljena je i video-zvučna instalacija „Intima 98” gospođe Mejre Mujičić, inspirirana Japanom.

Izložbu je 16. kolovoza 2008. posjetio i predsjednik Republike Hrvatske Stjepan Mesić.`,
      en: `From 10 August to 10 October 2008 the Stari Grad museum on Hvar showed ukiyo-e prints from the Akinsha collection, under the title "Ukiyo-e / Pictures of the Floating World", organised by Dr Tonči Tadić for the society together with the Embassy of Japan.

The President of Croatia visited the exhibition on 16 August 2008.`,
    },
  },
  {
    slug: 'hrvatsko-japansko-poljska-vecer-2007',
    division: 'kulturno',
    date: '2007-12-11',
    cover: ['vecer', 'koncert'],
    title: {
      hr: 'Hrvatsko-japansko-poljska večer',
      en: 'Croatian-Japanese-Polish evening',
      ja: 'クロアチア・日本・ポーランドの夕べ',
    },
    excerpt: {
      hr: 'U Tribini Grada Zagreba, u suradnji s poljskom udrugom „Mikołaj Kopernik”, održana je zajednička večer triju kultura.',
      en: 'An evening of three cultures was held in Zagreb with the Polish association "Mikołaj Kopernik".',
    },
    body: {
      hr: `11. prosinca 2007. u Tribini Grada Zagreba na Kaptolu Društvo je, u suradnji s Poljskom kulturnom udrugom „Mikołaj Kopernik” iz Zagreba, organiziralo Hrvatsko-japansko-poljsku večer.

Večer su uveličali Davorin Mužinić i Tatjana Blaž.`,
      en: `On 11 December 2007 the society, with the Polish cultural association "Mikołaj Kopernik" of Zagreb, organised a Croatian-Japanese-Polish evening at the City of Zagreb forum.`,
    },
  },
  {
    slug: 'koncert-prijateljstva-2007',
    division: 'kulturno',
    date: '2007-03-08',
    cover: ['koncert', 'zbor'],
    title: {
      hr: 'Koncert prijateljstva u Hrvatskom glazbenom zavodu',
      en: 'Friendship concert at the Croatian Music Institute',
      ja: '友好演奏会',
    },
    excerpt: {
      hr: 'Društvo je 2007. godinu otvorilo sudjelovanjem u organizaciji „Koncerta prijateljstva” u Velikoj dvorani HGZ-a.',
      en: 'The society opened 2007 by co-organising a friendship concert at the Croatian Music Institute.',
    },
    body: {
      hr: `Društvo je 2007. godinu započelo sudjelovanjem u organizaciji „Koncerta prijateljstva”, održanog 8. ožujka 2007. u Velikoj dvorani Hrvatskoga glazbenog zavoda.

Nastupile su Maria Loidl (sopran), Sandra Hrašćanec (mezzosopran) i Naoko Mori (klavirska pratnja).

Izvedena su djela H. Sugiyame, T. Rentaroa, I. Tatsuko, K. Hirai, D. Pejačević, I. Langa, I. Zajca, R. Stolza, F. Lehára, A. Kabilja i A. Steinbachera, kao i popularne bečke (*Wiener Lied*) i zagrebačke popevke.

Svečani pokrovitelj koncerta bilo je Veleposlanstvo Japana u RH, a koncert su omogućili Gradski ured za kulturu Grada Zagreba, Austrijski kulturni forum, Grad Beč te Hrvatsko-japansko kulturno i gospodarsko društvo.`,
      en: `The society opened 2007 by co-organising a friendship concert on 8 March 2007 in the main hall of the Croatian Music Institute, with Maria Loidl (soprano), Sandra Hrašćanec (mezzo-soprano) and Naoko Mori (piano).

The concert was held under the patronage of the Embassy of Japan, supported by the City of Zagreb, the Austrian Cultural Forum and the City of Vienna.`,
    },
  },
  {
    slug: 'pet-godina-drustva-2006',
    division: 'gospodarsko',
    date: '2006-12-15',
    cover: ['clanovi', 'proslava'],
    title: {
      hr: 'Pet godina Društva',
      en: 'Five years of the society',
      ja: '協会設立五周年',
    },
    excerpt: {
      hr: 'Društvo je proslavilo pet godina rada svečanim programom u Tribini grada Zagreba na Kaptolu.',
      en: 'The society marked five years of work with a programme at the City of Zagreb forum.',
    },
    body: {
      hr: `Hrvatsko-japansko društvo proslavilo je pet godina svoje aktivnosti 15. prosinca 2006. uz svečani program u Tribini grada Zagreba na Kaptolu.

Program je vodila Lejdi Oreb, a sudjelovale su Mayumi Kamei i Barbara Othman. Svojom su nazočnošću proslavu uveličali g. Tetsuhisa Shirakawa, veleposlanik Japana u Hrvatskoj, Borislav Vučković, izaslanik predsjednika Hrvatske, i Željko Zaninović, predstavnik ureda gradonačelnika Grada Zagreba.

Projekt „Tisuću ždralova iz Hrvatske za Hirošimu 2006.” te je godine uključio i škole: OŠ Sveti Đurđ, OŠ Ivana Mažuranića u Zagrebu, OŠ Sesvete i OŠ „Stjepan Radić” u Čaglinu.`,
      en: `The society marked five years of activity on 15 December 2006 with a programme at the City of Zagreb forum on Kaptol, attended by the Ambassador of Japan, an envoy of the President of Croatia and a representative of the Mayor of Zagreb.`,
    },
  },
];

const insertPost = db.prepare(
  `INSERT INTO posts (slug, division, category, status, published_at, cover_id, title, excerpt, body, tags, source_url, created_at, updated_at)
   VALUES (?,?,?, 'published', ?,?,?,?,?,?,?,?,?)
   ON CONFLICT(slug) DO UPDATE SET
     division = excluded.division, published_at = excluded.published_at,
     cover_id = excluded.cover_id, title = excluded.title,
     excerpt = excluded.excerpt, body = excluded.body, updated_at = excluded.updated_at`,
);

for (const p of POSTS) {
  insertPost.run(
    p.slug,
    p.division,
    p.category || 'vijesti',
    iso(p.date),
    p.cover ? findImage(...p.cover) : null,
    J(p.title),
    J(p.excerpt),
    J(p.body),
    J(p.tags || []),
    'https://www.hjkgd.hr/',
    now(),
    now(),
  );
}
console.log(`· ${POSTS.length} objava`);

/* ---------- pages ------------------------------------------------------- */

let blockSeq = 0;
const block = (type, data) => ({ id: `s${(blockSeq++).toString(36)}`, type, data });

const upsertPage = db.prepare(
  `INSERT INTO pages (slug, division, status, title, blocks, seo, nav_order, created_at, updated_at)
   VALUES (?,?, 'published', ?,?,?,?,?,?)
   ON CONFLICT(division, slug) DO UPDATE SET
     title = excluded.title, blocks = excluded.blocks, seo = excluded.seo,
     status = excluded.status, updated_at = excluded.updated_at`,
);

// The INSERT lists (slug, division); the helper takes (division, slug) so the
// call sites read naturally.
const page = (division, slug, title, blocks, seo = {}, navOrder = 0) =>
  upsertPage.run(slug, division, J(title), J(blocks), J(seo), navOrder, now(), now());

// Pages are fully described by this seed, and the site layout changed, so
// rebuild them from scratch rather than leaving orphans from the old routes.
// (Posts, sections, media and settings are upserted and are never dropped.)
// On a database with content this is only reached with --overwrite.
db.prepare('DELETE FROM pages').run();

const imgGospodarstvo = findImage('bundek', 'vrt', 'tresnja', 'veleposlanik');
const imgKultura = findImage('zdral', 'origami', 'misa', 'izlozba');
// Chosen by hand, not by keyword: these are the pictures a visitor meets first, and
// findImage() would quietly hand them to whatever file happened to sort first.
// The fragment search stays as the fallback so a database without them still renders.
const imgHero = imageNamed('nadajapan_08.jpg') ?? findImage('tresnja', 'bundek', 'zbor', 'vrt') ?? imgGospodarstvo;
const imgKulturaHome = imageNamed('cvjetni8.gif') ?? imgKultura;
const imgZdralovi = imageNamed('nadajapan_04.jpg') ?? imgKultura;

/* --- the one home page ------------------------------------------------- */

page(
  'site',
  'index',
  { hr: 'Naslovnica', en: 'Home', ja: 'ホーム' },
  [
    block('hero', {
      eyebrow: { hr: 'OD 2001.', en: 'SINCE 2001', ja: '2001年より' },
      heading: {
        hr: 'Hrvatska i Japan,\ndesetljeća prijateljstva',
        en: 'Croatia and Japan,\ndecades of friendship',
        ja: 'クロアチアと日本、\n数十年にわたる友情',
      },
      lead: {
        hr: 'Dobrovoljno društvo koje od 2001. povezuje dvije zemlje — u kulturi i u gospodarstvu, u znanosti i u sportu.',
        en: 'A voluntary society connecting the two countries since 2001 — in culture and business, in science and sport.',
        ja: '2001年以来、文化と経済、学術とスポーツを通じて両国をつなぐ市民団体です。',
      },
      image: imgHero,
      ctaLabel: { hr: 'O društvu', en: 'About us', ja: '協会について' },
      ctaHref: '/hr/o-nama',
      showScroll: true,
    }),

    block('intro', {
      eyebrow: { hr: 'TKO SMO', en: 'WHO WE ARE', ja: '私たちについて' },
      body: {
        hr: 'Hrvatsko-japansko kulturno i gospodarsko društvo osnovano je u lipnju 2001. u Zagrebu. Radimo u dva smjera koja se stalno prepliću — **kulturnom** i **gospodarskom** — a većina članova radi dobrovoljno, u svoje slobodno vrijeme.\n\nPripremamo izložbe, radionice i koncerte, posredujemo poslovne kontakte, potičemo znanstvenu razmjenu i vodimo projekt „Tisuću ždralova iz Hrvatske za Hirošimu”.',
        en: 'The Croatian-Japanese Cultural and Economic Society was founded in Zagreb in June 2001. We work in two directions that constantly overlap — **culture** and **business** — and most members work voluntarily, in their own time.',
        ja: 'クロアチア日本文化経済協会は2001年6月、ザグレブで設立されました。文化と経済という二つの方向で活動し、その多くを会員のボランティアが支えています。',
      },
      ctaLabel: { hr: 'Više o društvu', en: 'More about us', ja: '詳しく見る' },
      ctaHref: '/hr/o-nama',
      tone: 'plain',
    }),

    // Ovdje smiju stajati samo podaci koji doista stoje: radne sekcije jos
    // nisu ustrojene, a bilteni se dugo nisu pisali.
    block('statBand', {
      items: [
        { value: '2001', label: { hr: 'Osnovano u Zagrebu', en: 'Founded in Zagreb', ja: 'ザグレブにて設立' } },
        { value: '30+', label: { hr: 'Godina diplomatskih odnosa', en: 'Years of diplomatic relations', ja: '外交関係樹立からの年数' } },
        { value: '1000', label: { hr: 'Ždralova za Hirošimu, svake godine', en: 'Cranes for Hiroshima, every year', ja: '毎年、広島へ千羽鶴' } },
        { value: '15', label: { hr: 'Gradova u projektu ždralova', en: 'Towns in the cranes project', ja: '千羽鶴の取り組みに参加した都市' } },
      ],
      tone: 'deep',
    }),

    // The two domains: same page, same type, clearly separated by colour.
    block('domainBand', {
      division: 'gospodarsko',
      eyebrow: { hr: 'GOSPODARSTVO', en: 'BUSINESS', ja: '経済' },
      heading: {
        hr: 'Povezujemo tvrtke,\ninstitucije i znanstvenike.',
        en: 'Connecting companies,\ninstitutions and researchers.',
        ja: '企業・機関・研究者をつなぐ。',
      },
      body: {
        hr: 'Posredujemo kontakte između hrvatskih i japanskih tvrtki, pratimo ulaganja i otvaramo vrata onima koji prvi put dolaze na drugo tržište.',
        en: 'We broker contacts between Croatian and Japanese companies, follow investment, and open doors for those entering the other market for the first time.',
        ja: '両国企業の橋渡し、投資動向の把握、初進出企業の支援を行います。',
      },
      image: imgGospodarstvo,
      items: [
        {
          title: { hr: 'Poslovni kontakti', en: 'Business contacts' },
          text: { hr: 'Posredovanje i praktična pomoć pri ulasku na drugo tržište.' },
        },
        {
          title: { hr: 'Znanstvena razmjena', en: 'Scientific exchange' },
          text: { hr: 'Studenti, znanstvenici i gostujući predavači u oba smjera.' },
          href: '/hr/sekcije/znanstvena',
        },
        {
          title: { hr: 'Japanski vrt na Bundeku', en: 'The Japanese garden at Bundek' },
          text: { hr: 'Projekt koji vodimo uz potporu japanskih tvrtki u Hrvatskoj.' },
        },
      ],
      ctaLabel: { hr: 'Gospodarstvo', en: 'Business', ja: '経済' },
      ctaHref: '/hr/gospodarstvo',
      imageSide: 'right',
    }),

    block('domainBand', {
      division: 'kulturno',
      eyebrow: { hr: 'KULTURA', en: 'CULTURE', ja: '文化' },
      heading: {
        hr: 'Izložbe, radionice\ni tisuću ždralova.',
        en: 'Exhibitions, workshops\nand a thousand cranes.',
        ja: '展覧会、教室、そして千羽鶴。',
      },
      body: {
        hr: 'Više od dvadeset godina izložbi, radionica origamija, koncerata i predavanja — i projekt koji hrvatsku djecu svake godine povezuje s Parkom mira u Hirošimi.',
        en: 'Over twenty years of exhibitions, origami workshops, concerts and lectures — and a project connecting Croatian schoolchildren with the Peace Park in Hiroshima each year.',
        ja: '二十年以上の展覧会、折り紙教室、演奏会、講演会。そして毎年、子どもたちと広島平和記念公園をつなぐ取り組み。',
      },
      image: imgKulturaHome,
      items: [
        {
          title: { hr: 'Tisuću ždralova za Hirošimu', en: 'A thousand cranes for Hiroshima' },
          text: { hr: 'Radionice u školama diljem Hrvatske, svake godine od 2005.' },
          href: '/hr/zdralovi',
        },
        {
          title: { hr: 'Origami', en: 'Origami' },
          text: { hr: 'Radionice i tečajevi u školama.' },
          href: '/hr/sekcije/origami',
        },
        {
          title: { hr: 'Izložbe i koncerti', en: 'Exhibitions and concerts' },
          text: { hr: 'Od ukiyo-e otisaka do koncerata uz obljetnice diplomatskih odnosa.' },
        },
      ],
      ctaLabel: { hr: 'Kultura', en: 'Culture', ja: '文化' },
      ctaHref: '/hr/kultura',
      imageSide: 'left',
    }),

    block('newsList', {
      eyebrow: { hr: 'NOVOSTI', en: 'NEWS', ja: 'ニュース' },
      heading: { hr: 'Što se događa', en: "What's happening", ja: '最新情報' },
      limit: 6,
      scope: 'all',
      layout: 'cards',
      showAllLink: true,
      tone: 'alt',
    }),

    // Blok sa sekcijama namjerno izostavljen: radne sekcije jos nisu
    // ustrojene, pa bi popis starih voditelja djelovao kao da su aktivni.
    // Sadrzaj sekcija ostaje u bazi i vraca se dodavanjem bloka u CMS-u.

    block('cta', {
      heading: { hr: 'Pridružite nam se', en: 'Join us', ja: 'ご参加ください' },
      text: {
        hr: 'Radionice, izložbe i izleti otvoreni su za sve. Otvoreni smo i za suradnju s tvrtkama i institucijama.',
        en: 'Workshops, exhibitions and outings are open to everyone, and we welcome cooperation with companies and institutions.',
      },
      ctaLabel: { hr: 'Kontakt', en: 'Contact', ja: 'お問い合わせ' },
      ctaHref: '/hr/kontakt',
      tone: 'deep',
    }),
  ],
  {
    hr: 'Hrvatsko-japansko kulturno i gospodarsko društvo povezuje Hrvatsku i Japan u kulturi, gospodarstvu, znanosti i sportu. Osnovano 2001. u Zagrebu.',
  },
);

/* --- domain landing pages ---------------------------------------------- */

page(
  'gospodarsko',
  'index',
  { hr: 'Gospodarstvo', en: 'Business', ja: '経済' },
  [
    block('pageHeader', {
      eyebrow: { hr: 'GOSPODARSTVO', en: 'BUSINESS', ja: '経済' },
      heading: {
        hr: 'Hrvatska i Japan, povezani poslom',
        en: 'Croatia and Japan, connected by business',
        ja: 'ビジネスでつながるクロアチアと日本',
      },
      lead: {
        hr: 'Posredujemo kontakte, pratimo ulaganja i otvaramo vrata tvrtkama koje prvi put dolaze na drugo tržište.',
        en: 'We broker contacts, follow investment and open doors for companies entering the other market for the first time.',
      },
    }),
    block('cardGrid', {
      eyebrow: { hr: 'ŠTO RADIMO', en: 'WHAT WE DO', ja: '事業内容' },
      heading: { hr: 'Područja suradnje', en: 'Areas of cooperation', ja: '協力分野' },
      columns: 3,
      items: [
        {
          title: { hr: 'Poslovni kontakti', en: 'Business contacts' },
          text: { hr: 'Povezujemo hrvatske i japanske tvrtke te pomažemo onima koji prvi put ulaze na drugo tržište.' },
        },
        {
          title: { hr: 'Znanstvena razmjena', en: 'Scientific exchange' },
          text: { hr: 'Razmjena studenata, znanstvenika i gostujućih predavača, uz zajedničke projekte i objave.' },
          href: '/hr/sekcije/znanstvena',
        },
        {
          title: { hr: 'Zajednički projekti', en: 'Joint projects' },
          text: { hr: 'Japanski vrt na Bundeku, suhi zen vrt u Botaničkom vrtu i druga trajna obilježja prijateljstva.' },
        },
        {
          title: { hr: 'Obljetnice i protokol', en: 'Anniversaries and protocol' },
          text: { hr: 'Obilježavanje obljetnica diplomatskih odnosa i prijateljstva Zagreba i Kyota.' },
        },
        {
          title: { hr: 'Gostovanja i posjeti', en: 'Visits and delegations' },
          text: { hr: 'Susreti s gostima iz Japana i suradnja s veleposlanstvima dviju zemalja.' },
        },
        {
          title: { hr: 'Savjetovanje', en: 'Advice' },
          text: { hr: 'Praktična pomoć građanima i tvrtkama u kontaktu s drugom zemljom.' },
        },
      ],
      tone: 'plain',
    }),
    block('featureBand', {
      eyebrow: { hr: 'PROJEKT', en: 'PROJECT', ja: 'プロジェクト' },
      heading: { hr: 'Japanski vrt na Bundeku', en: 'The Japanese garden at Bundek', ja: 'ブンデクの日本庭園' },
      body: {
        hr: 'Prvi japanski vrt u Zagrebu nastaje uz potporu japanskih tvrtki koje posluju u Hrvatskoj, među njima JTI i Toyote. Uz vrt je posađeno i dvadeset japanskih trešanja — dar Japana Hrvatskoj povodom dvadeset godina diplomatskih odnosa.',
        en: 'The first Japanese garden in Zagreb is being built with the support of Japanese companies operating in Croatia, among them JTI and Toyota.',
      },
      image: imgGospodarstvo,
      ctaLabel: { hr: 'Pročitaj više', en: 'Read more', ja: '詳しく見る' },
      ctaHref: '/hr/vijesti/sirenje-japanskog-vrta-toyota-jti-2020',
      imageSide: 'right',
    }),
    block('newsList', {
      eyebrow: { hr: 'NOVOSTI', en: 'NEWS', ja: 'ニュース' },
      heading: { hr: 'Iz gospodarstva', en: 'From business', ja: '経済分野より' },
      limit: 3,
      scope: 'division',
      layout: 'cards',
      showAllLink: true,
      tone: 'plain',
    }),
    block('cta', {
      heading: { hr: 'Želite surađivati?', en: 'Interested in working together?' },
      text: { hr: 'Javite nam se — posredujemo kontakte i pomažemo tvrtkama na oba tržišta.' },
      ctaLabel: { hr: 'Kontakt', en: 'Contact', ja: 'お問い合わせ' },
      ctaHref: '/hr/kontakt',
      tone: 'deep',
    }),
  ],
  { hr: 'Gospodarski dio rada Hrvatsko-japanskog kulturnog i gospodarskog društva.' },
);

page(
  'kulturno',
  'index',
  { hr: 'Kultura', en: 'Culture', ja: '文化' },
  [
    block('pageHeader', {
      eyebrow: { hr: 'KULTURA', en: 'CULTURE', ja: '文化' },
      heading: {
        hr: 'Izložbe, radionice i tisuću ždralova',
        en: 'Exhibitions, workshops and a thousand cranes',
        ja: '展覧会、教室、そして千羽鶴',
      },
      lead: {
        hr: 'Više od dvadeset godina predstavljamo japansku kulturu u Hrvatskoj i hrvatsku u Japanu.',
        en: 'For over twenty years we have presented Japanese culture in Croatia and Croatian culture in Japan.',
      },
    }),
    block('featureBand', {
      eyebrow: { hr: 'NAŠ PROJEKT', en: 'OUR PROJECT', ja: '私たちの取り組み' },
      heading: {
        hr: 'Tisuću ždralova iz Hrvatske za Hirošimu',
        en: 'A Thousand Cranes from Croatia for Hiroshima',
        ja: 'クロアチアから広島へ 千羽鶴',
      },
      body: {
        hr: 'Sve je počelo od djevojčice Sadako. Po japanskoj legendi, tko napravi tisuću papirnatih ždralova ostvari svoju želju. Od 2005. djeca iz hrvatskih škola svake godine izrađuju ždralove koji se polažu ispod spomenika Sadako Sasaki u Parku mira u Hirošimi.',
        en: 'It began with a girl named Sadako. Since 2005, children from Croatian schools have folded cranes each year, laid beneath the Sadako Sasaki monument in the Hiroshima Peace Park.',
      },
      image: imgZdralovi,
      ctaLabel: { hr: 'O projektu', en: 'About the project', ja: '詳しく見る' },
      ctaHref: '/hr/zdralovi',
      imageSide: 'left',
    }),
    block('newsList', {
      eyebrow: { hr: 'DOGAĐANJA', en: 'EVENTS', ja: '催し' },
      heading: { hr: 'Iz kulture', en: 'From culture', ja: '文化分野より' },
      limit: 6,
      scope: 'division',
      layout: 'cards',
      showAllLink: true,
      tone: 'plain',
    }),
  ],
  { hr: 'Kulturni dio rada Hrvatsko-japanskog kulturnog i gospodarskog društva.' },
);

/* --- shared pages ------------------------------------------------------- */

page(
  'site',
  'o-nama',
  { hr: 'O društvu', en: 'About', ja: '協会について' },
  [
    block('pageHeader', {
      eyebrow: { hr: 'O DRUŠTVU', en: 'ABOUT', ja: '協会について' },
      heading: { hr: 'O društvu', en: 'About the society', ja: '協会について' },
      lead: {
        hr: 'Dobrovoljna udruga građana koji razvijaju hrvatsko-japanske odnose u kulturi, gospodarstvu, znanosti i sportu.',
        en: 'A voluntary association developing Croatian-Japanese relations in culture, business, science and sport.',
      },
    }),
    block('richText', {
      body: {
        hr: `Naše je Društvo dobrovoljna udruga građana koji žele i nastoje razvijati hrvatsko-japanske odnose i suradnju u području kulture, gospodarstva, znanosti i sporta.

Osnivači i najistaknutiji članovi pokazivali su zanimanje za Japan i prije osnutka Društva, a mnogi su od njih bili uključeni u različite oblike suradnje s Japanom.

Neposredan poticaj za osnivanje Društva bilo je sudjelovanje i osvajanje zlatne medalje za Hrvatsku na Svjetskoj izložbi **„Japan Flora 2000”**. Na izložbi je predstavljen projekt „Primoštenski vinogradi — Primoštenska kamena čipka”, s kamenjem iz endemskog vrta na Velebitu i s jadranske obale. Nagradu su osvojili Nada Caren, Dragutin Kiš i Zvonko Pongrac, a izložbu je posjetilo oko sedam milijuna posjetitelja.

Sjedište je Društva u Zagrebu, a postoji i podružnica u Zadru. Većina članova radi dobrovoljno, u svoje slobodno vrijeme.

## Što radimo

Društvo priprema izložbe, radionice, koncerte i sportska događanja, predstavlja filmsku umjetnost te razvija druge oblike kulturne i gospodarske suradnje između Hrvatske i Japana. Organizira susrete s gostima iz Japana, sudjeluje u dobrotvornim prodajnim izložbama, unapređuje razmjenu ideja između građana dviju zemalja te im pruža savjete i druge oblike pomoći.

Otvoreni smo za suradnju sa svima koji nam se pridruže. Vaša razmišljanja, prijedlozi i ponude su nam dobrodošli.`,
        en: `The society is a voluntary association of citizens developing Croatian-Japanese relations and cooperation in culture, business, science and sport.

The immediate impulse for founding it was Croatia's gold medal at the **Japan Flora 2000** world exhibition, with the project "Primošten vineyards — Primošten stone lace", won by three enthusiasts: Nada Caren, Dragutin Kiš and Zvonko Pongrac.

The society is based in Zagreb, with a branch in Zadar. Most members work voluntarily, in their own time.`,
      },
      width: 'prose',
      tone: 'plain',
    }),
    block('cardGrid', {
      eyebrow: { hr: 'VODSTVO', en: 'LEADERSHIP', ja: '役員' },
      heading: { hr: 'Vodstvo društva', en: 'Leadership', ja: '協会の運営' },
      columns: 3,
      items: [
        { title: { hr: 'Martina Rakić' }, meta: { hr: 'Predsjednica', en: 'President' } },
        { title: { hr: 'Marta Butorac' }, meta: { hr: 'Potpredsjednica', en: 'Vice-president' } },
        { title: { hr: 'Krešimir Rajki' }, meta: { hr: 'Potpredsjednik', en: 'Vice-president' } },
        { title: { hr: 'Neno Rakić' }, meta: { hr: 'Tajnik', en: 'Secretary' } },
        {
          title: { hr: 'Nada Caren' },
          meta: {
            hr: 'Osnivačica i počasna članica',
            en: 'Founder and honorary member',
          },
          text: {
            hr: 'Prva predsjednica Društva i utemeljiteljica projekta „Tisuću ždralova iz Hrvatske za Hirošimu”.',
            en: 'First president of the society and founder of "A Thousand Cranes from Croatia for Hiroshima".',
          },
        },
        {
          title: { hr: 'Počasni članovi', en: 'Honorary members' },
          meta: { hr: '', en: '' },
          text: {
            hr: 'Mayumi Kamei, Filip Blekić, Patrik Ćubela, Tomislav Gajčević, Dragica Jedvaj, Anica Vlašić Anić.',
          },
        },
      ],
      tone: 'alt',
    }),
    block('timeline', {
      eyebrow: { hr: 'KRONOLOGIJA', en: 'TIMELINE', ja: '沿革' },
      heading: { hr: 'Odabrani trenuci', en: 'Selected moments', ja: '主な出来事' },
      items: [
        { date: '2000.', title: { hr: 'Zlatna medalja na „Japan Flora 2000”' }, text: { hr: 'Projekt Primoštenskih vinograda osvaja zlato na svjetskoj izložbi u Japanu — neposredan poticaj za osnivanje Društva.' } },
        { date: '2001.', title: { hr: 'Osnutak Društva u Zagrebu' }, text: { hr: 'Društvo je osnovano u lipnju 2001.' } },
        { date: '2005.', title: { hr: 'Počinje projekt tisuću ždralova' }, text: { hr: 'U povodu 60. obljetnice pada atomske bombe na Hirošimu.' } },
        { date: '2012.', title: { hr: 'Trešnje na Bundeku' }, text: { hr: 'Dvadeset japanskih trešanja, dar Japana Hrvatskoj za dvadeset godina diplomatskih odnosa.' } },
        { date: '2014.', title: { hr: 'Priznanje japanskog ministra vanjskih poslova' }, text: { hr: 'Društvu je uručeno priznanje za doprinos prijateljskim odnosima dviju zemalja.' } },
        { date: '2023.', title: { hr: 'Suhi zen vrt u Botaničkom vrtu' }, text: { hr: 'Uz 30. obljetnicu diplomatskih odnosa Hrvatske i Japana.' } },
      ],
      tone: 'plain',
    }),
  ],
  {},
  1,
);

page(
  'kulturno',
  'zdralovi',
  { hr: 'Tisuću ždralova', en: 'A Thousand Cranes', ja: '千羽鶴' },
  [
    block('pageHeader', {
      eyebrow: { hr: 'PROJEKT OD 2005.', en: 'A PROJECT SINCE 2005', ja: '2005年から' },
      heading: {
        hr: 'Tisuću ždralova iz Hrvatske za Hirošimu',
        en: 'A Thousand Cranes from Croatia for Hiroshima',
        ja: 'クロアチアから広島へ 千羽鶴',
      },
      lead: {
        hr: 'Težnja hrvatske djece da se priključe japanskoj djeci, ali i djeci svijeta, u zauzimanju za mir.',
        en: 'Croatian children joining children in Japan and around the world in working for peace.',
      },
    }),
    block('richText', {
      body: {
        hr: `Sve je počelo od djevojčice **Sadako**, koja je umirala od leukemije kao posljedice pada atomske bombe na Hirošimu. Po japanskoj legendi, tko napravi tisuću papirnatih ždralova ostvari svoju želju — njezina je bila da ozdravi i živi.

Sadako je uspjela napraviti 644 ždrala. Njezini su prijatelji nastavili izradu do tisuću, a to danas čine djeca diljem svijeta i svi koji se na taj način simbolično priključuju težnji za mirom.

Projekt je 2005. pokrenula Origami sekcija Društva, u povodu 60. obljetnice pada atomske bombe.

## Kako teče godina

Tijekom proljeća članovi Društva drže origami radionice u osnovnim školama diljem Hrvatske. Ždralovi se potom okupljaju na završnom druženju — najčešće na Cvjetnom trgu u Zagrebu — i odatle putuju u Japan, gdje se 6. kolovoza polažu ispod spomenika Sadako Sasaki u Parku mira u Hirošimi.

## Tko sudjeluje

U projektu sudjeluju djeca iz velikog broja hrvatskih gradova — osobito Vukovara, „naše Hirošime”, te Zagreba, Dubrovnika, Zadra, Šibenika, Rijeke, Pule, Siska, Karlovca, Svetog Đurđa, Šenkovca, Osijeka, Đakova, Buzeta i Vinice.

Uz izradu ždralova postoji i duhovna povezanost s Biskupijom Hirošime. Prva sveta misa na tu nakanu slavljena je 2005. u Župi sv. Antuna Padovanskog, a slijedile su mise u Župi sv. Josipa, u Vukovaru, u Hirošimi i u zagrebačkoj katedrali.`,
        en: `It began with **Sadako**, a girl dying of leukaemia caused by the atomic bombing of Hiroshima. Japanese legend holds that anyone who folds a thousand paper cranes is granted a wish; hers was to recover and live.

She managed 644 cranes. Her friends completed the thousand, and children around the world have continued the practice since.

The project was started in 2005 by the society's Origami section, marking the 60th anniversary of the bombing.

Each spring, members hold origami workshops in primary schools across Croatia. The cranes are gathered at a closing event — usually on Cvjetni trg in Zagreb — and travel to Japan, where on 6 August they are laid beneath the Sadako Sasaki monument in the Hiroshima Peace Park.`,
        ja: `広島の原爆により白血病を患った少女、禎子さんの物語から始まりました。千羽の鶴を折れば願いが叶うという言い伝えに従い、禎子さんは644羽を折りました。友人たちが千羽まで折り継ぎ、その営みは今も世界中の子どもたちに受け継がれています。

2005年、被爆60周年を機に、協会の折り紙部会がこの取り組みを始めました。`,
      },
      width: 'prose',
      tone: 'plain',
    }),
    block('timeline', {
      eyebrow: { hr: 'KRONOLOGIJA', en: 'TIMELINE', ja: '沿革' },
      heading: { hr: 'Godine projekta', en: 'Years of the project', ja: '歩み' },
      items: [
        { date: '2005.', title: { hr: 'Projekt počinje' }, text: { hr: 'Origami sekcija pokreće projekt u povodu 60. obljetnice pada atomske bombe na Hirošimu.' } },
        { date: '2006.', title: { hr: 'Škole se priključuju' }, text: { hr: 'OŠ Sveti Đurđ, OŠ Ivana Mažuranića, OŠ Sesvete i OŠ „Stjepan Radić” iz Čaglina.' } },
        { date: '2007.', title: { hr: 'Radionice diljem zemlje' }, text: { hr: 'Vukovar, Bjelovar, Sisak, Šibenik, Knin, Murter, Pirovac, Unešić, Čiovo, Božjakovina, Đakovo, Karlovac i Rijeka.' } },
        { date: '2008.', title: { hr: '63. obljetnica' }, text: { hr: 'Nada Caren i Zlatko Špehar polažu tisuću ždralova ispod spomenika Sadako Sasaki.' } },
        { date: '2010.', title: { hr: '1001 ždral iz Vinice' }, text: { hr: 'Nastavnice iz Vinice samoinicijativno održavaju radionice i donose točno 1001 ždrala.' } },
        { date: '2012.', title: { hr: 'Veleposlanik na Cvjetnom trgu' }, text: { hr: 'Japanski veleposlanik Masaro Tsuji pridružuje se radionici i sam presavija ždrala.' } },
      ],
      tone: 'alt',
    }),
    block('cta', {
      heading: { hr: 'Želite da vaša škola sudjeluje?', en: 'Want your school to take part?' },
      text: { hr: 'Rado dolazimo održati radionicu. Javite nam se.' },
      ctaLabel: { hr: 'Kontakt', en: 'Contact', ja: 'お問い合わせ' },
      ctaHref: '/hr/kontakt',
      tone: 'deep',
    }),
  ],
  {},
  2,
);

page(
  'site',
  'bilteni',
  { hr: 'Bilteni', en: 'Bulletins', ja: '会報' },
  [
    block('pageHeader', {
      eyebrow: { hr: 'PUBLIKACIJE', en: 'PUBLICATIONS', ja: '刊行物' },
      heading: { hr: 'Godišnji bilteni', en: 'Annual bulletins', ja: '年次会報' },
      lead: {
        hr: 'Društvo svake godine objavljuje bilten s pregledom rada. Arhiva seže do 2007. godine.',
        en: 'The society publishes an annual bulletin reviewing its work. The archive reaches back to 2007.',
      },
    }),
    block('publicationList', { limit: 0, tone: 'plain' }),
  ],
  {},
  // Iza Vijesti (30) u izborniku; "O drustvu" je na 1, odjeli na 20 i 21.
  40,
);

page(
  'site',
  'kontakt',
  { hr: 'Kontakt', en: 'Contact', ja: 'お問い合わせ' },
  [
    // The page used to print the address three times before a visitor had scrolled
    // once — in this lead, in the card below it, and again in "Podaci Društva". The
    // lead is now an invitation, which is what a contact page opens with; the address
    // survives exactly once, in the details list.
    block('pageHeader', {
      eyebrow: { hr: 'KONTAKT', en: 'CONTACT', ja: 'お問い合わせ' },
      heading: { hr: 'Javite nam se', en: 'Get in touch', ja: 'ご連絡ください' },
      lead: {
        hr: 'Pišite nam s prijedlogom, upitom ili željom da se pridružite — rado ćemo odgovoriti.',
        en: 'Write to us with a proposal, a question, or to join — we will gladly reply.',
        ja: 'ご提案・ご質問・入会のご希望など、お気軽にご連絡ください。',
      },
    }),
    // Society details first, embassies after: a visitor who opens "Kontakt" is almost
    // always looking for us, not for somebody else's switchboard.
    block('richText', {
      heading: { hr: 'Podaci Društva', en: 'Society details', ja: '協会情報' },
      body: {
        hr: `- **Osnovano:** lipanj 2001., Zagreb
- **Adresa:** Joze Martinovića 11, 10000 Zagreb
- **E-mail:** hjkgd.udruga@gmail.com
- **OIB:** 42485065883
- **IBAN:** HR9823600001103305706 — za uplatu članarine`,
        en: `- **Founded:** June 2001, Zagreb
- **Address:** Joze Martinovića 11, 10000 Zagreb
- **E-mail:** hjkgd.udruga@gmail.com
- **OIB (tax identification number):** 42485065883
- **IBAN:** HR9823600001103305706 — for membership fees`,
      },
      width: 'prose',
      tone: 'plain',
    }),
    block('contactBlock', {
      heading: { hr: 'Veleposlanstva i institucije', en: 'Embassies and institutions', ja: '大使館・関係機関' },
      items: [
        {
          title: { hr: 'Veleposlanstvo Japana u Hrvatskoj', en: 'Embassy of Japan in Croatia', ja: '在クロアチア日本国大使館' },
          address: 'Boškovićeva 2, 10000 Zagreb',
          phone: '+385-1-487 06 50',
          fax: '+385-1-466 73 34',
          url: 'https://www.hr.emb-japan.go.jp',
        },
        {
          title: { hr: 'Veleposlanstvo RH u Japanu', en: 'Embassy of Croatia in Japan', ja: '在日クロアチア共和国大使館' },
          address: '3-3-10 Hiroo, Shibuya-ku, Tokyo 150-0012',
          phone: '+81-3-5469-3014',
          fax: '+81-3-5469-3015',
        },
        {
          title: { hr: 'Japansko-hrvatsko društvo, Tokyo', en: 'Japan-Croatia Society, Tokyo', ja: '日本クロアチア協会' },
          address: '4-17-8-305 Ebisu, Shibuya-ku, Tokyo 150-0013',
          phone: '+81-3-5612-7163',
          fax: '+81-3-5612-7164',
        },
        {
          title: { hr: 'Ministarstvo vanjskih i europskih poslova', en: 'Ministry of Foreign and European Affairs' },
          address: 'Trg N. Š. Zrinskog 7-8, 10000 Zagreb',
          phone: '+385-1-456 98 28',
          url: 'https://mvep.gov.hr',
        },
      ],
      tone: 'alt',
    }),
  ],
  {},
  9,
);

const pageCount = db.prepare('SELECT COUNT(*) AS n FROM pages').get().n;
console.log(`· ${pageCount} stranica`);

db.exec('COMMIT;');
db.close();

console.log('');
console.log('Gotovo. Prijava u CMS:');
console.log(userExists ? '  postojeći račun, lozinka nije mijenjana' : `  ${adminEmail} / ${adminPassword}`);
console.log('  http://localhost:3000/admin');
