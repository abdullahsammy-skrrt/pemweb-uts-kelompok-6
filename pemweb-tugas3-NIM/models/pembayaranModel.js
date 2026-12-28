const pool = require('../config/db');

const Pembayaran = {
  async daftar(cari = '', limit = 100, offset = 0) {
    const keyword = String(cari || '').trim();
    const safeLimit = Math.max(1, Number(limit) || 100);
    const safeOffset = Math.max(0, Number(offset) || 0);

    let whereSql = '';
    const params = [];

    if (keyword) {
      const pola = `%${keyword}%`;
      whereSql = `
        WHERE p.periode LIKE ?
           OR p.status LIKE ?
           OR pen.nama LIKE ?
           OR k.nomor_kamar LIKE ?
      `;
      params.push(pola, pola, pola, pola);
    }

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM pembayaran p
       LEFT JOIN penghuni pen ON p.id_penghuni = pen.id_penghuni
       LEFT JOIN kamar k ON pen.id_kamar = k.id_kamar
       ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT
         p.id_pembayaran,
         p.id_pembayaran AS id,
         p.id_penghuni,
         p.periode,
         p.jumlah,
         p.tanggal_bayar,
         p.status,
         pen.nama,
         k.nomor_kamar
       FROM pembayaran p
       LEFT JOIN penghuni pen ON p.id_penghuni = pen.id_penghuni
       LEFT JOIN kamar k ON pen.id_kamar = k.id_kamar
       ${whereSql}
       ORDER BY p.id_pembayaran DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, safeOffset]
    );

    return {
      data: rows,
      total: Number(countRows[0]?.total || 0)
    };
  },

  async cariById(id) {
    const [rows] = await pool.query(
      `SELECT
         p.id_pembayaran,
         p.id_pembayaran AS id,
         p.id_penghuni,
         p.periode,
         p.jumlah,
         p.tanggal_bayar,
         p.status,
         pen.nama,
         k.nomor_kamar
       FROM pembayaran p
       LEFT JOIN penghuni pen ON p.id_penghuni = pen.id_penghuni
       LEFT JOIN kamar k ON pen.id_kamar = k.id_kamar
       WHERE p.id_pembayaran = ?`,
      [Number(id)]
    );
    return rows[0] || null;
  },

  async buat(data) {
    const [result] = await pool.query(
      `INSERT INTO pembayaran (id_penghuni, periode, jumlah, tanggal_bayar, status)
       VALUES (?, ?, ?, ?, ?)`,
      [
        Number(data.id_penghuni),
        data.periode,
        Number(data.jumlah),
        data.tanggal_bayar || null,
        data.status
      ]
    );
    return result.insertId;
  },

  async ubah(id, data) {
    const [result] = await pool.query(
      `UPDATE pembayaran
       SET id_penghuni = ?, periode = ?, jumlah = ?, tanggal_bayar = ?, status = ?
       WHERE id_pembayaran = ?`,
      [
        Number(data.id_penghuni),
        data.periode,
        Number(data.jumlah),
        data.tanggal_bayar || null,
        data.status,
        Number(id)
      ]
    );
    return result.affectedRows;
  },

  async hapus(id) {
    const [result] = await pool.query(
      'DELETE FROM pembayaran WHERE id_pembayaran = ?',
      [Number(id)]
    );
    return result.affectedRows;
  }
};

module.exports = Pembayaran;