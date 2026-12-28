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

## Milestone 2: REST API
Setiap modul punya `GET /api/[modul]?q=`, `GET /api/[modul]/:id`, `POST /api/[modul]`, `PUT /api/[modul]/:id`, `DELETE /api/[modul]/:id`.

| Modul | Contoh body POST/PUT | Penanggung jawab (NIM) |
|---|---|---|
| kamar | `{"nomor_kamar":"D1","tipe":"Basic","harga_bulanan":500000,"status":"kosong","fasilitas":[{"id":1,"kondisi":"baik"}]}` | [isi] |
| penghuni | `{"id_kamar":2,"nama":"Budi","no_hp":"081234567890","tanggal_masuk":"2026-12-01","status":"aktif"}` | [isi] |
| pembayaran | `{"id_penghuni":7,"periode":"2026-12","jumlah":500000,"tanggal_bayar":"2026-12-05","status":"lunas"}` | [isi] |
| fasilitas | `{"id_kamar":2,"id_fasilitas":3,"kondisi":"baik"}` | [isi] |
| jenis-fasilitas | `{"nama_fasilitas":"Meja Belajar"}` | [isi] |
| keluhan | `{"id_kamar":1,"judul":"AC panas","deskripsi":"AC tidak dingin","status":"menunggu","tanggal_lapor":"2026-12-28"}` | [isi] |

Respons sukses: `{"sukses":true,"pesan":"...","data":{}}` (daftar menyertakan `total`). Galat: `{"sukses":false,"pesan":"..."}`. Status: 200, 201, 400, 404, 500.

### Public API eksternal
Open-Meteo (`https://api.open-meteo.com/v1/forecast`), dipanggil langsung dari browser (tanpa API key). Dipilih untuk membantu jadwal perawatan kos berdasarkan cuaca Denpasar; punya loading state dan tombol Coba Lagi.

### Menjalankan
`npm install`, salin `.env.example` ke `.env`, impor `database.sql` (menghapus data lama), lalu `npm run dev` dan buka http://localhost:3000.

### Contoh respons modul Kamar
- `GET /api/kamar` → 200 `{"sukses":true,"pesan":"Data berhasil dimuat.","total":1,"data":[{"id_kamar":1,"nomor_kamar":"A1","tipe":"Elite","harga_bulanan":3000000,"status":"terisi"}]}`
- `GET /api/kamar/1` → 200, `data` berisi kamar beserta `penghuni`, `fasilitas`, `pilihan`
- `POST /api/kamar` → 201 `{"sukses":true,"pesan":"Kamar berhasil ditambahkan.","data":{"insertId":10,"nomor_kamar":"D1"}}`
- `PUT /api/kamar/10` → 200 `{"sukses":true,"pesan":"Kamar berhasil diperbarui.","data":{"id_kamar":10,"nomor_kamar":"D1"}}`
- `DELETE /api/kamar/10` → 200 `{"sukses":true,"pesan":"Kamar berhasil dihapus.","data":{"id":10}}`
- Galat (400/404/500): `{"sukses":false,"pesan":"Kamar tidak ditemukan."}`
