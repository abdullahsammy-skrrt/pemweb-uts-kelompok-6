# Manajemen Kos — Tugas 3 Pemrograman Web

Aplikasi web CRUD relasional untuk mengelola kos: **kamar**, **penghuni**, **pembayaran bulanan**, dan **fasilitas**.
Dibangun dengan Express, EJS, dan MySQL (`mysql2` Connection Pool berbasis Promise).

- **Nama / NIM / Kelas:** [isi nama] / [isi NIM] / [isi kelas]
- **Tema:** Manajemen Kos
- **Video YouTube (PUBLIC):** [tempel tautan video di sini]

## Relasi Tabel

| Tabel | Kunci Asing | Aturan hapus |
|---|---|---|
| `kamar` | – | – |
| `penghuni` | `id_kamar` → `kamar` | RESTRICT (kamar yang masih dihuni tidak bisa dihapus) |
| `pembayaran` | `id_penghuni` → `penghuni` | RESTRICT (penghuni yang punya riwayat bayar tidak bisa dihapus) |
| `fasilitas` (master) | – | – (jenis fasilitas yang masih dipakai kamar tidak bisa dihapus) |
| `fasilitas_kamar` | `id_kamar` → `kamar`, `id_fasilitas` → `fasilitas` | CASCADE pada kamar (alokasi ikut terhapus bersama kamarnya), RESTRICT pada fasilitas |

Alur: `kamar` 1 — N `penghuni` 1 — N `pembayaran`, dan `kamar` N — N `fasilitas` lewat tabel `fasilitas_kamar`.
`fasilitas` hanya menyimpan **jenis** fasilitas (data master); `fasilitas_kamar` menyimpan fasilitas apa saja yang ada di tiap kamar beserta **kondisi** (baik/rusak) dan keterangan kerusakannya, sehingga kondisi AC kamar A01 tidak memengaruhi AC kamar lain.
Satu kamar hanya boleh memiliki satu baris per jenis fasilitas (`UNIQUE (id_kamar, id_fasilitas)`).
Satu penghuni hanya boleh punya satu pembayaran per periode bulan (`UNIQUE (id_penghuni, periode)`).

## Fitur

- CRUD lengkap untuk keempat modul (daftar berpaginasi + pencarian, formulir tambah/edit, hapus).
- **Popup detail kamar**: klik nomor kamar pada halaman Kamar untuk melihat penghuni aktif, status pembayaran terbaru (Lunas / Belum Lunas), dan fasilitas beserta kondisinya (data diambil dari database lewat `GET /kamar/:id/detail`).
- **Form Tambah/Edit Kamar** memiliki pemilih fasilitas dari data master: centang fasilitas, pilih kondisi Baik/Rusak, keterangan wajib saat Rusak. Kamar dan fasilitasnya disimpan dalam satu transaksi.
- **Halaman Fasilitas** menampilkan fasilitas per kamar, dengan tombol Update Kondisi dan Lepas dari kamar. Jenis fasilitas baru ditambahkan di *Kelola Jenis Fasilitas* (`/fasilitas/master`) dan langsung muncul sebagai pilihan di form kamar.
- Seluruh query memakai **prepared statements** (`pool.execute` dengan tanda `?`), tanpa penggabungan string pada SQL.
- Konfigurasi database dibaca dari `.env` (tidak ikut ke GitHub, contoh ada di `.env.example`).
- Pola **Post-Redirect-Get**: setiap POST tambah / ubah / hapus diakhiri `res.redirect()`.

## Cara Menjalankan (Laragon)

1. Pastikan Node.js versi 18 atau lebih baru (`node -v`), lalu jalankan **Start All** di Laragon (MySQL aktif).
2. Impor `database.sql` (membuat database `kos_db`, tabel, dan data contoh; **menghapus** data lama). Salah satu cara:
   - HeidiSQL / DBeaver / phpMyAdmin: buka koneksi, lalu jalankan isi `database.sql`, atau
   - Terminal Laragon: `mysql -u root < database.sql`
   - Sudah punya database `kos_db` versi lama berisi data yang ingin dipertahankan? Jangan impor `database.sql`; jalankan `migrasi-fasilitas.sql` satu kali saja untuk mengubah tabel `fasilitas` lama menjadi master + `fasilitas_kamar`.
