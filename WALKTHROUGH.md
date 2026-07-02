# Walkthrough: Membangun Aplikasi Manajemen RT (Rukun App)

Panduan langkah-demi-langkah membangun **rukun-app** dari nol — sebuah aplikasi web manajemen RT berbasis React + Fastify + PostgreSQL, dijalankan via Docker.

---

## Prasyarat

Pastikan sudah terinstall di mesin kamu:

| Tool | Versi Minimum | Cek |
|---|---|---|
| Node.js | 20+ | `node -v` |
| pnpm | 8+ | `pnpm -v` |
| Docker & Docker Compose | v2+ | `docker compose version` |
| Git | any | `git --version` |

> Gunakan **pnpm** sebagai package manager utama (lebih efisien untuk monorepo).

---

## Fase 1 — Setup Monorepo

### 1.1 Inisialisasi workspace

```bash
# Struktur folder target
rukun-app/
├── apps/
│   ├── frontend/     ← React + Vite + TypeScript
│   └── backend/      ← Fastify + TypeScript
├── packages/
│   └── shared/       ← Zod schemas, types (shared frontend & backend)
├── docker/
│   ├── frontend.Dockerfile
│   └── backend.Dockerfile
├── docker-compose.yml
├── docker-compose.dev.yml
├── pnpm-workspace.yaml
└── package.json
```

```bash
# Buat pnpm-workspace.yaml
cat > pnpm-workspace.yaml << 'EOF'
packages:
  - 'apps/*'
  - 'packages/*'
EOF

# Root package.json
cat > package.json << 'EOF'
{
  "name": "rukun-app",
  "private": true,
  "scripts": {
    "dev": "docker compose -f docker-compose.dev.yml up",
    "build": "docker compose build",
    "up": "docker compose up -d"
  }
}
EOF
```

---

## Fase 2 — Backend (Fastify + TypeScript + Prisma)

### 2.1 Inisialisasi project

```bash
mkdir -p apps/backend
cd apps/backend
pnpm init
pnpm add fastify @fastify/jwt @fastify/cors @fastify/multipart @prisma/client zod
pnpm add -D typescript ts-node-dev @types/node prisma tsx
```

### 2.2 Struktur folder backend

```
apps/backend/
├── src/
│   ├── index.ts              ← entry point
│   ├── app.ts                ← Fastify app setup
│   ├── plugins/
│   │   ├── jwt.ts            ← JWT plugin
│   │   └── cors.ts
│   ├── routes/
│   │   ├── auth.ts           ← /auth/register, /auth/login, /auth/refresh
│   │   ├── kk.ts             ← /kk (data kartu keluarga)
│   │   ├── pengajuan.ts      ← /pengajuan (approval flow)
│   │   ├── kas.ts            ← /kas
│   │   ├── kegiatan.ts       ← /kegiatan
│   │   ├── direktori.ts      ← /direktori (jasa & dagang)
│   │   ├── pengumuman.ts
│   │   └── pengaduan.ts
│   ├── middleware/
│   │   └── auth.ts           ← role-based preHandler
│   ├── services/             ← business logic
│   └── lib/
│       └── prisma.ts         ← Prisma client singleton
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── tsconfig.json
└── package.json
```

### 2.3 Prisma Schema

