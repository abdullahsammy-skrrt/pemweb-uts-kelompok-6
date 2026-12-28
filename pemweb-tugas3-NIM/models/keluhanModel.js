const db = require('../config/db');

const KeluhanModel = {
  getAll: async (status) => {
    const params = [];
    let where = '';

    if (status && ['menunggu', 'diproses', 'selesai'].includes(status.toLowerCase())) {
      where = 'WHERE LOWER(k.status) = ?';
      params.push(status.toLowerCase());
    }

    const [rows] = await db.query(`
      SELECT k.*, km.nomor_kamar, p.nama AS nama_penghuni
      FROM keluhan k
      JOIN kamar km ON k.id_kamar = km.id_kamar
      LEFT JOIN penghuni p ON k.id_penghuni = p.id_penghuni
      ${where}
      ORDER BY k.tanggal_lapor DESC
    `, params);
    return rows;
  },
  getById: async (id) => {
    const [rows] = await db.query('SELECT * FROM keluhan WHERE id_keluhan = ?', [id]);
    return rows[0];
  },
  create: async (data) => {
    const { id_kamar, id_penghuni, judul, deskripsi, status, tanggal_lapor } = data;
    await db.query(
      'INSERT INTO keluhan (id_kamar, id_penghuni, judul, deskripsi, status, tanggal_lapor) VALUES (?, ?, ?, ?, ?, ?)',
      [id_kamar, id_penghuni || null, judul, deskripsi, status || 'menunggu', tanggal_lapor]
    );
  },
  update: async (id, data) => {
    const { id_kamar, id_penghuni, judul, deskripsi, status, tanggal_lapor } = data;
    await db.query(
      'UPDATE keluhan SET id_kamar=?, id_penghuni=?, judul=?, deskripsi=?, status=?, tanggal_lapor=? WHERE id_keluhan=?',
      [id_kamar, id_penghuni || null, judul, deskripsi, status, tanggal_lapor, id]
    );
  },
  delete: async (id) => {
    await db.query('DELETE FROM keluhan WHERE id_keluhan = ?', [id]);
  }
};

module.exports = KeluhanModel;