# HJKGD — nova stranica + CMS

Moderni remake stranice Hrvatsko-japanskog kulturnog i gospodarskog društva,
sa sustavom za uređivanje sadržaja. Sav sadržaj preuzet je sa stare
`hjkgd.hr` (vidi `../hjkgd_scrape`) i prebačen u bazu.

```bash
npm install
npm run seed      # napuni bazu sadržajem stare stranice
npm run dev       # http://localhost:3000
```

CMS: **http://localhost:3000/admin** — `admin@hjkgd.hr` / `hjkgd2026`
(promijenite u `.env.local`, vidi `.env.example`).

## Dva odjela

Društvo ima dva javna lica i stranica ih jasno razdvaja. Dijele isti sustav
komponenti, a razlikuju se u paleti, tipografiji, motivu i navigaciji.

| | Gospodarski odjel | Kulturni odjel |
|---|---|---|
| Ruta | `/hr/gospodarsko` | `/hr/kulturno` |
| Boje | zelena, bijela | indigo, papir, cinober |
| Pismo | geometrijski bezserifni | mincho / serif, uredničko |
| Motiv | tekuća vrpca | presavijene plohe (origami) |
| Sekcije | Gospodarska, Znanstvena | Kulturno-umjetnička, Origami, Sportska, Planinarska |

Obje definirane su kao **podaci** u `src/config/divisions.ts`. Treći odjel =
jedan novi unos u toj datoteci, ništa drugo.

Ulazna stranica `/hr` je zajednički portal s obje „vrata”.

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
novi ekran u administraciji. Dostupno je 17 blokova: hero, uvod, tekst, citat,
kartice, brojevi, kronologija, istaknuta traka, poziv na akciju, kontakti,
galerija, slika+tekst, popis dokumenata te tri *dinamična* (vijesti, sekcije,
bilteni) koja sama povlače podatke iz baze.

## Što CMS može

- **Vijesti i objave** — pisanje, skica/objavljeno, datum, naslovna slika, odjel
- **Stranice** — slaganje blokova, promjena redoslijeda, dupliciranje
- **Sekcije** — šest sekcija društva, svaka sa svojom stranicom
- **Bilteni** — godišnje publikacije (PDF)
- **Medijateka** — slike i PDF-ovi (`data/uploads`)
- **Linkovi** i **Postavke** — podaci društva u podnožju

## Tehnički

Next.js 16 (App Router) · React 19 · Tailwind 4 · SQLite preko ugrađenog
`node:sqlite` — **bez ijedne vanjske baze i bez native modula**. Prijava:
scrypt lozinke + HMAC-potpisani kolačić, sve vlastito, bez vanjskog servisa.

Cijela baza je jedna datoteka: `data/hjkgd.db`. Backup = kopija te datoteke i
mape `data/uploads`.

```
src/
  config/divisions.ts     ← odjeli: boje, pismo, motiv, navigacija
  blocks/schemas.ts       ← polja blokova
  blocks/render.tsx       ← izgled blokova
  lib/                    ← baza, prijava, dohvat podataka, i18n, markdown
  components/site/        ← zaglavlje, podnožje, motivi
  components/admin/       ← uređivač blokova, generator formi
  app/[locale]/[division] ← javne stranice
  app/admin/              ← CMS
scripts/seed.mjs          ← prijenos sadržaja sa stare stranice
```

## Sadržaj u bazi

26 objava (2006.–2024.), 11 stranica, 6 sekcija, 20 biltena, 139 datoteka —
sve iz arhive stare stranice. Ponovno pokretanje `npm run seed` je sigurno
(radi upsert), a `npm run reset` briše bazu i puni je ispočetka.