Buat file `apps/backend/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  WARGA
  SEKRETARIS
  BENDAHARA
  KETUA_RT
  SEKSI
}

enum StatusPengajuan {
  PENDING
  APPROVED
  REJECTED
}

enum JenisPengajuan {
  UPDATE_DATA
  BAYAR_IURAN
  DAFTAR_USAHA
  SURAT_PENGANTAR
  PENGADUAN
  VERIFIKASI_AKUN
}

model KK {
  id        String    @id @default(cuid())
  noKK      String    @unique
  alamat    String
  anggota   Anggota[]
  kas       Kas[]
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
}

model Anggota {
  id             String   @id @default(cuid())
  nik            String   @unique
  nama           String
  statusKeluarga String   // Kepala Keluarga, Istri, Anak, dll
  tanggalLahir   DateTime
  kk             KK       @relation(fields: [kkId], references: [id])
  kkId           String
  user           User?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
}

model User {
  id         String      @id @default(cuid())
  nik        String      @unique
  password   String      // bcrypt hash
  role       Role        @default(WARGA)
  anggota    Anggota     @relation(fields: [nik], references: [nik])
  pengajuan  Pengajuan[]
  notifikasi Notifikasi[]
  createdAt  DateTime    @default(now())
  updatedAt  DateTime    @updatedAt
}

model Pengajuan {
  id           String          @id @default(cuid())
  jenis        JenisPengajuan
  status       StatusPengajuan @default(PENDING)
  pemohon      User            @relation(fields: [pemohonId], references: [id])
  pemohonId    String
  approverRole Role
  lampiran     String?         // URL file (optional)
  catatan      String?
  payload      Json            // data spesifik per jenis pengajuan
  createdAt    DateTime        @default(now())
  updatedAt    DateTime        @updatedAt
}

model Kas {
  id        String   @id @default(cuid())
  periode   String   // contoh: "2025-07"
  jenis     String   // iuran | pemasukan_lain | pengeluaran
  jumlah    Int
  status    String?  // lunas | belum (untuk iuran)
  deskripsi String?
  bukti     String?  // URL bukti transfer
  kk        KK?      @relation(fields: [kkId], references: [id])
  kkId      String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Kegiatan {
  id          String   @id @default(cuid())
  judul       String
  deskripsi   String?
  tanggal     DateTime
  lokasi      String?
  rsvp        Json     @default("[]") // array userId
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model ProgramKerja {
  id        String   @id @default(cuid())
  judul     String
  deskripsi String?
  bidang    String
  status    String   @default("rencana") // rencana | berjalan | selesai
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Usaha {
  id        String   @id @default(cuid())
  nama      String
  kategori  String
  kontak    String
  jamBuka   String?
  deskripsi String?
  aktif     Boolean  @default(false) // aktif setelah approved
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Pengumuman {
  id        String   @id @default(cuid())
  judul     String
  isi       String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Notifikasi {
  id        String   @id @default(cuid())
  user      User     @relation(fields: [userId], references: [id])
  userId    String
  pesan     String
  dibaca    Boolean  @default(false)
  createdAt DateTime @default(now())
}
```

### 2.4 Konfigurasi TypeScript backend

```json
// apps/backend/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

### 2.5 Entry point backend

```typescript
// apps/backend/src/index.ts
import app from './app'

const PORT = Number(process.env.PORT) || 3001

app.listen({ port: PORT, host: '0.0.0.0' }, (err) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
  app.log.info(`Backend running on port ${PORT}`)
})
```

```typescript
// apps/backend/src/app.ts
import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import authRoutes from './routes/auth'
import kkRoutes from './routes/kk'
import pengajuanRoutes from './routes/pengajuan'
import kasRoutes from './routes/kas'
import kegiatanRoutes from './routes/kegiatan'
import direktoriRoutes from './routes/direktori'
import pengumumanRoutes from './routes/pengumuman'

const app = Fastify({ logger: true })

// Plugins
app.register(cors, { origin: process.env.FRONTEND_URL || 'http://localhost:5173' })
app.register(jwt, { secret: process.env.JWT_SECRET || 'change-this-secret' })

// Routes
app.register(authRoutes, { prefix: '/auth' })
app.register(kkRoutes, { prefix: '/kk' })
app.register(pengajuanRoutes, { prefix: '/pengajuan' })
app.register(kasRoutes, { prefix: '/kas' })
app.register(kegiatanRoutes, { prefix: '/kegiatan' })
app.register(direktoriRoutes, { prefix: '/direktori' })
app.register(pengumumanRoutes, { prefix: '/pengumuman' })

export default app
```

### 2.6 Middleware role-based auth

```typescript
// apps/backend/src/middleware/auth.ts
import { FastifyRequest, FastifyReply } from 'fastify'

