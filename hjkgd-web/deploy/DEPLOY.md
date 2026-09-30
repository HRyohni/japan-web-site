# Postavljanje na DigitalOcean

Droplet: **165.245.216.17** · Ubuntu 24.04 · 1 GB / $6

Ide u dvije faze. Prvo sve proradi preko gole IP adrese, tek onda se
prebacuje domena. Tako stara stranica ostaje živa dok nova nije provjerena.

Trenutno stanje DNS-a: `hjkgd.hr` i `www.hjkgd.hr` pokazuju na `185.58.73.23`
(staro hosting). Ne diraj to još.

---

## Faza 1 — server proradi na IP-u

### 1. Spoji se

Iz PowerShella na svom računalu (Windows ima ugrađen `ssh`):

```powershell
ssh root@165.245.216.17
```

### 2. Dovuci kod

**Ako si repo objavio na GitHub** (GitHub Desktop → Publish repository):

```bash
git clone https://github.com/<tvoj-korisnik>/<repo>.git /srv/hjkgd
```

**Ako nisi** — pošalji ga sa svog računala. U PowerShellu, iz mape projekta:

```powershell
ssh root@165.245.216.17 "mkdir -p /srv/hjkgd"
tar --exclude=node_modules --exclude=.next --exclude=data -czf - . | ssh root@165.245.216.17 "tar -xzf - -C /srv/hjkgd"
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
stroju je 12 sekundi). `--first-run` usput napuni bazu sadržajem.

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

Prođi kroz naslovnicu, oba odjela, vijesti i `/admin`. Ako nešto ne radi:

```bash
journalctl -u hjkgd -n 50 --no-pager
```

---

## Faza 2 — prebaci domenu

Tek kad si zadovoljan s onim što vidiš na IP-u.

### 1. Promijeni DNS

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

Kad `dig` vrati novi IP, u `/etc/caddy/Caddyfile` zakomentiraj blok `:80`,
odkomentiraj blok s domenama, pa:

```bash
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
```

Caddy sam izda Let's Encrypt certifikat i obnavlja ga. Ništa dalje ne treba.

> Certifikat se **ne može** izdati prije nego DNS pokazuje na ovaj server —
> zato ovaj korak ide poslije, a ne prije.

---

## Svakodnevni rad

**Objava novog sadržaja** ide kroz CMS na `https://hjkgd.hr/admin`. Za to
ne treba dirati server.

**Promjena koda:**

```bash
cd /srv/hjkgd && git pull && bash deploy/deploy.sh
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

`data/` u kodu je samo symlink na `/var/lib/hjkgd`, pa deploy nikad ne može
pregaziti sadržaj.

## Sigurnost — dvije stvari koje ne smiješ preskočiti

1. **`HJKGD_SESSION_SECRET`** mora ostati tajan. Njime se potpisuju kolačići
   prijave; tko ga zna, može se lažno predstaviti kao urednik. Skripta ga
   generira nasumično — nemoj ga stavljati u git.
2. **Promijeni lozinku** u CMS-u nakon prve prijave.
