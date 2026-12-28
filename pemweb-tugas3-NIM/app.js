// app.js - konfigurasi aplikasi Express: middleware, variabel tampilan, rute, penanganan error.
// Tidak menjalankan server; server dijalankan oleh server.js.
require('dotenv').config({ quiet: true }); // harus paling awal: db.js membaca .env saat di-require
const express = require('express');
const path = require('path');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.locals.pesan = req.query.pesan || '';
  res.locals.tipe = req.query.tipe === 'error' ? 'error' : 'sukses';
  res.locals.rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
  next();
});

app.get('/', (req, res) => res.redirect('/kamar'));

const pembayaranRoutes = require('./routes/pembayaran');

app.use('/api/pembayaran', pembayaranRoutes.apiRouter);
app.use('/pembayaran', pembayaranRoutes);

app.use('/kamar', require('./routes/kamar'));
app.use('/penghuni', require('./routes/penghuni'));
app.use('/pembayaran', require('./routes/pembayaran'));
app.use('/fasilitas/master', require('./routes/fasilitas')); // harus SEBELUM /fasilitas
app.use('/fasilitas', require('./routes/fasilitaskamar'));
app.use('/keluhan', require('./routes/keluhan'));

app.use((req, res) => res.status(404).send('Halaman tidak ditemukan'));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Terjadi kesalahan pada server');
});

module.exports = app;