export function requireAuth(roles?: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify()
      const user = request.user as { role: string }
      if (roles && !roles.includes(user.role)) {
        return reply.status(403).send({ error: 'Akses ditolak' })
      }
    } catch {
      return reply.status(401).send({ error: 'Token tidak valid' })
    }
  }
}
```

---

## Fase 3 — Frontend (React + Vite + shadcn/ui)

### 3.1 Inisialisasi project

```bash
cd apps
pnpm create vite frontend --template react-ts
cd frontend
pnpm install
pnpm add -D tailwindcss postcss autoprefixer
pnpm dlx tailwindcss init -p
pnpm add @tanstack/react-query react-router-dom axios zod react-hook-form @hookform/resolvers
pnpm dlx shadcn@latest init
```

### 3.2 Struktur folder frontend

```
apps/frontend/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── ui/               ← shadcn components (auto-generated)
│   │   ├── layout/
│   │   │   ├── Navbar.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Layout.tsx
│   │   └── shared/
│   │       ├── ApprovalBadge.tsx
│   │       └── NotificationBell.tsx
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── Login.tsx
│   │   │   └── Register.tsx
│   │   ├── dashboard/
│   │   │   └── Dashboard.tsx
│   │   ├── penduduk/         ← Data KK & anggota
│   │   ├── kas/
│   │   ├── kegiatan/
│   │   ├── direktori/        ← Publik, tanpa login
│   │   ├── pengumuman/
│   │   ├── pengajuan/        ← Daftar & form pengajuan
│   │   └── pengaduan/
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useNotifikasi.ts
│   ├── lib/
│   │   ├── api.ts            ← axios instance
│   │   └── utils.ts
│   ├── stores/
│   │   └── auth.store.ts     ← Zustand atau React context
│   └── types/
│       └── index.ts
├── index.html
├── vite.config.ts
└── package.json
```

### 3.3 Routing dasar

```tsx
// apps/frontend/src/App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/dashboard/Dashboard'
import Layout from './components/layout/Layout'
import PrivateRoute from './components/shared/PrivateRoute'

