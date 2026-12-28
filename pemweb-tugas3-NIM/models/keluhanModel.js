const db = require('../config/db');

const KeluhanModel = {

  // Mengambil seluruh keluhan dengan pencarian dan filter
  getAll: async (status = '', q = '') => {
    const params = [];
    const conditions = [];

    if (['menunggu', 'diproses', 'selesai'].includes(status)) {
      conditions.push('LOWER(k.status) = ?');
      params.push(status);
    }

    if (q.trim()) {
      const keyword = `%${q.trim()}%`;

      conditions.push(`(
        k.judul LIKE ?
        OR k.deskripsi LIKE ?
        OR km.nomor_kamar LIKE ?
        OR p.nama LIKE ?
        OR k.status LIKE ?
      )`);

      params.push(
        keyword,
        keyword,
        keyword,
        keyword,
        keyword
      );
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const [rows] = await db.execute(`
      SELECT
        k.id_keluhan,
        k.id_kamar,
        k.id_penghuni,
        k.judul,
        k.deskripsi,
        k.status,
        DATE_FORMAT(k.tanggal_lapor, '%Y-%m-%d')
          AS tanggal_lapor,
        km.nomor_kamar,
        p.nama AS nama_penghuni
      FROM keluhan k
      JOIN kamar km ON k.id_kamar = km.id_kamar
      LEFT JOIN penghuni p
        ON k.id_penghuni = p.id_penghuni
      ${where}
      ORDER BY k.tanggal_lapor DESC, k.id_keluhan DESC
    `, params);

    return rows;
  },

  // Mengambil detail berdasarkan ID
  getById: async (id) => {
    const [rows] = await db.execute(`
      SELECT
        k.id_keluhan,
        k.id_kamar,
        k.id_penghuni,
        k.judul,
        k.deskripsi,
        k.status,
        DATE_FORMAT(k.tanggal_lapor, '%Y-%m-%d')
          AS tanggal_lapor,
        km.nomor_kamar,
        p.nama AS nama_penghuni
      FROM keluhan k
      JOIN kamar km ON k.id_kamar = km.id_kamar
      LEFT JOIN penghuni p
        ON k.id_penghuni = p.id_penghuni
      WHERE k.id_keluhan = ?
    `, [id]);

    return rows[0] || null;
  },

  // Menambah keluhan
  create: async (data) => {
    const {
      id_kamar,
      id_penghuni,
      judul,
      deskripsi,
      status,
      tanggal_lapor
    } = data;

    const [result] = await db.execute(`
      INSERT INTO keluhan
      (id_kamar, id_penghuni, judul, deskripsi,
       status, tanggal_lapor)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      id_kamar,
      id_penghuni || null,
      judul,
      deskripsi,
      status || 'menunggu',
      tanggal_lapor
    ]);

    return result.insertId;
  },

  // Memperbarui keluhan
  update: async (id, data) => {
    const {
      id_kamar,
      id_penghuni,
      judul,
      deskripsi,
      status,
      tanggal_lapor
    } = data;

    const [result] = await db.execute(`
      UPDATE keluhan
      SET id_kamar = ?,
          id_penghuni = ?,
          judul = ?,
          deskripsi = ?,
          status = ?,
          tanggal_lapor = ?
      WHERE id_keluhan = ?
    `, [
      id_kamar,
      id_penghuni || null,
      judul,
      deskripsi,
      status,
      tanggal_lapor,
      id
    ]);

    return result.affectedRows;
  },

  // Menghapus keluhan
  delete: async (id) => {
    const [result] = await db.execute(
      'DELETE FROM keluhan WHERE id_keluhan = ?',
      [id]
    );

    return result.affectedRows;
  }
};

module.exports = KeluhanModel;