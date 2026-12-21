const pool = require('../config/db');

async function daftar(cari, limit, offset) {
    const [hitung] = await pool.execute(
        `SELECT COUNT(*) AS total FROM fasilitas WHERE nama_fasilitas LIKE CONCAT('%', ?, '%')`,
        [cari]
    );
    const [data] = await pool.execute(
        `SELECT f.id_fasilitas, f.nama_fasilitas,
            (SELECT COUNT(*) FROM fasilitas_kamar fk WHERE fk.id_fasilitas = f.id_fasilitas) AS jumlah_kamar
        FROM fasilitas f
        WHERE f.nama_fasilitas LIKE CONCAT('%', ?, '%')
        ORDER BY f.nama_fasilitas
        LIMIT ? OFFSET ?`,
        [cari, String(limit), String(offset)]
    );
    return { data, total: hitung[0].total };
}

async function semua() {
    const [rows] = await pool.execute('SELECT id_fasilitas, nama_fasilitas FROM fasilitas ORDER BY nama_fasilitas');
    return rows;
}

async function cariById(id) {
    const [rows] = await pool.execute('SELECT * FROM fasilitas WHERE id_fasilitas = ?', [id]);
    return rows[0] || null;
}

async function buat(nama) {
    await pool.execute('INSERT INTO fasilitas (nama_fasilitas) VALUES (?)', [nama]);
}

async function ubah(id, nama) {
    await pool.execute('UPDATE fasilitas SET nama_fasilitas = ? WHERE id_fasilitas = ?', [nama, id]);
}

async function jumlahDipakai(id) {
    const [rows] = await pool.execute('SELECT COUNT(*) AS total FROM fasilitas_kamar WHERE id_fasilitas = ?', [id]);
    return rows[0].total;
}

async function hapus(id) {
    await pool.execute('DELETE FROM fasilitas WHERE id_fasilitas = ?', [id]);
}

module.exports = { daftar, semua, cariById, buat, ubah, jumlahDipakai, hapus };