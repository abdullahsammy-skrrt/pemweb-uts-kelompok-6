
const Fasilitas = require('../models/fasilitasModel');

const regexNama = /^[A-Za-z0-9 ]{2,50}$/;

const validId = (id) =>
    /^\d+$/.test(String(id)) &&
    Number(id) > 0 &&
    Number(id) <= 4294967295;

const validasiNama = (body) => {
    const nama = body?.nama_fasilitas;

    if (typeof nama !== 'string') {
        return null;
    }

    const hasil = nama.trim();

    return regexNama.test(hasil) ? hasil : null;
};

const tanganiError = (res, err) => {
    console.error(err);

    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({
            sukses: false,
            pesan: 'Jenis fasilitas tersebut sudah ada.'
        });
    }

    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(400).json({
            sukses: false,
            pesan: 'Fasilitas masih digunakan oleh kamar.'
        });
    }

    return res.status(500).json({
        sukses: false,
        pesan: 'Terjadi kesalahan pada server.'
    });
};

// GET /api/fasilitas?q=...
const daftar = async (req, res) => {
    try {
        const cari = req.query.q ?? '';

        if (typeof cari !== 'string') {
            return res.status(400).json({
                sukses: false,
                pesan: 'Kata pencarian tidak valid.'
            });
        }

        const data = await Fasilitas.daftarApi(cari.trim());

        return res.status(200).json({
            sukses: true,
            pesan: 'Data fasilitas berhasil dimuat.',
            total: data.length,
            data
        });
    } catch (err) {
        return tanganiError(res, err);
    }
};

// GET /api/fasilitas/:id
const detail = async (req, res) => {
    try {
        const data = validId(req.params.id)
            ? await Fasilitas.cariById(req.params.id)
            : null;

        if (!data) {
            return res.status(404).json({
                sukses: false,
                pesan: 'Fasilitas tidak ditemukan.'
            });
        }

        return res.status(200).json({
            sukses: true,
            pesan: 'Detail fasilitas berhasil dimuat.',
            data
        });
    } catch (err) {
        return tanganiError(res, err);
    }
};

// POST /api/fasilitas
const tambah = async (req, res) => {
    try {
        const nama = validasiNama(req.body);

        if (!nama) {
            return res.status(400).json({
                sukses: false,
                pesan: 'Nama fasilitas wajib berisi 2-50 huruf atau angka.'
            });
        }

        const insertId = await Fasilitas.buat(nama);
        const data = await Fasilitas.cariById(insertId);

        return res.status(201).json({
            sukses: true,
            pesan: 'Fasilitas berhasil ditambahkan.',
            insertId,
            data
        });
    } catch (err) {
        return tanganiError(res, err);
    }
};

// PUT /api/fasilitas/:id
const ubah = async (req, res) => {
    try {
        const id = req.params.id;
        const nama = validasiNama(req.body);

        if (!nama) {
            return res.status(400).json({
                sukses: false,
                pesan: 'Nama fasilitas wajib berisi 2-50 huruf atau angka.'
            });
        }

        if (!validId(id) || !(await Fasilitas.cariById(id))) {
            return res.status(404).json({
                sukses: false,
                pesan: 'Fasilitas tidak ditemukan.'
            });
        }

        await Fasilitas.ubah(id, nama);

        const data = await Fasilitas.cariById(id);

        if (!data) {
            return res.status(404).json({
                sukses: false,
                pesan: 'Fasilitas tidak ditemukan.'
            });
        }

        return res.status(200).json({
            sukses: true,
            pesan: 'Fasilitas berhasil diperbarui.',
            data
        });
    } catch (err) {
        return tanganiError(res, err);
    }
};

// DELETE /api/fasilitas/:id
const hapus = async (req, res) => {
    try {
        const id = req.params.id;

        if (!validId(id) || !(await Fasilitas.cariById(id))) {
            return res.status(404).json({
                sukses: false,
                pesan: 'Fasilitas tidak ditemukan.'
            });
        }

        const dipakai = await Fasilitas.jumlahDipakai(id);

        if (dipakai > 0) {
            return res.status(400).json({
                sukses: false,
                pesan: `Fasilitas masih digunakan oleh ${dipakai} kamar.`
            });
        }

        const affectedRows = await Fasilitas.hapus(id);

        if (affectedRows === 0) {
            const masihAda = await Fasilitas.cariById(id);

            return res.status(masihAda ? 400 : 404).json({
                sukses: false,
                pesan: masihAda
                    ? 'Fasilitas masih digunakan oleh kamar.'
                    : 'Fasilitas tidak ditemukan.'
            });
        }

        return res.status(200).json({
            sukses: true,
            pesan: 'Fasilitas berhasil dihapus.'
        });
    } catch (err) {
        return tanganiError(res, err);
    }
};

module.exports = {
    daftar,
    detail,
    tambah,
    ubah,
    hapus
};