3. Salin `.env.example` menjadi `.env` (isi default sudah cocok untuk Laragon: user `root`, password kosong).
4. Pasang dependensi dan jalankan:

   ```bash
   npm install
   npm start
   ```
5. Buka <http://localhost:3000>.

## Struktur Proyek

```
├── server.js          # titik masuk, middleware, pemasangan rute
├── db.js              # MySQL Connection Pool
├── helpers.js         # paginasi, pesan notifikasi, validasi sederhana
├── routes/            # kamar.js, penghuni.js, pembayaran.js, fasilitas.js
├── views/             # template EJS (partials + 4 modul; partials/pilih-fasilitas.ejs = pemilih fasilitas)
├── public/            # style.css, glass.js, kamar.js (popup detail), fasilitas-form.js (form fasilitas)
├── database.sql       # DDL + data awal
├── migrasi-fasilitas.sql  # migrasi database lama (opsional)
├── .env.example
└── .gitignore
```
## REST API Modul Keluhan & Maintenance

### Penanggung Jawab
- Nama: [Abdullah sami]
- NIM: [42530018]
- Modul: Keluhan & Maintenance

### Kontrak Endpoint REST API

| Method | Endpoint | Fungsi | Status Code |
|---|---|---|---|
| GET | `/api/keluhan` | Daftar keluhan | 200, 500 |
| GET | `/api/keluhan/:id` | Detail keluhan | 200, 404, 500 |
| POST | `/api/keluhan` | Tambah keluhan | 201, 400, 500 |
| PUT | `/api/keluhan/:id` | Edit keluhan | 200, 400, 404, 500 |
| DELETE | `/api/keluhan/:id` | Hapus keluhan | 200, 404, 500 |

### Pencarian dan Filter

- `/api/keluhan?q=AC`
- `/api/keluhan?status=selesai`
- `/api/keluhan?q=AC&status=selesai`

### Contoh Request POST dan PUT

Content-Type: application/json

```json
{
  "id_kamar": 1,
  "id_penghuni": 1,
  "judul": "AC kamar tidak dingin",
  "deskripsi": "AC perlu diperiksa dan dibersihkan.",
  "tanggal_lapor": "2026-12-28",
  "status": "menunggu"
}
```

### Contoh Respons GET Berhasil (200)

```json
{
  "sukses": true,
  "pesan": "Data keluhan berhasil dimuat.",
  "total": 0,
  "data": []
}
```

GET detail dan PUT mengembalikan satu objek keluhan
pada properti `data`. POST mengembalikan `insertId`
beserta objek keluhan yang baru dibuat.

### Contoh Respons DELETE (200)

```json
{
  "sukses": true,
  "pesan": "Keluhan berhasil dihapus."
}
```

### Contoh Respons Error (404)

```json
{
  "sukses": false,
  "pesan": "Keluhan tidak ditemukan."
}
```

### Implementasi Frontend

- Fetch API menggunakan async/await.
- Try...catch...finally.
- CRUD tanpa full-page reload.
- Live search menggunakan debounce.
- Validasi Regex real-time.
- Custom Modal dan Event Delegation.
- DocumentFragment, textContent, dan replaceChildren.
- Idle, Loading, Success, Empty, dan Error + Retry.
- Pencegahan double-submit.

### Pengujian

- Pemeriksaan sintaks JavaScript: lulus.
- Pemeriksaan sintaks template EJS: lulus.
- Pengujian CRUD menggunakan mock data: berhasil dicoba.
- Pengujian integrasi MySQL asli: perlu dilakukan bersama tim.
- Peringatan npm audit: perlu ditinjau bersama tim.