const queryClient = new QueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/daftar" element={<Register />} />
          {/* Publik tanpa login */}
          <Route path="/direktori" element={<Layout><DirekturiPage /></Layout>} />
          <Route path="/pengumuman" element={<Layout><PengumumanPage /></Layout>} />
          {/* Protected routes */}
          <Route element={<PrivateRoute />}>
            <Route path="/" element={<Layout><Dashboard /></Layout>} />
            <Route path="/penduduk/*" element={<Layout><PendudukRoutes /></Layout>} />
            <Route path="/kas/*" element={<Layout><KasRoutes /></Layout>} />
            <Route path="/kegiatan/*" element={<Layout><KegiatanRoutes /></Layout>} />
            <Route path="/pengajuan/*" element={<Layout><PengajuanRoutes /></Layout>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
```

---

## Fase 4 — Shared Package (Zod Schemas)

```bash
mkdir -p packages/shared/src
cd packages/shared
pnpm init
pnpm add zod
```

```typescript
// packages/shared/src/schemas/auth.ts
import { z } from 'zod'

export const RegisterSchema = z.object({
  nik: z.string().length(16, 'NIK harus 16 digit'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: 'Password tidak cocok',
  path: ['confirmPassword']
})

export const LoginSchema = z.object({
  nik: z.string().length(16),
  password: z.string().min(1)
})

export type RegisterInput = z.infer<typeof RegisterSchema>
export type LoginInput = z.infer<typeof LoginSchema>
```

> Schema Zod ini bisa diimpor langsung di frontend (validasi form) dan backend (validasi request body) — satu sumber kebenaran.

---

## Fase 5 — Docker Setup

### 5.1 Backend Dockerfile

```dockerfile
# docker/backend.Dockerfile
FROM node:20-alpine AS base
RUN npm install -g pnpm

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm install --frozen-lockfile

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter backend run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/apps/backend/dist ./dist
COPY --from=builder /app/apps/backend/prisma ./prisma
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

### 5.2 Frontend Dockerfile

```dockerfile
# docker/frontend.Dockerfile
FROM node:20-alpine AS base
RUN npm install -g pnpm

FROM base AS builder
WORKDIR /app
COPY package.json pnpm-workspace.yaml ./
COPY apps/frontend/package.json ./apps/frontend/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter frontend run build

FROM nginx:alpine AS runner
COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

### 5.3 docker-compose.yml (production)

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: rukunapp
      POSTGRES_USER: rukunapp
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U rukunapp"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: .
      dockerfile: docker/backend.Dockerfile
    environment:
      DATABASE_URL: postgresql://rukunapp:${POSTGRES_PASSWORD}@postgres:5432/rukunapp
      JWT_SECRET: ${JWT_SECRET}
      FRONTEND_URL: ${FRONTEND_URL}
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "3001:3001"

  frontend:
    build:
      context: .
      dockerfile: docker/frontend.Dockerfile
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
```

### 5.4 docker-compose.dev.yml (development dengan hot-reload)

```yaml
# docker-compose.dev.yml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: rukunapp
      POSTGRES_USER: rukunapp
      POSTGRES_PASSWORD: dev_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_dev_data:/var/lib/postgresql/data

  backend:
    build:
      context: .
      dockerfile: docker/backend.dev.Dockerfile
    volumes:
      - ./apps/backend/src:/app/apps/backend/src
      - ./apps/backend/prisma:/app/apps/backend/prisma
    environment:
      DATABASE_URL: postgresql://rukunapp:dev_password@postgres:5432/rukunapp
      JWT_SECRET: dev_secret_change_in_prod
      FRONTEND_URL: http://localhost:5173
    ports:
      - "3001:3001"
    depends_on:
      - postgres

  # Frontend dijalankan manual dengan: pnpm --filter frontend dev
  # supaya HMR Vite tidak ada issue di dalam container

volumes:
  postgres_dev_data:
```

---

## Fase 6 — Environment Variables

Buat file `.env` (jangan di-commit ke Git):

```env
# .env (copy dari .env.example)
POSTGRES_PASSWORD=supersecretpassword
JWT_SECRET=very-long-random-string-min-32-chars
FRONTEND_URL=http://localhost
```

Buat `.env.example` untuk referensi (ini yang di-commit):

```env
POSTGRES_PASSWORD=
JWT_SECRET=
FRONTEND_URL=http://localhost
```

---

## Fase 7 — Urutan Implementasi yang Disarankan

Ikuti urutan ini agar setiap fase langsung bisa ditest:

### Sprint 1 — Fondasi
1. Setup monorepo & Docker (Fase 1 + 5)
2. Prisma schema + migrasi awal
3. Auth: register (cek NIK) + login + JWT middleware
4. CRUD data KK & anggota (oleh Sekretaris/Ketua RT)

### Sprint 2 — Core Features
5. Modul pengajuan generik (PENDING → APPROVED/REJECTED)
6. Modul kas: input iuran, pemasukan, pengeluaran
7. Konfirmasi bayar iuran via pengajuan (upload bukti)
8. Notifikasi in-app

### Sprint 3 — Transparansi & Publik
9. Laporan kas ringkasan (publik untuk warga) vs detail (Bendahara/Ketua)
10. Kalender kegiatan + RSVP
11. Direktori jasa & dagang (publik)
12. Pengumuman (publik)

### Sprint 4 — Polish
13. Program kerja
14. Pengaduan
15. Export laporan PDF/Excel
16. Surat pengantar (nice-to-have)

---

## Fase 8 — Perintah Harian

```bash
# Jalankan semua service (dev)
docker compose -f docker-compose.dev.yml up

# Jalankan frontend Vite (di terminal terpisah)
pnpm --filter frontend dev

# Prisma migrate (setelah ubah schema)
cd apps/backend
pnpm prisma migrate dev --name nama_migrasi

# Generate Prisma client
pnpm prisma generate

# Seed database
pnpm prisma db seed

# Buka Prisma Studio (GUI database)
pnpm prisma studio
```

---

## Checklist Keamanan

Sebelum deploy ke production:

- [ ] `JWT_SECRET` minimal 32 karakter random
- [ ] NIK di-hash atau enkripsi di level database
- [ ] Role-based check di backend (bukan hanya UI)
- [ ] Rate limiting pada endpoint auth (`@fastify/rate-limit`)
- [ ] HTTPS wajib (via Nginx/Caddy dengan SSL)
- [ ] File upload: validasi tipe & ukuran, jangan simpan di path yang bisa diakses publik langsung
- [ ] `POSTGRES_PASSWORD` tidak hardcoded, pakai `.env` atau secret manager
- [ ] Row-level security: warga hanya bisa query data KK sendiri

---

## Referensi

- [Fastify Docs](https://fastify.dev)
- [Prisma Docs](https://www.prisma.io/docs)
- [shadcn/ui](https://ui.shadcn.com)
- [TanStack Query](https://tanstack.com/query)
- [React Router v6](https://reactrouter.com)
- [Zod](https://zod.dev)
