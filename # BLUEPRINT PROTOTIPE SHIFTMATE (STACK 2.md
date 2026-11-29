# BLUEPRINT PROTOTIPE SHIFTMATE (STACK 2026 - SEMIFINAL)

**Nama Proyek:** ShiftMate: Smart Academic Rescheduling and Classroom Coordination Hub
**Tim:** Ikke Nurjanah (Tristan, Dede, Syifa)
**Cakupan MVP (Sesuai Abstrak):** 1 Fakultas (2 Jurusan), 10 Ruang Kelas, 4 Peran Pengguna

---

## 1. KONFIRMASI TECH STACK (SESUAI ABSTRAK)

- **Frontend & Backend API:** **Next.js (App Router) + JavaScript/TypeScript + Tailwind CSS** (Responsif PWA untuk HP & Laptop).
- **Database & Real-Time Sync:** **PostgreSQL (via Supabase)** — menggunakan fitur _Supabase Realtime_ agar papan jadwal & status ruang otomatis berubah tanpa _refresh_.
- **Notifikasi Prioritas:** **Firebase Cloud Messaging (FCM)** (atau simulasi _Real-Time Priority Banner/Toast + Web Audio Alarm_ di dalam web jika ingin demo cepat & anti gagal saat direkam).
- **Impor Jadwal:** Library `papaparse` / `xlsx` (untuk upload CSV jadwal awal semester).
- **Hosting:** **Vercel** (Gratis, HTTPS otomatis, siap untuk link demo).

---

## 2. DAFTAR FITUR LENGKAP PER 4 PERAN (ROLE-BASED ACCESS)

### A. Staf Prodi / Admin Jurusan (Operator Master Data & Pemantau)

1. **Impor Jadwal Semester (CSV/Manual):** Mengunggah jadwal baku fakultas (mata kuliah, kelas, dosen, hari, jam, ruang).
2. **Dashboard Log Perubahan Harian (Real-Time):** Melihat riwayat kelas mana saja yang hari ini digeser, batal, atau pindah daring untuk catatan administrasi/BAP.
3. **Kunci Ruangan Darurat:** Menutup status ruang tertentu (misal: _Dipakai Rapat Fakultas_) agar tidak muncul sebagai ruang kosong.

### B. Dosen Pengampu (Inisiator Status Kelas)

1. **Lihat Jadwal Mengajar Hari Ini:** Daftar kelas yang diampu pada hari berjalan.
2. **Update Status Kelas (1-Klik):** Mengubah status menjadi:
   - `ON_TIME` (Hadir Tepat Waktu)
   - `DELAYED` (Telat 15 / 30 Menit + catatan)
   - `ONLINE` (Pindah Daring + input link Zoom/GMeet)
   - `CANCELLED` (Dibatalkan)
   - `RESCHEDULED` (Geser Jam / Pindah Ruang)
3. **Pencari Ruang Pengganti Bebas Bentrok:** Saat memilih `RESCHEDULED`, sistem otomatis menyaring dan menampilkan **hanya ruangan yang kosong** pada jam pengganti yang dipilih.

### C. Ketua Kelas / Komting (Koordinator Cadangan)

1. **Semua fitur Mahasiswa Reguler**, ditambah:
2. **Delegasi Update Status (Atas Izin Dosen):** Bisa memperbarui status kelas atau memesan ruang pengganti jika dosen berhalangan mengakses aplikasi.
3. **Input Jadwal Kelas Mandiri (Fallback):** Menambah jadwal kelas secara manual jika Staf Prodi belum mengunggah data semester.

### D. Mahasiswa Reguler (End-User)

1. **Notifikasi Prioritas / Alarm Kelas:** Menerima peringatan instan khusus untuk `Class ID` yang diikuti saja (tidak mengganggu kelas lain).
2. **Papan Jadwal Hari Ini:** Melihat status terbaru seluruh mata kuliah hari ini (warna status jelas + tombol _Join Online_ jika daring).
3. **Cek Ruang Kelas Live (10 Ruang):** Melihat status _real-time_ seluruh ruangan di fakultas (_Kosong_ vs _Dipakai oleh Kelas/Dosen X hingga jam Y_).

---

## 3. ALUR KERJA SISTEM (FLOWCHART CORE USER FLOW)

```text
[AWAL SEMESTER]
Staf Prodi Upload CSV Jadwal (atau Komting Input Manual)
        │
        ▼
Database PostgreSQL memetakan Jadwal Baku & 10 Ruang Kelas
        │
        ▼
[HARI KULIAH BERJALAN - REAL-TIME]
Status Default: "SCHEDULED" (Ruang sesuai jadwal otomatis terkunci "TERPAKAI")
        │
        ├──► (Jika Dosen Hadir Normal) ──► Klik "Hadir" ──► Status: "ONGOING"
        │
        └──► (Jika Terjadi Perubahan Mendadak oleh Dosen / Komting)
                    │
                    ├──► Pilih "Batal / Pindah Daring"
                    │       ├──► Ruang lama otomatis dilepas jadi "KOSONG"
                    │       └──► Notifikasi Prioritas dikirim ke Mahasiswa (Class ID terkait)
                    │
                    └──► Pilih "Geser Jam / Pindah Ruang" (Misal: 08.00 -> 15.00)
                            │
                            ▼
                  [LOGIKA DETEKSI BENTROK]
                  Query PostgreSQL cek 10 ruang pada jam 15.00
                  Filter: Tampilkan HANYA ruang yang tidak dipakai kelas lain
                            │
                            ▼
                  Dosen/Komting pilih 1 Ruang Kosong (Misal: R-204)
                            │
                            ├──► Ruang lama (08.00) dilepas jadi "KOSONG"
                            ├──► Ruang baru R-204 (15.00) dikunci jadi "TERPAKAI"
                            ├──► Notifikasi Prioritas masuk ke HP Mahasiswa (< 1 menit)
                            └──► Log Perubahan otomatis tercatat di Dashboard Staf Prodi
```

