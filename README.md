# Bank Sampah ERP

ERP Manajemen Bank Sampah & Pengolahan Limbah Plastik — **PT. Majestic Buana Group**.

Membangun ekosistem dua sisi dalam satu aplikasi web (monolith Next.js):

1. **Sisi Hulu (Bank Sampah):** setoran sampah nasabah → saldo tabungan digital (immutable ledger) → penarikan dana.
2. **Sisi Hilir (Pengolahan):** sortasi ketat per jenis plastik (PET/PP/LD/HDPE) × warna → pencacahan & pencucian (rendemen) → stok flakes → penjualan ke offtaker + ekspedisi → Laba/Rugi per kg.

Dokumen acuan: [`prd_erp_bank_sampah_daur_ulang_plastik.md`](./prd_erp_bank_sampah_daur_ulang_plastik.md)

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Turbopack) — admin dashboard + portal nasabah
- [Prisma 8](https://prisma.io) (contract-first, `@prisma/orm-postgres`) + **PostgreSQL ≥ 15** — produksi pakai **Neon** (serverless Postgres)
- [Auth.js v5](https://authjs.dev) (credentials, sesi JWT) + RBAC (`ADMIN` / `NASABAH`) via `proxy.ts`
- Tailwind CSS 4 · Zod · recharts (Fase 2)

## Menjalankan Development

Prasyarat: **Node.js 20.9+** dan database **PostgreSQL ≥ 15** (PG bawaan Odoo versi 12 terlalu tua untuk Prisma 8).

### Database lokal (tanpa admin / UAC)

Project ini memakai **PostgreSQL 17 biner** di `%USERPROFILE%\pgsql17` (port **5433**, bukan service — jalan manual):

```powershell
# sekali saat pertama (initdb + trust auth):
powershell -File scripts/dev-db.ps1 -Init

# sehari-hari:
powershell -File scripts/dev-db.ps1 -Start
powershell -File scripts/dev-db.ps1 -Status
powershell -File scripts/dev-db.ps1 -Stop
```

Buat databasenya sekali:
`& "$env:USERPROFILE\pgsql17\pgsql\bin\createdb.exe" -h localhost -p 5433 -U postgres banksampah`

Lalu di `.env`:
```
DATABASE_URL="postgresql://postgres@localhost:5433/banksampah"
```

> Produksi/cloud memakai **Neon** — ganti `DATABASE_URL` dengan connection string pooler Neon (lihat bagian Deploy).

```bash
# 1. Install dependensi
npm install

# 2. Environment: salin .env.example → .env lalu isi
#    DATABASE_URL  — lokal: postgresql://postgres@localhost:5433/banksampah
#                    Neon/produksi: connection string host *pooler* + ?sslmode=require
#    AUTH_SECRET   — npx auth secret / node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
#    AUTH_TRUST_HOST=true

# 3. Terapkan contract ke database (sekali saat awal; membuat tabel + signature)
npm run db:init

# 4. Seed master data (kategori plastik, mesin, offtaker, gudang, user demo)
npm run db:seed

# 5. Jalankan (predev otomatis menjalankan `prisma contract emit`)
npm run dev
```

Aplikasi: http://localhost:3000

### Akun Demo (hasil seed)

| Role | Identifier (No. WA/Email) | Kata Sandi |
| --- | --- | --- |
| Admin | `081100000000` / `admin@banksampah.test` | `admin123` |
| Nasabah | `081234567890` / `budi@contoh.test` | `nasabah123` |

## Alur Skema & Migrasi (Prisma 8 — contract-first)

Sumber kebenaran skema: **`prisma/contract.prisma`**. Setelah mengubahnya:

| Situasi | Perintah |
| --- | --- |
| Regenerate artefak (`contract.json` + `contract.d.ts`) — wajib setelah edit contract | `npm run contract:emit` (otomatis saat `predev`/`prebuild`) |
| Database pertama kali | `npm run db:init` |
| Iterasi cepat di database dev (tanpa riwayat migrasi) | `npm run db:update` |
| Production / database berriwayat migrasi | `npm run db:plan -- --name <slug>` lalu `npm run db:migrate` |
| Cek drift contract vs database | `npx prisma db verify` |
| Lihat isi database (GUI) | `npm run db:studio` |
| Seed master data | `npm run db:seed` |

> Jangan edit `contract.json` / `contract.d.ts` manual — keduanya artefak emit.

## Deploy (Vercel + Neon)

1. **GitHub:** buat repo baru, lalu `git remote add origin <url>` + `git push -u origin main` (gh CLI belum terpasang; manual lewat github.com juga bisa upload).
2. **Neon:** buat project, salin connection string. Gunakan host **pooler** (`...-pooler.<region>.aws.neon.tech`) dan tambahkan `?sslmode=require`.
3. **Vercel:** import repo GitHub ini (framework terdeteksi Next.js otomatis; `vercel.json` sudah mengunci region `sin1`/Singapore). Environment Variables:
   - `DATABASE_URL` = connection string Neon (pooler)
   - `AUTH_SECRET` = nilai yang sama dengan `.env` lokal (generate ulang bila perlu)
   - `AUTH_TRUST_HOST` = `true`
4. Build otomatis menjalankan `prisma contract emit` via `prebuild` — tidak perlu langkah tambahan.
5. Setelah deploy pertama: jalankan migrasi/seed sekali terhadap Neon (dari mesin lokal pun tidak apa-apa, cukup tunjuk `DATABASE_URL` Neon):
   ```bash
   npm run db:init   # atau db:migrate bila database sudah punya riwayat
   npm run db:seed
   ```
6. Runtime Vercel adalah Node serverless per-invocation; `prisma/db.ts` memakai **singleton pool** seumur container — cocok dengan Neon pooler. (Pola serverless per-request tersedia via `@prisma/orm-postgres/serverless` bila nanti pindah ke Edge.)

> **Neon branching (opsional):** buat branch dev dari Neon untuk iterasi lokal, branch main untuk produksi — ganti `DATABASE_URL` sesuai branch.

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` / `build` / `start` | Development / build / jalankan produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run contract:emit` | Emit artefak contract |
| `npm run db:init` | Terapkan contract ke DB (pertama kali) |
| `npm run db:update` | Sinkronkan DB dev ke contract (tanpa migrasi) |
| `npm run db:plan` / `db:migrate` | Plan & apply migrasi (produksi) |
| `npm run db:seed` | Seed master data |
| `npm run smoke:fase1` / `smoke:fase2` / `smoke:fase3` | Smoke test service flow per fase (butuh DB dev) |
| `npm run db:studio` | Prisma Studio |

## Struktur Proyek

```
prisma.config.ts         # konfigurasi Prisma 8 (contract + koneksi DB)
prisma/
├── contract.prisma      # SOURCES OF TRUTH data model (ERD lengkap semua fase)
├── contract.json        # artefak emit (jangan edit)
├── contract.d.ts        # tipe emit (jangan edit)
├── db.ts                # runtime client (singleton, db.orm / db.sql / db.transaction)
└── seed.ts              # seed master data
app/
├── (auth)/              # halaman login
├── (admin)/             # dashboard & modul admin (RBAC: ADMIN)
│   └── admin/           # setoran, nasabah, penjemputan, master-data, penarikan,
│                        # produksi, gudang (+kemasan/opname), penjualan (+offtaker),
│                        # keuangan (+pengeluaran), laporan, mesin, cabang, audit-log
├── (nasabah)/           # portal penabung (RBAC: NASABAH)
│   └── portal/          # beranda, riwayat, harga, tarik, jemput, profil
├── actions/             # server actions (logout, dst.)
└── api/                 # route handlers (NextAuth)
components/
├── shell/               # sidebar admin, bottom-nav portal, nav data
└── module-stub.tsx
lib/
├── auth.ts              # Auth.js config (credentials + brute-force guard)
├── dal.ts               # Data Access Layer: verifySession / requireAdmin / requireNasabah
├── audit.ts             # audit trail helper (old/new value)
├── trx-no.ts            # generator nomor transaksi (STN/TRF/PRD/SJ/INV-YYYYMMDD-####)
└── format.ts            # format IDR/kg/tanggal WIB
proxy.ts                 # RBAC optimistic check (pengganti middleware di Next.js 16)
types/next-auth.d.ts     # augmentasi Session & JWT (role ADMIN/NASABAH)
```

Query menggunakan API Prisma 8: `db.orm.public.<Model>` (bukan `prisma.<model>` Prisma ≤ 7).
Contoh: `await db.orm.public.User.where({ phone }).first()`.

## Roadmap

- **Fase 0 (selesai):** fondasi — auth, RBAC, layout shell, contract Prisma lengkap (28 model), audit helper, seed, siap deploy Vercel+Neon.
- **Fase 1 (selesai):** MVP Hulu — Master Data & Harga (effective date), Setoran multi-item + struk thermal + koreksi reversal, Ledger saldo immutable, Penarikan + upload bukti, Manajemen Nasabah, Portal Nasabah penuh. `npm run smoke:fase1` lulus.
- **Fase 2 (selesai):** Hilir lengkap — Gudang 4-tahap (intake, sortasi + residu, mutasi, opname, low stock alert), Produksi (batch, no-mix rule, rendemen otomatis, consumables/energi → CashExpense, monitor kapasitas mesin), Penjualan (offtaker + QC + zona gratis, surat jalan + validasi kapasitas armada, ekspedisi/kg, rekonsiliasi + faktur + pembayaran), Keuangan (kas vs dana titipan + warning, L/R per jenis & warna, margin/kg, pengeluaran), Dashboard FR-H3 (target vs realisasi, chart 30 hari, top jenis), Penjemputan, Ekspor .xlsx/.pdf, Audit Log. `npm run smoke:fase2` lulus.
- **Fase 3 (selesai):** Optimasi & skalabilitas — Aset mesin (registrasi, investasi, garansi) + log perawatan/servis + sparepart; checklist onboarding 60 hari (tenggat + peringatan lewat tenggat); notifikasi in-app + **WhatsApp gateway** (opsional via `WA_WEBHOOK_URL`); **PWA** (manifest + service worker network-first + draft queue form setoran di localStorage — offline tolerance); **dampak lingkungan & papan peringkat** penabung (portal); **multi-cabang** (CRUD cabang + `branchId` tercatat di setoran/batch/pengiriman); stub `WeighingService` (integrasi timbangan IoT menyusul). `npm run smoke:fase3` lulus.