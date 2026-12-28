// app.js - konfigurasi aplikasi Express: middleware, variabel tampilan, rute, penanganan error.
// Tidak menjalankan server; server dijalankan oleh server.js.
require('dotenv').config({ quiet: true }); // harus paling awal: db.js membaca .env saat di-require
const express = require('express');
const path = require('path');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true })); // baca data formulir POST
app.use(express.static(path.join(__dirname, 'public')));

// Variabel yang tersedia di semua tampilan
app.use((req, res, next) => {
  res.locals.pesan = req.query.pesan || '';
  res.locals.tipe = req.query.tipe === 'error' ? 'error' : 'sukses';
  res.locals.rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
  next();
});

app.use(express.json());

// API JSON + halaman tanpa reload (didaftarkan sebelum rute EJS lama)
for (const m of ['kamar', 'penghuni', 'pembayaran', 'fasilitas', 'jenis-fasilitas', 'keluhan']) {
  app.use('/api/' + m, require('./routes/api/' + m));
}
app.use('/api', (req, res) => res.status(404).json({ sukses: false, pesan: 'Endpoint tidak ditemukan.' }));
for (const [url, modul, judul] of [['/penghuni', 'penghuni', 'Data Penghuni'],
  ['/pembayaran', 'pembayaran', 'Pembayaran'], ['/fasilitas/master', 'jenis-fasilitas', 'Jenis Fasilitas'],
  ['/fasilitas', 'fasilitas', 'Fasilitas per Kamar'], ['/keluhan', 'keluhan', 'Keluhan & Maintenance']]) {
  app.get(url, (req, res) => res.render('crud', { modul, judul, aktif: url.split('/')[1] }));
}

app.get('/', (req, res) => res.redirect('/kamar'));
app.use('/kamar', require('./routes/kamar'));
app.use('/penghuni', require('./routes/penghuni'));
app.use('/pembayaran', require('./routes/pembayaran'));
app.use('/fasilitas/master', require('./routes/fasilitas')); // harus SEBELUM /fasilitas
app.use('/fasilitas', require('./routes/fasilitaskamar'));
app.use('/keluhan', require('./routes/keluhan'));

app.use((req, res) => res.status(404).send('Halaman tidak ditemukan'));
app.use((err, req, res, next) => {
  console.error(err);
  if (req.originalUrl.startsWith('/api/')) {
    const s = err.status === 400 ? 400 : 500;
    return res.status(s).json({ sukses: false, pesan: s === 400 ? 'JSON tidak valid.' : 'Terjadi kesalahan pada server.' });
  }
  res.status(500).send('Terjadi kesalahan pada server');
});

module.exports = app;