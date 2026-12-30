# Seruni Wedding & Lamaran Planner

Node.js + TypeScript + Express + Supabase + Vercel.

## 1. Buat project Supabase

1. Buka https://supabase.com dan buat project baru.
2. Masuk **SQL Editor**.
3. Jalankan isi `supabase/schema.sql`.
4. Buka **Project Settings > API**.
5. Catat `Project URL`, `anon` key, dan `service_role` key.

Jangan gunakan `service_role` key pada browser. Key ini hanya disimpan sebagai environment variable backend/Vercel.

## 2. Jalankan lokal

```bash
cp .env.example .env
```

Isi:

```env
SUPABASE_URL=https://PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=SERVICE_ROLE_KEY
SUPABASE_ANON_KEY=ANON_KEY
PORT=3000
```

Kemudian:

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## 3. Deploy Vercel

1. Push project ke GitHub.
2. Import project ke Vercel.
3. Tambahkan Environment Variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_ANON_KEY`
4. Deploy.

Vercel akan menjalankan API `/api/state` melalui serverless function dan menyajikan frontend dari `public/index.html`.

## Data

Frontend memakai Supabase Auth. Setiap akun memiliki row `app_state` sendiri. Setelah registrasi/login, frontend mengambil state milik akun tersebut. Setiap perubahan dikirim ke `/api/state` dengan bearer token dan disimpan sebagai JSONB.

Jika tabel belum dibuat atau credential salah, frontend menampilkan pesan error dan memakai data contoh sementara. Perubahan sementara tidak tersimpan sampai Supabase berhasil.
