# Postavljanje na DigitalOcean

Droplet: **165.245.216.17** · Ubuntu 24.04 · 1 GB / $6

Konačna adresa je **hjkgd.hr**. Na njoj je stara stranica, na drugom hostingu,
sve dok se u fazi 2 ne promijeni DNS. Do tada `deploy/Caddyfile` poslužuje novu
stranicu i na `hjkgd.com`, a poslije se `hjkgd.com` preusmjeri na `hjkgd.hr`.

Ide u dvije faze. Prvo sve proradi preko gole IP adrese, tek onda se
prebacuje domena. Tako stara stranica ostaje živa dok nova nije provjerena.

---

## Faza 1 — server proradi na IP-u

### 1. Spoji se

Iz PowerShella na svom računalu (Windows ima ugrađen `ssh`):

```powershell
ssh root@165.245.216.17
```

### 2. Dovuci kod

Skripte očekuju da je **sadržaj mape `hjkgd-web`** ravno u `/srv/hjkgd`.
Običan `git clone` cijelog repozitorija to ne daje, jer je aplikacija u njemu
podmapa. Zato je pošalji sa svog računala, u PowerShellu iz mape `hjkgd-web`:

```powershell
tar --exclude=node_modules --exclude=.next --exclude=data --exclude=.env.local -czf "$env:TEMP\hjkgd.tgz" .
scp "$env:TEMP\hjkgd.tgz" root@165.245.216.17:/root/
ssh root@165.245.216.17 "mkdir -p /srv/hjkgd && tar -xzf /root/hjkgd.tgz -C /srv/hjkgd"
```

Za prvo punjenje baze trebaju i slike i bilteni stare stranice. Bez njih seed
prođe, ali bez biltena i slika:

```powershell
ssh root@165.245.216.17 "mkdir -p /srv/hjkgd_scrape"
scp -r ..\hjkgd_scrape\files root@165.245.216.17:/srv/hjkgd_scrape/
```

### 3. Pripremi server

```bash
bash /srv/hjkgd/deploy/setup-server.sh
```

Postavlja Node 24, Caddy, 2 GB swapa, korisnika `hjkgd`, vatrozid i tajne.

**Na kraju ispiše lozinku za CMS — zapiši je.** Nasumično je generirana i
nalazi se u `/etc/hjkgd.env`.

> Node 24 je obavezan. Aplikacija koristi ugrađeni `node:sqlite`, kojeg na
> starijim verzijama nema. Skripta to provjeri i javi ako ne radi.

### 4. Pokreni aplikaciju

```bash
bash /srv/hjkgd/deploy/deploy.sh --first-run
```

Build traje oko minutu i pol na ovom dropletu (swap radi svoje — na jačem
stroju je 12 sekundi). `--first-run` usput napuni bazu sadržajem, ali samo ako
baza još ne postoji.

### 5. Uključi Caddy

```bash
cp /srv/hjkgd/deploy/Caddyfile /etc/caddy/Caddyfile
systemctl reload caddy
```

### 6. Provjeri

Otvori u pregledniku:

```
http://165.245.216.17
```

Prođi kroz naslovnicu, oba područja, odjele, vijesti i `/admin`. Ako nešto ne radi:

```bash
journalctl -u hjkgd -n 50 --no-pager
```

---

## Faza 2 — prebaci domenu

Tek kad si zadovoljan s onim što vidiš na IP-u.

### 1. Promijeni DNS

Prije promjene zapiši postojeće DNS zapise, da se možeš vratiti. Mijenjaju se
**samo A-zapisi**; `MX` i `TXT` ostaju kakvi jesu. Ako `MX` pokazuje na sam
`hjkgd.hr`, pošta bi prestala stizati, pa to prvo riješi s hostingom. Ako postoji
i `AAAA` zapis (IPv6) prema starom serveru, obriši ga.

Kod registrara domene `hjkgd.hr` postavi A-zapise:

| Zapis | Vrijednost |
|---|---|
| `hjkgd.hr` | `165.245.216.17` |
| `www.hjkgd.hr` | `165.245.216.17` |

Promjena se širi od nekoliko minuta do nekoliko sati. Provjeri s:

```bash
dig +short hjkgd.hr
```

### 2. Uključi HTTPS

Domena je već upisana u Caddyfile. Kad `dig` vrati IP dropleta, natjeraj Caddy
da odmah zatraži certifikat:

```bash
systemctl restart caddy
```

Caddy sam izda Let's Encrypt certifikat i obnavlja ga. Ništa dalje ne treba.

> Certifikat se **ne može** izdati prije nego DNS pokazuje na ovaj server —
> zato ovaj korak ide poslije, a ne prije. Dotad Caddy u logu javlja neuspjele
> pokušaje za `hjkgd.hr`, a stranica radi preko IP-a.

### 3. Preusmjeri hjkgd.com

Tek kad `https://hjkgd.hr` otvara novu stranicu. U `deploy/Caddyfile` makni
`hjkgd.com, www.hjkgd.com` iz popisa domena i odkomentiraj blok na dnu, prebaci
datoteku na server u `/etc/caddy/Caddyfile`, pa:

```bash
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
```

---

## Svakodnevni rad

**Objava novog sadržaja** ide kroz CMS na `https://hjkgd.hr/admin`. Za to
ne treba dirati server.

**Promjena koda:** ponovno pošalji kod kao u fazi 1, korak 2 (bez
`hjkgd_scrape`), pa na serveru:

```bash
bash /srv/hjkgd/deploy/deploy.sh
```

Baza i uploadi se pritom ne diraju. Raspakiravanje ne briše datoteke koje su u
projektu uklonjene, pa njih na serveru obriši ručno.

**Seed na živoj stranici:** `npm run seed` odbija raditi nad bazom koja ima
sadržaj. `--overwrite` i `npm run reset` brišu ono što su urednici napisali
(uz kopiju baze u `/var/lib/hjkgd`), pa ih ovdje ne koristi.

**Promjena lozinke** (u CMS-u za to nema ekrana): upiši novu u
`HJKGD_ADMIN_PASSWORD` u `/etc/hjkgd.env`, pa:

```bash
cd /srv/hjkgd
set -a; . /etc/hjkgd.env; set +a
npm run admin:password
```

**Sigurnosne kopije** — uključi dnevnu:

```bash
(crontab -l 2>/dev/null; echo "30 3 * * * bash /srv/hjkgd/deploy/backup.sh") | crontab -
```

Sprema u `/var/backups/hjkgd`, čuva 30 dana. Povuci kopiju k sebi s:

```powershell
scp root@165.245.216.17:/var/backups/hjkgd/* .
```

> Uključi i **DigitalOcean snapshote** (~$0.06/GB mjesečno). Skripta štiti od
> greške u podacima; snapshot štiti od gubitka cijelog dropleta.

---

## Ako zatreba više snage

Build je jedino što traži memoriju (~2 GB u vrhu); server u radu troši ~260 MB.
Ako ti buildovi postanu prespori, u DO sučelju: **Resize → samo CPU/RAM →
2 GB**. Podaci ostaju, traje par minuta, i može se vratiti natrag.

---

## Gdje što stoji

| Putanja | Što je |
|---|---|
| `/srv/hjkgd` | kod |
| `/var/lib/hjkgd` | **baza i uploadi** — ovo je jedino nezamjenjivo |
| `/etc/hjkgd.env` | tajne (sesija, prva lozinka) |
| `/etc/caddy/Caddyfile` | HTTPS i proxy |
| `/var/backups/hjkgd` | kopije |

Aplikacija podatke nalazi preko `HJKGD_DATA_DIR` u `/etc/hjkgd.env` (upiše ga
`deploy.sh`), pa deploy ne može pregaziti sadržaj. `data/` u kodu ne smije biti
symlink, jer na njemu build pukne.

## Sigurnost — dvije stvari koje ne smiješ preskočiti

1. **`HJKGD_SESSION_SECRET`** mora ostati tajan. Njime se potpisuju kolačići
   prijave; tko ga zna, može se lažno predstaviti kao urednik. Skripta ga
   generira nasumično — nemoj ga stavljati u git.
2. **Promijeni početnu lozinku**, vidi „Promjena lozinke” gore.
