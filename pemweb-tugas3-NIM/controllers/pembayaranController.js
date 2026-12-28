const Pembayaran = require('../models/pembayaranModel');
const Penghuni = require('../models/penghuniModel');

const tampilDaftar = async (req, res, next) => {
  try {
    const cari = String(req.query.cari || '').trim();
    const limit = 10;
    const halaman = Math.max(1, Number(req.query.halaman || req.query.page || 1));
    const offset = (halaman - 1) * limit;
    const { data, total } = await Pembayaran.daftar(cari, limit, offset);

    return res.render('pembayaran/index', {
      data,
      cari,
      offset,
      total,
      halaman,
      totalHalaman: Math.max(1, Math.ceil(total / limit))
    });
  } catch (err) {
    return next(err);
  }
};

const ambilDaftarPenghuni = async () => {
  if (!Penghuni) return [];
  if (typeof Penghuni.daftar === 'function') {
    const res = await Penghuni.daftar('', 200, 0);
    return Array.isArray(res) ? res : (res.data || []);
  }
  if (typeof Penghuni.findAll === 'function') {
    const res = await Penghuni.findAll('');
    return Array.isArray(res) ? res : (res.data || []);
  }
  return [];
};

const tampilFormTambah = async (req, res, next) => {
  try {
    const listPenghuni = await ambilDaftarPenghuni();
    return res.render('pembayaran/form', {
      item: null,
      action: '/pembayaran/tambah',
      penghuni: listPenghuni,
      daftarPenghuni: listPenghuni
    });
  } catch (err) {
    return next(err);
  }
};

const tampilFormEdit = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const row = await Pembayaran.cariById(id);
    if (!row) {
      return res.redirect('/pembayaran?tipe=error&pesan=' + encodeURIComponent('Data pembayaran tidak ditemukan.'));
    }
    const listPenghuni = await ambilDaftarPenghuni();
    return res.render('pembayaran/form', {
      item: row,
      action: `/pembayaran/${encodeURIComponent(id)}/edit`,
      penghuni: listPenghuni,
      daftarPenghuni: listPenghuni
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  tampilDaftar,
  tampilFormTambah,
  tampilFormEdit
};