const Pembayaran = require('../models/pembayaranModel');
const { kosong } = require('./helpers');

const bacaForm = (b = {}) => ({
  id_penghuni: Number(b.id_penghuni),
  periode: String(b.periode || '').trim(),
  jumlah: Number(b.jumlah),
  tanggal_bayar: b.tanggal_bayar ? String(b.tanggal_bayar).trim() : null,
  status: String(b.status || '').trim()
});

const validasi = (b = {}) => {
  const data = bacaForm(b);
  if (kosong(data.id_penghuni, data.periode, data.jumlah, data.status)) {
    return { error: 'Validasi gagal: id_penghuni, periode, jumlah, dan status wajib diisi.' };
  }
  if (!Number.isInteger(data.id_penghuni) || data.id_penghuni <= 0) {
    return { error: 'Validasi gagal: id_penghuni tidak valid.' };
  }
  if (!Number.isFinite(data.jumlah) || data.jumlah <= 0) {
    return { error: 'Validasi gagal: jumlah harus lebih dari 0.' };
  }
  return { data };
};

const apiDaftar = async (req, res) => {
  try {
    const q = (req.query.q || req.query.cari || '').trim();
    const hasil = await Pembayaran.daftar(q, 100, 0);
    const list = Array.isArray(hasil) ? hasil : (hasil.data || []);
    return res.status(200).json({
      sukses: true,
      pesan: 'Data pembayaran berhasil dimuat',
      total: list.length,
      data: list
    });
  } catch (err) {
    console.error('GET /api/pembayaran:', err);
    return res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
  }
};

const apiDetail = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ sukses: false, pesan: 'Validasi gagal: ID tidak valid.' });
    }
    const item = await Pembayaran.cariById(id);
    if (!item) {
      return res.status(404).json({ sukses: false, pesan: 'Data pembayaran tidak ditemukan.' });
    }
    return res.status(200).json({
      sukses: true,
      pesan: 'Detail pembayaran berhasil dimuat',
      total: 1,
      data: item
    });
  } catch (err) {
    console.error('GET /api/pembayaran/:id:', err);
    return res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
  }
};

const apiBuat = async (req, res) => {
  try {
    const { error, data } = validasi(req.body);
    if (error) return res.status(400).json({ sukses: false, pesan: error });

    const insertId = await Pembayaran.buat(data);
    const created = insertId ? await Pembayaran.cariById(insertId) : null;

    return res.status(201).json({
      sukses: true,
      pesan: 'Pembayaran berhasil ditambahkan',
      total: 1,
      data: created || { id_pembayaran: insertId, id: insertId, ...data }
    });
  } catch (err) {
    console.error('POST /api/pembayaran:', err);
    return res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
  }
};

const apiUbah = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ sukses: false, pesan: 'Validasi gagal: ID tidak valid.' });
    }
    const existing = await Pembayaran.cariById(id);
    if (!existing) {
      return res.status(404).json({ sukses: false, pesan: 'Data pembayaran tidak ditemukan.' });
    }
    const { error, data } = validasi(req.body);
    if (error) return res.status(400).json({ sukses: false, pesan: error });

    await Pembayaran.ubah(id, data);
    const updated = await Pembayaran.cariById(id);

    return res.status(200).json({
      sukses: true,
      pesan: 'Pembayaran berhasil diperbarui',
      total: 1,
      data: updated || { id_pembayaran: id, id, ...data }
    });
  } catch (err) {
    console.error('PUT /api/pembayaran/:id:', err);
    return res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
  }
};

const apiHapus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ sukses: false, pesan: 'Validasi gagal: ID tidak valid.' });
    }
    const existing = await Pembayaran.cariById(id);
    if (!existing) {
      return res.status(404).json({ sukses: false, pesan: 'Data pembayaran tidak ditemukan.' });
    }

    await Pembayaran.hapus(id);
    return res.status(200).json({
      sukses: true,
      pesan: 'Pembayaran berhasil dihapus',
      total: 0,
      data: null
    });
  } catch (err) {
    console.error('DELETE /api/pembayaran/:id:', err);
    return res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { apiDaftar, apiDetail, apiBuat, apiUbah, apiHapus };