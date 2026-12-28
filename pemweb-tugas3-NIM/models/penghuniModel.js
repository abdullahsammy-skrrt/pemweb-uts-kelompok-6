const pool = require('../config/db');

async function sinkronKamar(conn, idKamar) {
    await conn.execute(
        `UPDATE kamar SET status = 'terisi'
        WHERE id_kamar = ? AND status = 'kosong'
        AND EXISTS (SELECT 1 FROM penghuni WHERE id_kamar = ? AND status = 'aktif')`,
        [idKamar, idKamar]
    );
    await conn.execute(
        `UPDATE kamar SET status = 'kosong'
        WHERE id_kamar = ? AND status = 'terisi'
        AND NOT EXISTS (SELECT 1 FROM penghuni WHERE id_kamar = ? AND status = 'aktif')`,
        [idKamar, idKamar]
    );
}

async function daftar(cari, limit, offset) {
    const [hitung] = await pool.execute(
        `SELECT COUNT(*) AS total
        FROM penghuni p JOIN kamar k ON p.id_kamar = k.id_kamar
        WHERE p.nama LIKE CONCAT('%', ?, '%') OR k.nomor_kamar LIKE CONCAT('%', ?, '%')`,
        [cari, cari]
    );
    const [data] = await pool.execute(
        `SELECT p.id_penghuni, p.nama, p.no_hp, p.tanggal_masuk, p.status, k.nomor_kamar
        FROM penghuni p JOIN kamar k ON p.id_kamar = k.id_kamar
        WHERE p.nama LIKE CONCAT('%', ?, '%') OR k.nomor_kamar LIKE CONCAT('%', ?, '%')
        ORDER BY p.nama
        LIMIT ? OFFSET ?`,
        [cari, cari, String(limit), String(offset)]
    );
    return { data, total: hitung[0].total };
}

async function cariById(id) {
    const [rows] = await pool.execute('SELECT * FROM penghuni WHERE id_penghuni = ?', [id]);
    return rows[0] || null;
}

async function opsiDropdown() {
    const [rows] = await pool.execute(
        `SELECT p.id_penghuni, p.nama, k.nomor_kamar
        FROM penghuni p JOIN kamar k ON p.id_kamar = k.id_kamar
        ORDER BY p.nama`
    );
    return rows;
}

async function buat(d) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const [hasil] = await conn.execute(
            'INSERT INTO penghuni (id_kamar, nama, no_hp, tanggal_masuk, status) VALUES (?, ?, ?, ?, ?)',
            [d.id_kamar, d.nama, d.no_hp, d.tanggal_masuk, d.status]
        );
        await sinkronKamar(conn, d.id_kamar);
        await conn.commit();
        return hasil.insertId;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

async function ubah(id, d) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const [lama] = await conn.execute('SELECT id_kamar FROM penghuni WHERE id_penghuni = ?', [id]);
        await conn.execute(
            'UPDATE penghuni SET id_kamar = ?, nama = ?, no_hp = ?, tanggal_masuk = ?, status = ? WHERE id_penghuni = ?',
            [d.id_kamar, d.nama, d.no_hp, d.tanggal_masuk, d.status, id]
        );
        if (lama.length > 0 && String(lama[0].id_kamar) !== String(d.id_kamar)) {
            await sinkronKamar(conn, lama[0].id_kamar);
        }
        await sinkronKamar(conn, d.id_kamar);
        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

async function hapus(id) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const [rows] = await conn.execute('SELECT id_kamar FROM penghuni WHERE id_penghuni = ?', [id]);
        await conn.execute('DELETE FROM pembayaran WHERE id_penghuni = ?', [id]);
        await conn.execute('DELETE FROM penghuni WHERE id_penghuni = ?', [id]);
        if (rows.length > 0) {
            await sinkronKamar(conn, rows[0].id_kamar);
        }
        await conn.commit();
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

async function hapusBanyak(ids) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const kamarTerdampak = new Set();
        let terhapus = 0;
        for (const id of ids) {
            const [rows] = await conn.execute('SELECT id_kamar FROM penghuni WHERE id_penghuni = ?', [id]);
            if (rows.length === 0) continue;
            kamarTerdampak.add(rows[0].id_kamar);
            await conn.execute('DELETE FROM pembayaran WHERE id_penghuni = ?', [id]);
            const [hasil] = await conn.execute('DELETE FROM penghuni WHERE id_penghuni = ?', [id]);
            terhapus += hasil.affectedRows;
        }
        for (const idKamar of kamarTerdampak) {
            await sinkronKamar(conn, idKamar);
        }
        await conn.commit();
        return terhapus;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

module.exports = { daftar, cariById, opsiDropdown, buat, ubah, hapus, hapusBanyak };