// Pembuat 5 endpoint CRUD JSON. Semua nilai dikirim ke SQL lewat placeholder (?).
const express = require('express');
const pool = require('../config/db');

const galat = (status, pesan) => Object.assign(new Error(pesan), { status });
const DB_400 = { 1062: 'Data sudah ada (duplikat).', 1451: 'Data masih dipakai data lain.', 1452: 'Data terkait tidak ditemukan.', 1292: 'Format tanggal tidak valid.' };

module.exports = (o) => {
  const router = express.Router();
  const bungkus = (fn) => async (req, res) => {
    try { await fn(req, res); } catch (err) {
      console.error(err);
      const status = err.status || (DB_400[err.errno] ? 400 : 500);
      res.status(status).json({ sukses: false, pesan: err.status ? err.message : DB_400[err.errno] || 'Terjadi kesalahan pada server.' });
    }
  };
  const kirim = (res, status, pesan, data) =>
    res.status(status).json({ sukses: true, pesan, ...(Array.isArray(data) && { total: data.length }), data });
  const cari = async (id) => {
    if (!/^\d+$/.test(id)) throw galat(404, 'Data tidak ditemukan.');
    const [rows] = await pool.execute(`${o.select} WHERE t.${o.pk} = ?`, [id]);
    if (!rows.length) throw galat(404, 'Data tidak ditemukan.');
    return o.detail ? o.detail(rows[0]) : rows[0];
  };
  const validasi = (body = {}) => {
    const d = {};
    for (const [nama, [pola, wajib = true]] of Object.entries(o.fields)) {
      const v = String(body[nama] ?? '').trim();
      if (!v && !wajib) { d[nama] = null; continue; }
      if (!v || !pola.test(v)) throw galat(400, `Validasi gagal: kolom ${nama} tidak valid.`);
      d[nama] = v;
    }
    const pesan = o.cek?.(d, body);
    if (pesan) throw galat(400, pesan);
    return d;
  };

  router.get('/', bungkus(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const [rows] = await pool.execute(`${o.select} WHERE CONCAT_WS(' ', ${o.cari}) LIKE ? ORDER BY t.${o.pk} DESC`, [`%${q}%`]);
    kirim(res, 200, 'Data berhasil dimuat.', rows);
  }));
  router.get('/:id', bungkus(async (req, res) => kirim(res, 200, 'Data berhasil dimuat.', await cari(req.params.id))));
  router.post('/', bungkus(async (req, res) => {
    const d = validasi(req.body);
    let id;
    if (o.buat) id = await o.buat(d, req.body);
    else {
      const k = Object.keys(d);
      const [h] = await pool.execute(`INSERT INTO ${o.tabel} (${k}) VALUES (${k.map(() => '?')})`, Object.values(d));
      id = h.insertId;
    }
    kirim(res, 201, 'Data berhasil ditambahkan.', { insertId: id, ...(await cari(String(id))) });
  }));
  router.put('/:id', bungkus(async (req, res) => {
    const { id } = req.params;
    await cari(id);
    const d = validasi(req.body);
    if (o.ubah) await o.ubah(id, d, req.body);
    else await pool.execute(`UPDATE ${o.tabel} SET ${Object.keys(d).map((k) => `${k} = ?`)} WHERE ${o.pk} = ?`, [...Object.values(d), id]);
    kirim(res, 200, 'Data berhasil diperbarui.', await cari(id));
  }));
  router.delete('/:id', bungkus(async (req, res) => {
    const { id } = req.params;
    await cari(id);
    if (o.hapus) await o.hapus(id);
    else await pool.execute(`DELETE FROM ${o.tabel} WHERE ${o.pk} = ?`, [id]);
    kirim(res, 200, 'Data berhasil dihapus.', { id: Number(id) });
  }));
  return router;
};
