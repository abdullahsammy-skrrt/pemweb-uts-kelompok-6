
const pool = require('../config/db');

// Daftar fasilitas untuk halaman EJS sebelumnya
async function daftar(cari, limit, offset) {
    const [hitung] = await pool.execute(
        `SELECT COUNT(*) AS total FROM fasilitas
         WHERE nama_fasilitas LIKE CONCAT('%', ?, '%')`,
        [cari]
    );

    const [data] = await pool.execute(
        `SELECT f.id_fasilitas, f.nama_fasilitas,
            (SELECT COUNT(*) FROM fasilitas_kamar fk
             WHERE fk.id_fasilitas = f.id_fasilitas) AS jumlah_kamar
         FROM fasilitas f
         WHERE f.nama_fasilitas LIKE CONCAT('%', ?, '%')
         ORDER BY f.nama_fasilitas
         LIMIT ? OFFSET ?`,
        [cari, String(limit), String(offset)]
    );

    return { data, total: hitung[0].total };
}

// Daftar dan pencarian melalui REST API
async function daftarApi(cari = '') {
    const [rows] = await pool.execute(
        `SELECT f.id_fasilitas, f.nama_fasilitas,
            (SELECT COUNT(*) FROM fasilitas_kamar fk
             WHERE fk.id_fasilitas = f.id_fasilitas) AS jumlah_kamar
         FROM fasilitas f
         WHERE f.nama_fasilitas LIKE ?
         ORDER BY f.nama_fasilitas`,
        [`%${cari}%`]
    );

    return rows;
}

// Daftar fasilitas untuk dropdown kamar
async function semua() {
    const [rows] = await pool.execute(
        'SELECT id_fasilitas, nama_fasilitas FROM fasilitas ORDER BY nama_fasilitas'
    );

    return rows;
}

// Detail fasilitas berdasarkan ID
async function cariById(id) {
    const [rows] = await pool.execute(
        'SELECT * FROM fasilitas WHERE id_fasilitas = ?',
        [id]
    );

    return rows[0] || null;
}

// Tambah fasilitas
async function buat(nama) {
    const [hasil] = await pool.execute(
        'INSERT INTO fasilitas (nama_fasilitas) VALUES (?)',
        [nama]
    );

    return hasil.insertId;
}

// Edit fasilitas
async function ubah(id, nama) {
    const [hasil] = await pool.execute(
        'UPDATE fasilitas SET nama_fasilitas = ? WHERE id_fasilitas = ?',
        [nama, id]
    );

    return hasil.affectedRows;
}

// Periksa penggunaan fasilitas
async function jumlahDipakai(id) {
    const [rows] = await pool.execute(
        'SELECT COUNT(*) AS total FROM fasilitas_kamar WHERE id_fasilitas = ?',
        [id]
    );

    return rows[0].total;
}

// Hapus fasilitas
async function hapus(id) {
    const [hasil] = await pool.execute(
        `DELETE FROM fasilitas
         WHERE id_fasilitas = ?
         AND NOT EXISTS (
             SELECT 1 FROM fasilitas_kamar
             WHERE id_fasilitas = ?
         )`,
        [id, id]
    );

    return hasil.affectedRows;
}

module.exports = {
    daftar,
    daftarApi,
    semua,
    cariById,
    buat,
    ubah,
    jumlahDipakai,
    hapus
};
