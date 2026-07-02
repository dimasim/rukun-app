# Rukun App

Aplikasi web manajemen RT — bantu pengurus RT kelola data penduduk, kas, kegiatan, dan layanan warga dalam satu platform.

![Stack](https://img.shields.io/badge/React-18-61DAFB?logo=react) ![Stack](https://img.shields.io/badge/Fastify-4-000000?logo=fastify) ![Stack](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql) ![Stack](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma) ![Stack](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker)

---

## Fitur

- **Data Penduduk** — kelola KK & anggota keluarga, riwayat mutasi
- **Kas RT** — iuran wajib, pemasukan, pengeluaran, laporan transparan ke warga
- **Pengajuan (Approval Flow)** — konfirmasi bayar iuran, update data, daftar usaha, surat pengantar, pengaduan
- **Kegiatan** — kalender agenda RT, RSVP warga
- **Direktori Usaha** — jasa & dagang warga, bisa dicari tanpa login
- **Pengumuman** — broadcast dari pengurus, publik tanpa login
- **Notifikasi in-app** — warga dan pengurus dapat notif real-time

### Role & Hak Akses

| Role | Kelola Penduduk | Kelola Kas | Approve Pengajuan |
|---|---|---|---|
| Ketua RT | ✅ Full | Lihat laporan | ✅ Semua jenis |
| Sekretaris | ✅ CRUD | — | ✅ Data warga, usaha, akun |
| Bendahara | — | ✅ CRUD | ✅ Konfirmasi bayar iuran |
| Warga | Ajukan update | Lihat ringkasan | — |

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| Frontend | React 18 + Vite + TypeScript |
| UI | Tailwind CSS + shadcn/ui |
| Backend | Fastify 4 + TypeScript |
| ORM | Prisma 5 |
| Database | PostgreSQL 16 |
| Validasi | Zod (shared antara FE & BE) |
| Auth | JWT (access token), role-based middleware |
| State | Zustand + TanStack Query |
| Deploy | Docker + Docker Compose |

---

## Struktur Project

```
rukun-app/
├── apps/
│   ├── backend/              # Fastify API
│   │   ├── src/
│   │   │   ├── routes/       # Endpoint per modul
│   │   │   ├── middleware/   # JWT auth, role guard
│   │   │   ├── services/     # Business logic
│   │   │   └── lib/          # Prisma client
│   │   └── prisma/
│   │       ├── schema.prisma # Database schema
│   │       └── seed.ts       # Data awal
│   └── frontend/             # React app
│       └── src/
│           ├── pages/        # Halaman per modul
│           ├── components/   # UI components
│           ├── stores/       # Zustand stores
│           └── lib/          # Axios instance, utils
├── packages/
│   └── shared/               # Zod schemas & types (dipakai FE + BE)
├── docker/                   # Dockerfile & nginx config
├── docker-compose.yml        # Production
└── docker-compose.dev.yml    # Development
```

---

## Mulai Development

### Prasyarat

- [Node.js 20+](https://nodejs.org)
- [pnpm 8+](https://pnpm.io/installation)
- [Docker & Docker Compose v2](https://docs.docker.com/get-docker/)

### Setup

```bash
# 1. Clone
git clone https://github.com/dimasim/rukun-app.git
cd rukun-app

# 2. Install dependencies
pnpm install

# 3. Salin env
cp .env.example .env
# Edit .env jika perlu (untuk dev bisa langsung pakai default)

# 4. Jalankan PostgreSQL via Docker
docker compose -f docker-compose.dev.yml up -d

# 5. Migrasi & generate Prisma client
pnpm --filter backend run db:generate
pnpm --filter backend exec prisma migrate dev --name init

# 6. Seed data awal (akun pengurus + contoh warga)
pnpm --filter backend run db:seed
```

### Jalankan

Buka **dua terminal**:

```bash
# Terminal 1 — Backend (port 3001)
pnpm --filter backend dev

# Terminal 2 — Frontend (port 5173)
pnpm --filter frontend dev
```

Buka [http://localhost:5173](http://localhost:5173)

### Akun Default (dari seed)

| Role | NIK | Password |
|---|---|---|
| Ketua RT | `3201010101010001` | `password123` |
| Sekretaris | `3201010101010002` | `password123` |

Warga yang bisa daftar akun sendiri (NIK sudah ada, belum punya akun):

| Nama | NIK |
|---|---|
| Ahmad Fauzi | `3201010101010003` |
| Dewi Fauzi | `3201010101010004` |

---

## API Endpoints

### Auth

| Method | Endpoint | Deskripsi | Auth |
|---|---|---|---|
| POST | `/auth/register` | Daftar akun (cek NIK dulu) | — |
| POST | `/auth/login` | Login, dapat JWT token | — |
| GET | `/auth/me` | Info user yang sedang login | ✅ |

> Endpoint lain (KK, Kas, Pengajuan, dll) akan ditambahkan di Sprint berikutnya.

### Format Request Login

```json
POST /auth/login
{
  "nik": "3201010101010001",
  "password": "password123"
}
```

```json
// Response
{
  "token": "eyJhbGci...",
  "user": {
    "id": "...",
    "nik": "3201010101010001",
    "role": "KETUA_RT",
    "nama": "Budi Santoso",
    "kkId": "..."
  }
}
```

---

## Production Deploy

```bash
# Salin dan isi env production
cp .env.example .env
# Isi POSTGRES_PASSWORD, JWT_SECRET (min 32 karakter), FRONTEND_URL

# Build & jalankan semua service
docker compose up -d

# Jalankan migrasi di container backend
docker compose exec backend npx prisma migrate deploy
```

---

## Database Schema (ringkasan)

```
KK ──< Anggota >── User
                      │
                   Pengajuan (generic approval flow)
                   Notifikasi

Kas (iuran per KK, pemasukan, pengeluaran)
Kegiatan | ProgramKerja | Usaha | Pengumuman
```

Lihat schema lengkap di [`apps/backend/prisma/schema.prisma`](apps/backend/prisma/schema.prisma).

---

## Kontribusi & Roadmap

Lihat [`WALKTHROUGH.md`](WALKTHROUGH.md) untuk panduan lengkap membangun project ini dari nol.

**Sprint yang sudah selesai:**
- [x] Sprint 1 — Fondasi: monorepo, auth, Prisma schema, Docker

**Berikutnya:**
- [ ] Sprint 2 — Modul pengajuan generik + kas RT
- [ ] Sprint 3 — Kegiatan, direktori usaha, pengumuman
- [ ] Sprint 4 — Export laporan, surat pengantar, PWA