---

## 4. SKEMA DATABASE POSTGRESQL / SUPABASE (SIAP JALAN)

Jalankan query SQL ini di **SQL Editor Supabase** untuk membuat seluruh tabel sekaligus data awal 10 ruang kelas:

```sql
-- 1. Tabel Pengguna (4 Role)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT CHECK (role IN ('admin', 'lecturer', 'komting', 'student')) NOT NULL,
  department TEXT NOT NULL,
  fcm_token TEXT
);

-- 2. Tabel 10 Ruang Kelas (Sesuai cakupan MVP di Abstrak)
CREATE TABLE rooms (
  id SERIAL PRIMARY KEY,
  room_code TEXT UNIQUE NOT NULL, -- Contoh: R-201 s/d R-210
  building TEXT NOT NULL,
  capacity INT DEFAULT 40,
  is_locked BOOLEAN DEFAULT FALSE -- Kunci darurat oleh Staf Prodi
);

-- 3. Tabel Kelas & Mata Kuliah (Pemisah Notifikasi per Class ID)
CREATE TABLE classes (
  id TEXT PRIMARY KEY, -- Contoh: 'IF-11-1', 'SI-11-2'
  course_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  department TEXT NOT NULL,
  lecturer_id UUID REFERENCES users(id),
  default_day TEXT NOT NULL, -- 'Monday', 'Tuesday', dst.
  default_start TIME NOT NULL,
  default_end TIME NOT NULL,
  default_room_id INT REFERENCES rooms(id)
);

-- 4. Tabel Mahasiswa Terdaftar per Kelas (Filter Notifikasi)
CREATE TABLE class_enrollments (
  id SERIAL PRIMARY KEY,
  student_id UUID REFERENCES users(id),
  class_id TEXT REFERENCES classes(id)
);

-- 5. Tabel Transaksi Jadwal Harian Real-Time & Log Administrasi
CREATE TABLE schedule_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id TEXT REFERENCES classes(id),
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  actual_start TIME NOT NULL,
  actual_end TIME NOT NULL,
  actual_room_id INT REFERENCES rooms(id),
  status TEXT CHECK (status IN ('scheduled', 'ongoing', 'delayed', 'online', 'rescheduled', 'cancelled')) DEFAULT 'scheduled',
  notes TEXT, -- Link Zoom atau alasan telat
  updated_by TEXT, -- Nama Dosen / Komting yang mengubah
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- SEED DATA: 10 Ruang Kelas Fakultas
INSERT INTO rooms (room_code, building, capacity) VALUES
('R-201', 'Gedung A', 40), ('R-202', 'Gedung A', 40),
('R-203', 'Gedung A', 35), ('R-204', 'Gedung A', 35),
('R-205', 'Gedung A', 45), ('R-301', 'Gedung B', 40),
('R-302', 'Gedung B', 40), ('R-303', 'Gedung B', 30),
('LAB-1', 'Gedung Lab', 35), ('LAB-2', 'Gedung Lab', 35);
```

---

## 5. STRUKTUR FOLDER NEXT.JS & LANGKAH MULAI (QUICK START)

Jalankan perintah berikut di terminal untuk membuat proyek:

```bash
npx create-next-app@latest shiftmate --typescript --tailwind --eslint --app
cd shiftmate
npm install @supabase/supabase-js lucide-react papaparse
npm install -D @types/papaparse
```

Susunan halaman utama (`src/app/`) agar cepat selesai dalam 3–4 hari:

```text
src/
├── lib/
│   └── supabase.ts              # Koneksi client Supabase + Realtime
├── app/
│   ├── page.tsx                 # Halaman Login / Quick Role Switcher (Demo 4 Role)
│   ├── dashboard/
│   │   ├── student/page.tsx     # POV Mahasiswa: Jadwal Hari Ini + Live 10 Ruang + Alert Banner
│   │   ├── komting/page.tsx     # POV Komting: Fitur Mahasiswa + Tombol Update & Input Jadwal
│   │   ├── lecturer/page.tsx    # POV Dosen: Update Status + Auto Filter Ruang Kosong
│   │   └── admin/page.tsx       # POV Staf Prodi: Upload CSV + Log Perubahan Harian + Kunci Ruang
│   └── api/
│       └── available-rooms/route.ts  # Logika SQL cek ruang bebas bentrok di jam tertentu
```

### Tips Khusus untuk Demo Video (Maksimal 2 Menit - 30 Nov 2026)

- Buat **tombol pindah peran cepat (_Quick Role Switcher_)** di pojok atas atau halaman awal agar saat merekam layar video 2 menit, kamu bisa menunjukkan:
  1. **Staf Prodi** melihat 10 ruang kelas & log.
  2. **Dosen** menggeser jam kuliah pagi ke sore → sistem otomatis hanya menampilkan ruang kosong bebas bentrok.
  3. **Mahasiswa** langsung mendapat notifikasi prioritas + bunyi alarm dan status ruang di papan _Live Room_ berubah seketika.
