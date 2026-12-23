# HJKGD — nova stranica + CMS

Moderni remake stranice Hrvatsko-japanskog kulturnog i gospodarskog društva,
sa sustavom za uređivanje sadržaja. Sav sadržaj preuzet je sa stare
`hjkgd.hr` (vidi `../hjkgd_scrape`) i prebačen u bazu.

```bash
npm install
npm run seed      # napuni praznu bazu sadržajem stare stranice
npm run dev       # http://localhost:3000
```

CMS: **http://localhost:3000/admin** — `admin@hjkgd.hr` / `hjkgd2026`
(za drugu lozinku prije prvog `npm run seed` napravite `.env.local`, vidi
`.env.example`; za kasniju promjenu vidi „Lozinka”). Potreban je Node 24.

## Dva područja

Društvo ima dva javna lica. Cijela stranica je jedan identitet (bijela, gotovo
crna i crvena iz logotipa, font Manrope), a područja se razlikuju po znaku i
nijansi crvene.

| | Gospodarstvo | Kultura |
|---|---|---|
| Ruta | `/hr/gospodarstvo` | `/hr/kultura` |
| Ključ u bazi | `gospodarsko` | `kulturno` |
| Znak | prsten | puni krug |
| Crvena | tamnija, `#8f1611` | iz logotipa, `#da251c` |
| Odjeli | Gospodarska, Znanstvena | Kulturno-umjetnička, Origami, Sportska, Planinarska |

Boje, znak i tekstovi su **podaci** u `src/config/divisions.ts`. Za treće
područje treba dodati unos ondje (i u tip `DivisionSlug`), stavku u
`src/config/nav.ts` i opciju u bloku `domainBand` u `src/blocks/schemas.ts`.

Naslovnica `/hr` je zajednička i prikazuje oba područja.

## Javne adrese

| Adresa | Što je |
|---|---|
| `/hr` | naslovnica |
| `/hr/gospodarstvo`, `/hr/kultura` | naslovnice područja |
| `/hr/<stranica>` | stranica iz CMS-a |
| `/hr/odjeli/<odjel>` | odjel (stara `/hr/sekcije/...` trajno preusmjerava) |
| `/hr/vijesti`, `/hr/vijesti/<objava>` | vijesti |

Zajednička stranica objavljena u CMS-u sama dođe u glavni izbornik, osim ako
joj se isključi „Prikaži u izborniku”.

## Jezici

`hr` (zadani) / `en` / `ja`, isto kao stara stranica — `/hr/...`, `/en/...`,
`/ja/...`. Tekstovi se u bazi spremaju kao JSON po jeziku, pa dodavanje jezika
ne znači nove stupce. Ako prijevod nedostaje, pada natrag na hrvatski.

## Modularnost — blokovi

Stranice se **slažu od blokova**. Svaki blok na jednom mjestu prijavljuje i
svoj izgled i svoju formu za uređivanje:

- `src/blocks/schemas.ts` — polja bloka (čisti podaci, bez JSX)
- `src/blocks/render.tsx` — kako se blok crta

Admin gradi formu **automatski** iz sheme, pa novi tip bloka ne traži nikakav
novi ekran u administraciji. Dostupno je 19 blokova: hero, naslov stranice, uvod,
tekst, citat, kartice, brojevi, kronologija, istaknuta traka, pojas društva,
poziv na akciju, kontakti, galerija, prije/poslije, slika+tekst, popis dokumenata
te tri *dinamična* (vijesti, odjeli, bilteni) koja sama povlače podatke iz baze.

## Što CMS može

- **Vijesti i objave** — pisanje, skica/objavljeno, datum, naslovna slika, područje
- **Stranice** — slaganje blokova, promjena redoslijeda, dupliciranje
- **Odjeli** — dodavanje, uređivanje i brisanje; svaki ima svoju stranicu
- **Bilteni** — godišnje publikacije (PDF)
- **Medijateka** — slike i PDF-ovi (`data/uploads`)
- **Linkovi** i **Postavke** — podaci društva u podnožju

## Tehnički

Next.js 16 (App Router) · React 19 · Tailwind 4 · SQLite preko ugrađenog
`node:sqlite` — **bez ijedne vanjske baze i bez native modula**. Prijava:
scrypt lozinke + HMAC-potpisani kolačić, sve vlastito, bez vanjskog servisa.

Svi podaci su u bazi `data/hjkgd.db` i mapi `data/uploads`. Drugo mjesto
zadaje se varijablom `HJKGD_DATA_DIR`. Baza radi u WAL načinu, pa dok aplikacija
radi nije dovoljno kopirati samo `hjkgd.db`; na serveru to rješava
`deploy/backup.sh`.

U produkciji **mora** biti postavljen `HJKGD_SESSION_SECRET`. Bez njega
aplikacija koristi razvojni ključ koji je javno vidljiv u kodu.

```
src/
  config/divisions.ts     ← područja: boje, znak, tekstovi
  config/nav.ts           ← stalne stavke izbornika
  blocks/schemas.ts       ← polja blokova
  blocks/render.tsx       ← izgled blokova
  lib/                    ← baza, prijava, dohvat podataka, i18n, markdown
  components/site/        ← zaglavlje, podnožje, motivi
  components/admin/       ← uređivač blokova, generator formi
  app/[locale]/           ← javne stranice
  app/admin/              ← CMS
scripts/seed.mjs          ← prijenos sadržaja sa stare stranice
deploy/                   ← postavljanje na server, vidi deploy/DEPLOY.md
```

## Početni sadržaj

Seed upisuje 26 objava (2006.–2024.), 7 stranica, 6 odjela, 20 publikacija i
datoteke iz arhive stare stranice (`../hjkgd_scrape`). Poslije toga sadržaj se
uređuje u CMS-u.

| Naredba | Što radi |
|---|---|
| `npm run seed` | puni praznu bazu; ako sadržaj već postoji, odbije i ništa ne mijenja |
| `npm run seed -- --overwrite` | vraća početni sadržaj preko postojećeg; **izmjene stranica, biltena, linkova, postavki te izvornih objava i odjela se gube**, račun ostaje |
| `npm run reset` | **briše cijelu bazu**, i račune, pa je puni ispočetka |

Zadnje dvije prije promjene spreme kopiju baze kao
`data/hjkgd-prije-seeda-<vrijeme>.db`. Prije `npm run reset` zaustavite
aplikaciju. Za povratak kopije: zaustavite aplikaciju, obrišite
`hjkgd.db-wal` i `hjkgd.db-shm` te kopiju preimenujte u `hjkgd.db`.

## Lozinka

U CMS-u nema ekrana za promjenu lozinke. Upišite novu u
`HJKGD_ADMIN_PASSWORD` u `.env.local` i pokrenite `npm run admin:password`.
Naredba mijenja prvi račun u bazi. Za server vidi `deploy/DEPLOY.md`.
