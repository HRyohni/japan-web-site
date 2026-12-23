# HJKGD — upute za hosting

Stranica je Next.js aplikacija s vlastitim CMS-om. Baza je SQLite datoteka, pa
vanjska baza ne treba.

## Što treba

- Server (VPS) s **Node.js 24** i trajnim diskom. Vercel, Netlify i obični
  PHP hosting **ne odgovaraju**, jer aplikacija sprema bazu i slike na disk.
- Oko 2 GB memorije za build (može i 1 GB + swap).
- HTTPS. Bez njega prijava u CMS u produkciji ne radi.

## Podaci

Sav sadržaj je u mapi `data/` (`hjkgd.db` i `uploads/`). **Ona nije u gitu**, pa
mora doći zasebno, uz kod. Ako uz `hjkgd.db` postoje `hjkgd.db-wal` i
`hjkgd.db-shm`, kopiraju se zajedno s njom, dok je aplikacija ugašena.

Bez mape `data/` može se krenuti od početnog sadržaja: `npm run seed`. Za slike i
biltene pritom treba i mapa `hjkgd_scrape` pokraj mape aplikacije.

## Najbrže: prazan Ubuntu 24.04

1. Sadržaj mape `hjkgd-web` (zajedno s `data/`, bez `node_modules` i `.next`)
   stavi u `/srv/hjkgd`.
2. U `deploy/Caddyfile` zamijeni IP adresu svojom i provjeri domene.
3. Kao root:

```bash
bash /srv/hjkgd/deploy/setup-server.sh        # Node, Caddy, vatrozid, tajne
bash /srv/hjkgd/deploy/deploy.sh --first-run  # build i pokretanje
cp /srv/hjkgd/deploy/Caddyfile /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile && systemctl restart caddy
```

4. Postavi lozinku za CMS. Skripta za server stvara vlastite tajne, koje imaju
   prednost pred `.env.local`, pa odavde vrijedi nova lozinka (piše u `/etc/hjkgd.env`, tamo je možeš i promijeniti):

```bash
cd /srv/hjkgd
set -a; . /etc/hjkgd.env; set +a
npm run admin:password
```

5. DNS A-zapise za `hjkgd.hr` i `www.hjkgd.hr` usmjeri na server, pa
   `systemctl restart caddy`. `MX` i `TXT` zapise (e-pošta) ne diraj.

Skripta podatke preseli u `/var/lib/hjkgd`. Detalji su u `deploy/DEPLOY.md`.

## Ručno, na drugom serveru

Ako si uz kod dobio datoteku `.env.local`, ona je već popunjena i lozinka iz nje
vrijedi za priloženu bazu, pa preskoči i `npm run admin:password`. Inače je
napravi u mapi aplikacije:

```
HJKGD_SESSION_SECRET=<dugačak nasumičan niz, npr. openssl rand -base64 48>
HJKGD_ADMIN_EMAIL=admin@hjkgd.hr
HJKGD_ADMIN_PASSWORD=<nova lozinka>
```

```bash
npm ci
npm run build
npm run admin:password   # ako je došla mapa data/; inače: npm run seed
npm start                # http://localhost:3000
```

Aplikaciju drži upaljenom preko systemd-a ili pm2, a ispred nje stavi reverse
proxy s HTTPS-om (Caddy ili nginx) prema portu 3000. U nginxu postavi
`client_max_body_size` na barem 15m, zbog slanja slika.

## Obavezno

- `HJKGD_SESSION_SECRET` mora biti postavljen i tajan. Bez njega se prijava u
  CMS može krivotvoriti.
- Ne ostavljaj početnu lozinku iz README-a.
- Redovito kopiraj podatke (`deploy/backup.sh`).
- Na živoj stranici ne pokreći `npm run reset` ni `npm run seed -- --overwrite`.

## Provjera

Otvori `/hr`, `/en`, `/ja`, jednu vijest sa slikom i `/admin`, pa se prijavi.
Greške na Ubuntuu: `journalctl -u hjkgd -n 50 --no-pager`.
