# Dokumen Perancangan: Aplikasi Manajemen RT

## 1. Overview

Aplikasi web untuk membantu pengurus RT mengelola data penduduk, kas, aktivitas/program kerja, dan direktori jasa/dagang warga, dengan alur pengajuan berbasis approval dan transparansi ke warga.

**Cakupan**: 1 RT (belum multi-level RW).

---

## 2. Role & Hak Akses

| Role | Kelola Data Penduduk | Kelola Kas | Kelola Kegiatan | Kelola Program Kerja | Approve Pengajuan | Lihat Semua Data KK |
|---|---|---|---|---|---|---|
| **Ketua RT** | Ya (full) | Lihat laporan | Ya | Approve | Ya (semua jenis, backup) | Ya |
| **Sekretaris** | Ya (CRUD) | - | Kelola agenda/notulen | - | Ya (data warga, akun, usaha) | Ya |
| **Bendahara** | - | Ya (CRUD) | - | - | Ya (konfirmasi bayar iuran) | Tidak (kecuali status bayar) |
| **Seksi/Koordinator** (opsional) | - | - | Ya (bidangnya) | Ya (bidangnya) | Ya (bidangnya) | Tidak |
| **Warga** | Ajukan update (self) | Lihat laporan (transparan) | RSVP, lihat | Lihat | Tidak | **Tidak — hanya data KK sendiri** |

### Prinsip akses data warga (penting)
- Warga **login hanya bisa melihat/mengubah data KK-nya sendiri** (anggota keluarga, status iuran, riwayat pengajuan).
- Warga **tidak bisa melihat data pribadi/NIK KK lain**.
- Data kas: laporan **ringkasan** (total pemasukan/pengeluaran, saldo) boleh dilihat semua warga untuk transparansi. Detail siapa-bayar-berapa tetap hanya terlihat oleh Bendahara/Ketua RT (dan status bayar KK sendiri terlihat oleh warga ybs).
- Direktori jasa/dagang & pengumuman & kalender kegiatan: publik (bisa dilihat tanpa login).

---

## 3. Alur Registrasi Akun (berbasis NIK, tanpa approval manual)

```
1. Sekretaris/Ketua RT input data KK & anggota keluarga terlebih dahulu
   (NIK, nama, status dalam keluarga, tanggal lahir, dll) → belum ada akun/password.

2. Warga membuka halaman "Daftar Akun":
   - Masukkan NIK
   - Sistem cek NIK di data KK yang sudah diinput:
       a. NIK ditemukan & belum ada akun → lanjut konfirmasi nama → buat password → AKUN LANGSUNG AKTIF
       b. NIK ditemukan & sudah ada akun → tampilkan pesan "NIK sudah terdaftar, silakan login"
       c. NIK tidak ditemukan → arahkan ke "Pengajuan Verifikasi Manual"
          (untuk warga baru pindah yang datanya belum sempat diinput sekretaris)

3. Tidak ada approval tambahan untuk kasus (a) — karena NIK sudah tervalidasi
   terhadap data resmi yang diinput pengurus.
```

### Aturan penting
- Akun **menempel ke satu data KK & satu baris anggota keluarga**. Satu NIK = satu akun.
- Anak-anak/anggota yang tidak perlu login tetap tercatat sebagai anggota keluarga tanpa akun.
- Lebih dari satu anggota dalam satu KK **boleh** masing-masing punya akun sendiri (tidak harus hanya kepala keluarga), tapi semuanya terhubung ke data KK yang sama sehingga status kas/iuran konsisten siapa pun yang login.

---

## 4. Alur Pengajuan (Approval Flow) — pola generik

Dipakai berulang untuk beberapa jenis permintaan warga:

```
Warga ajukan (+ opsional upload dokumen/bukti) → status: PENDING →
  Pengurus terkait review →
    Disetujui → status: APPROVED → data ter-update / dokumen ter-generate → notif ke warga
    Ditolak   → status: REJECTED → notif ke warga + alasan penolakan
```

| Jenis Pengajuan | Diajukan Warga | Yang Approve |
|---|---|---|
| Update data keluarga (pindah, lahir, dll) | Ya | Sekretaris |
| Konfirmasi bayar iuran (+ upload bukti transfer) | Ya | Bendahara |
| Daftar usaha/jasa baru ke direktori | Ya | Sekretaris |
| Surat pengantar (misal domisili, SKCK, dll) | Ya | Sekretaris (draft) → Ketua RT (approval final) |
| Lapor keluhan/pengaduan | Ya | Seksi terkait / Ketua RT |
| Verifikasi akun (NIK tidak ditemukan di data) | Ya | Sekretaris |

Karena pola ini berulang, sebaiknya dirancang sebagai satu konsep "Pengajuan" generik (dengan `jenis`, `status`, `pemohon`, `lampiran`, `approver_role`) — memudahkan menambah jenis pengajuan baru tanpa mengubah struktur inti.

---

## 5. Notifikasi

- **In-app saja** untuk versi awal (belum WA/email).
- Setiap pengurus (Sekretaris, Bendahara) menerima notif untuk pengajuan yang jadi tanggung jawabnya.
- **Ketua RT menerima notif semua jenis pengajuan** (sebagai backup/pengawasan), meski approval utama tetap oleh pengurus terkait.
- Warga menerima notif saat status pengajuannya berubah (approved/rejected).

---

## 6. Modul & Fitur

