# MPL ID Career & Tournament Simulator

Aplikasi desktop simulasi karier esports Mobile Legends: Bang Bang. Buat tim sendiri, jalani MPL Indonesia dari regular season sampai grand final, dan kejar tiket M-Series. Dibangun dengan Wails (Go) + Next.js, data disimpan lokal di SQLite.

## Fitur

- **Tim kustom**: nama tim sendiri + upload logo (PNG/JPG/WEBP, maks 2 MB), melawan 7 tim preset (ONIC ID, Alter Ego, Geek Fam ID, Team Liquid ID, Team Falcons, Team Vitality, Evos ID).
- **Regular season double round robin** untuk 8 tim, format Bo3, klasemen live dengan tiebreaker net game wins.
- **Playoff hybrid double elimination**: Play-In Bo5, Upper/Lower bracket, Lower Final Bo7, Grand Final Bo7.
- **Simulasi AI** untuk match yang tidak melibatkan tim kamu, berbasis peringkat klasemen.
- **Input hasil match** manual per game untuk match tim kamu.
- **Kualifikasi M-Series** (2 slot) dengan animasi tiket.
- **Multi-season**: lanjut ke season berikutnya tanpa kehilangan riwayat, lengkap dengan layar history tiap season.
- **Data persisten** di SQLite lokal: `%AppData%\mpl-generator\mpl.db` (Windows).
- Dukungan layar penuh, dialog Tentang, dan tautan sosial penulis.

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Desktop shell | [Wails v2](https://wails.io) |
| Backend & logika turnamen | Go |
| Database | SQLite (`modernc.org/sqlite`, pure Go) |
| Frontend | Next.js 16 (static export), React 19, TypeScript |
| Styling & animasi | Tailwind CSS 4, Framer Motion, GSAP |

## Struktur Project

```
.
├── main.go          # Entry point Wails, embed frontend/out
├── app.go           # Binding ke frontend: state, tim, match, validasi input
├── season.go        # Jadwal, klasemen, bracket playoff, probabilitas menang
├── db.go            # Skema SQLite & koneksi
├── history.go       # Ringkasan riwayat season
├── *_test.go        # Unit test logika turnamen
├── planning/        # PRD
├── build/           # Ikon, manifest, installer NSIS (hasil build di build/bin)
└── frontend/        # Next.js (src/app, src/components, public/logos)
```

## Menjalankan (Development)

Prasyarat: Go 1.27+, Node.js 20+, dan [Wails CLI v2](https://wails.io/docs/gettingstarted/installation).

```bash
wails dev
```

WebView akan terbuka dengan hot reload untuk frontend.

## Build

```bash
wails build -nsis
```

Hasil:

- `build/bin/mpl-generator.exe` — aplikasi standalone
- `build/bin/mpl-generator-amd64-installer.exe` — installer Windows

Test logika turnamen:

```bash
go test ./...
```

## Unduh

Ambil versi terbaru (installer atau `.exe`) di halaman [Releases](https://github.com/RavikoMuhammadRaihanYusi12/mpl-generator/releases).

## Penulis

Raviko Muhammad Raihan Yusi — [GitHub](https://github.com/RavikoMuhammadRaihanYusi12) · [LinkedIn](https://linkedin.com/in/ravikomuhammadraihanyusi) · [Instagram](https://www.instagram.com/ravikomuhammad/)