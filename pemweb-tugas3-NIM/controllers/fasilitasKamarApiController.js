
const FasilitasKamar = require('../models/fasilitaskamarModel');
const { PER_PAGE, bacaKondisi } = require('./helpers');

const gagal = (res, status, pesan) =>
    res.status(status).json({ sukses: false, pesan });

const idValid = (id) =>
    /^\d+$/.test(String(id)) &&
    Number.isSafeInteger(Number(id)) &&
    Number(id) > 0;

const daftar = async (req, res) => {
    const cari = String(req.query.q || '').trim();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const offset = (page - 1) * PER_PAGE;

    const { kamar, total } =
        await FasilitasKamar.daftarPerKamar(cari, PER_PAGE, offset);

    res.json({
        sukses: true,
        pesan: 'Data fasilitas kamar berhasil dimuat.',
        total,
        page,
        totalHalaman: Math.ceil(total / PER_PAGE) || 1,
        data: kamar
    });
};

const detail = async (req, res) => {
    if (!idValid(req.params.id)) {
        return gagal(res, 400, 'ID tidak valid.');
    }

    const item = await FasilitasKamar.cariById(req.params.id);

    if (!item) {
        return gagal(res, 404, 'Fasilitas kamar tidak ditemukan.');
    }

    res.json({
        sukses: true,
        data: item
    });
};

const tambah = async (req, res) => {
    const body = req.body || {};
    const { id_kamar, id_fasilitas } = body;

    if (!idValid(id_kamar) || !idValid(id_fasilitas)) {
        return gagal(res, 400, 'Kamar dan fasilitas wajib dipilih.');
    }

    const { kondisi, keterangan, error } = bacaKondisi(body);

    if (error) {
        return gagal(res, 400, error);
    }

    try {
        await FasilitasKamar.tambah(
            id_kamar,
            id_fasilitas,
            kondisi,
            keterangan
        );

        res.status(201).json({
            sukses: true,
            pesan: 'Fasilitas berhasil dipasang ke kamar.'
        });
    } catch (err) {
        if (err.errno === 1062) {
            return gagal(res, 409, 'Kamar sudah memiliki fasilitas tersebut.');
        }

        if (err.errno === 1452) {
            return gagal(res, 400, 'Kamar atau fasilitas tidak ditemukan.');
        }

        throw err;
    }
};

const perbarui = async (req, res) => {
    const id = req.params.id;

    if (!idValid(id)) {
        return gagal(res, 400, 'ID tidak valid.');
    }

    const { kondisi, keterangan, error } =
        bacaKondisi(req.body || {});

    if (error) {
        return gagal(res, 400, error);
    }

    if (!(await FasilitasKamar.cariById(id))) {
        return gagal(res, 404, 'Fasilitas kamar tidak ditemukan.');
    }

    await FasilitasKamar.ubahKondisi(id, kondisi, keterangan);

    res.json({
        sukses: true,
        pesan: 'Kondisi fasilitas berhasil diperbarui.'
    });
};

const hapus = async (req, res) => {
    const id = req.params.id;

    if (!idValid(id)) {
        return gagal(res, 400, 'ID tidak valid.');
    }

    if (!(await FasilitasKamar.cariById(id))) {
        return gagal(res, 404, 'Fasilitas kamar tidak ditemukan.');
    }

    await FasilitasKamar.lepas(id);

    res.json({
        sukses: true,
        pesan: 'Fasilitas berhasil dilepas dari kamar.'
    });
};

module.exports = {
    daftar,
    detail,
    tambah,
    perbarui,
    hapus
};

