
require('dotenv').config({ quiet: true });

const express = require('express');
const path = require('path');

const app = express();

// Konfigurasi EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.locals.pesan = req.query.pesan || '';
  res.locals.tipe = req.query.tipe === 'error' ? 'error' : 'sukses';
  res.locals.rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
  next();
});

// Routes halaman
app.get('/', (req, res) => res.redirect('/kamar'));

const pembayaranRoutes = require('./routes/pembayaran');

app.use('/api/pembayaran', pembayaranRoutes.apiRouter);
app.use('/pembayaran', pembayaranRoutes);

app.use('/kamar', require('./routes/kamar'));
app.use('/penghuni', require('./routes/penghuni'));
app.use('/fasilitas/master', require('./routes/fasilitas'));
app.use('/fasilitas', require('./routes/fasilitaskamar'));
app.use('/keluhan', require('./routes/keluhan'));
app.use('/api/keluhan', require('./routes/apiKeluhan'));

// REST API Fasilitas - Milestone 2
app.use('/api/fasilitas', require('./routes/fasilitasApiRoutes'));
app.use('/api/fasilitas-kamar', require('./routes/fasilitasKamarApiRoutes'));

// Penanganan halaman atau endpoint tidak ditemukan
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      sukses: false,
      pesan: 'Endpoint API tidak ditemukan.'
    });
  }

  res.status(404).send('Halaman tidak ditemukan');
});

// Penanganan error server
app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  if (req.originalUrl.startsWith('/api/')) {
    const status = err.status === 400 ? 400 : 500;

    return res.status(status).json({
      sukses: false,
      pesan: status === 400
        ? 'Format request tidak valid.'
        : 'Terjadi kesalahan pada server.'
    });
  }

  res.status(500).send('Terjadi kesalahan pada server');
});

module.exports = app;
