# hjkgd.hr — full site scrape

Source: <https://www.hjkgd.hr/> — Hrvatsko-japansko kulturno i gospodarsko društvo
(Croatian-Japanese Cultural and Economic Society), founded June 2001, Zagreb.

Retrieved: 2026-09-27

## What's here

| Path | Contents |
|---|---|
| `ALL_hr.txt` | Every Croatian page, concatenated (20 pages) |
| `ALL_en.txt` | Every English page, concatenated (13 pages) |
| `ALL_jp.txt` | Every Japanese page, concatenated (13 pages) |
| `pages/` | One `.txt` per page, each with its source URL in the header (47 files) |
| `html/` | Original HTML of every page, as served |
| `files/` | Downloaded PDFs, images, CSS/JS, mirroring the site's paths (147 files) |
| `index.csv` | Every URL requested: status, extracted character count, output filename |
| `assets.txt` | All 156 non-HTML asset URLs found while crawling |

All text files are UTF-8. The site declares UTF-8 and contains Croatian
diacritics and Japanese script; both are preserved.

## Site structure

The site exists in three parallel language trees — `/` (Croatian), `/en/`,
`/jp/` — each with the same navigation: *o društvu / about us*, *galerija slika*,
*aktivnosti*, *tisuću ždralova*, *za članove*, *linkovi*, plus six section pages
(`s_01`–`s_06`: Culture & Art, Origami, Science, Economy, Sports, Hiking).

The Croatian tree carries far more content than the other two; `en/` and `jp/`
were largely never updated past the mid-2000s. `index.html` holds recent news
and `strindex.html` ("starije") holds the older archive.

## Gaps and dead links

These are faults in the live site, not in the scrape:

- **`slike/index.html` (galerija slika) is an empty Flash gallery.** It returns
  only "You need to upgrade your Flash Player" — no image list, no markup to
  extract. The photo galleries are unrecoverable from the site as served.
- **10 HTML pages are linked but 404:** `aktivnosti_02/03/04.html`,
  `en/1001.html`, `en/aktivnosti_01/02/03/06.html`, `jp/aktivnosti_01/02/03/06.html`,
  and the self-referential `hr/index.html`. See `index.csv` for the full list.
- **7 linked files 404:** `HJKGD_Bilten_2010.pdf`, `hr/gornji_tkalec.pdf`,
  `hr/img/ORIGAMI.pdf`, `jp/HJKGD_Bilten_2007.pdf`,
  `jp/HJKGD_Bilten_English_2005.pdf`, `zdralovi2009/neo02.jpg`,
  `zdralovi2009/neo07.jpg`.

## PDFs

31 PDFs downloaded to `files/`. The bulk are the society's annual bulletins —
`Bilten` 2007–2009 and 2011–2025 (2010 is a dead link), plus
`HJKGD_Bilten_English_2005.pdf`, `diplacademy.pdf` (a presentation on
Croatian-Japanese relations), and event programmes/posters under `files/pdf/`.

These were saved as binary files; their text was **not** extracted. Read any of
them directly if you need the contents.
