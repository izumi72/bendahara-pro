# BendaharaPro — Manajemen Keuangan Kelompok & RAB (Full-Stack)

Aplikasi manajemen kas kelompok dengan fitur Multi-Pos Tabungan, Kalkulator & Realisasi RAB, Tracker Iuran Anggota, dan Multi-Akun (Bendahara & Anggota).

## Cara Menjalankan & Deploy (Neon + GitHub + Vercel)

1. **Setup Database Neon**:
   - Buat proyek baru di [neon.tech](https://neon.tech).
   - Buka menu **SQL Editor**, salin seluruh isi file `schema.sql`, lalu klik **Run**.
   - Salin *Connection String* (`postgresql://...`) dari dashboard Neon.

2. **Setup Lokal**:
   - Jalankan `npm install` di terminal.
   - Salin file `.env.example` menjadi `.env.local` dan isi `DATABASE_URL` dari Neon.
   - Jalankan `npm run dev` lalu buka `http://localhost:3000`.

3. **Upload ke GitHub & Deploy ke Vercel**:
   - Push folder proyek ini ke repositori GitHub baru.
   - Import repositori tersebut di [vercel.com](https://vercel.com).
   - Masukkan 3 Environment Variables (`DATABASE_URL`, `JWT_SECRET`, `GROUP_INVITE_CODE`) lalu klik **Deploy**.