### 6.1 Data Penduduk
- Data KK: nomor KK, alamat, daftar anggota.
- Data anggota: NIK, nama, status keluarga, tanggal lahir, status akun.
- Riwayat mutasi (pindah masuk/keluar).
- Dikelola oleh: Sekretaris (input awal & approve update dari warga).

### 6.2 Kas
- Input iuran wajib per KK per periode (status: lunas/belum).
- Input pemasukan lain (sumbangan, dll) & pengeluaran.
- Laporan ringkasan (dilihat semua warga) + laporan detail (Bendahara/Ketua RT).
- Konfirmasi bayar dari warga (upload bukti transfer) via alur pengajuan.
- Export laporan (PDF/Excel) untuk keperluan rapat.

### 6.3 Aktivitas / Kegiatan
- Kalender kegiatan (kerja bakti, rapat, acara, dll).
- RSVP & absensi warga.
- Dikelola oleh: Sekretaris/Seksi terkait.

### 6.4 Program Kerja
- Rencana kerja per bidang/seksi.
- Status progress (rencana → berjalan → selesai).
- Dikelola oleh: Seksi/Koordinator terkait, terlihat semua warga.

### 6.5 Direktori Jasa & Dagang
- Warga daftarkan usaha sendiri (nama, kategori, kontak, jam buka) via pengajuan.
- Setelah disetujui Sekretaris, tampil di direktori publik.
- Warga lain bisa cari/filter berdasarkan kategori.

### 6.6 Pengumuman
- Broadcast dari pengurus ke seluruh warga.
- Tampil publik (tanpa login) & in-app untuk yang login.

### 6.7 Pengaduan / Lapor
- Warga lapor masalah (jalan rusak, keamanan, dll) via alur pengajuan.
- Diteruskan ke Seksi terkait atau Ketua RT.

### 6.8 Surat-menyurat *(nice-to-have, bisa menyusul)*
- Pengajuan surat pengantar oleh warga.
- Draft oleh Sekretaris, approval final oleh Ketua RT.
- Generate dokumen surat siap cetak.

---

## 7. Struktur Data (garis besar, belum teknis)

```
KK (Kepala Keluarga)
 ├── no_kk
 ├── alamat
 └── anggota[]
      ├── nik
      ├── nama
      ├── status_keluarga (Kepala Keluarga / Istri / Anak / dst)
      ├── tanggal_lahir
      ├── akun (relasi ke User, nullable — tidak semua anggota punya akun)

User (akun login)
 ├── nik (unik, relasi ke anggota KK)
 ├── password
 ├── role (Warga / Sekretaris / Bendahara / Ketua RT / Seksi)

Pengajuan
 ├── jenis (update_data / bayar_iuran / daftar_usaha / surat / pengaduan / verifikasi_akun)
 ├── pemohon (User)
 ├── lampiran (opsional)
 ├── status (pending / approved / rejected)
 ├── approver_role
 ├── catatan/alasan

Kas
 ├── periode
 ├── kk (relasi)
 ├── jenis (iuran / pemasukan_lain / pengeluaran)
 ├── jumlah
 ├── status (lunas/belum, untuk iuran)
 ├── bukti (opsional)

Kegiatan / ProgramKerja / Usaha / Pengumuman
 (struktur masing-masing menyesuaikan modul di atas)
```

---

## 8. Tech Stack

**Pilihan: React + Fastify, dijalankan via Docker.**

| Layer | Teknologi |
|---|---|
| Frontend | React (Vite) + TypeScript |
| UI Components | shadcn/ui + Tailwind CSS |
| Backend | Fastify + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL |
| Validasi | Zod (dipakai di frontend & backend) |
| Auth | JWT (access + refresh token), role-based middleware di Fastify |
| Upload dokumen | Object storage (mis. Cloudflare R2/MinIO) atau volume Docker untuk tahap awal |
| Kontainerisasi | Docker + Docker Compose (service: frontend, backend, postgres, opsional minio) |
| Reverse proxy (opsional) | Nginx atau Caddy di depan frontend+backend saat deploy |

### Gambaran struktur Docker Compose

```
docker-compose.yml
 ├── frontend   (React build, di-serve via Nginx/Vite preview)
 ├── backend    (Fastify API, port internal 3000-an)
 ├── postgres   (database, dengan volume persist)
 └── (opsional) minio (object storage untuk upload dokumen/bukti transfer)
```

### Catatan implementasi
- Fastify pakai plugin `@fastify/jwt` untuk autentikasi, `@fastify/cors` untuk komunikasi dengan frontend React yang terpisah domain/port.
- Role-based access dicek di middleware Fastify (`preHandler` hook) berdasarkan role di JWT payload — memastikan endpoint data KK lain memang diblokir di level backend, bukan cuma disembunyikan di UI.
- Prisma schema mengikuti struktur data di Bagian 7 (KK, Anggota, User, Pengajuan, Kas, dll).
- Environment terpisah untuk dev (`docker-compose.dev.yml` dengan hot-reload) dan production.

---

## 9. Hal yang Masih Perlu Diputuskan / Next Steps

- [ ] Desain wireframe/tampilan tiap modul.
- [ ] Detail field lengkap tiap tabel (mis. apakah perlu foto profil, tanggal masuk RT, dll).
- [ ] Kebijakan retensi & keamanan data NIK (data sensitif, perlu enkripsi/pembatasan akses di level database).
- [ ] Mekanisme reset password (lupa password).
- [ ] Aturan periode iuran (bulanan tetap, atau bisa custom per RT).
- [ ] Strategi hosting production (VPS sendiri vs cloud provider) untuk menjalankan Docker Compose.
