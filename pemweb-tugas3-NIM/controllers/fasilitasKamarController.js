const FasilitasKamar = require('../models/fasilitaskamarModel');
const Fasilitas = require('../models/fasilitasModel');
const Kamar = require('../models/kamarModel');
const { PER_PAGE, ambilHalaman, buatPesan, kosong, pesanError, bacaKondisi } = require('./helpers');

const daftar = async (req, res) => {
    const cari = (req.query.cari || '').trim();
    const { page, offset } = ambilHalaman(req);
    const { kamar, total } = await FasilitasKamar.daftarPerKamar(cari, PER_PAGE, offset);
    res.render('fasilitas/index', { kamar, cari, page, totalHalaman: Math.ceil(total / PER_PAGE) || 1 });
};

const formTambah = async (req, res) => {
    res.render('fasilitas_kamar/form', {
        action: '/fasilitas/alokasi/tambah',
        daftarKamar: await Kamar.opsiDropdown(),
        daftarFasilitas: await Fasilitas.semua()
    });
};

const simpan = async (req, res) => {
    const kembali = '/fasilitas/alokasi/tambah';
    const { id_kamar, id_fasilitas } = req.body;
    if (kosong(id_kamar, id_fasilitas)) {
        return res.redirect(kembali + buatPesan('Kamar dan fasilitas wajib dipilih.', 'error'));
    }
    if (!/^\d+$/.test(String(id_kamar)) || !/^\d+$/.test(String(id_fasilitas))) {
        return res.redirect(kembali + buatPesan('Kamar atau fasilitas yang dipilih tidak valid.', 'error'));
    }
    const { kondisi, keterangan, error } = bacaKondisi(req.body);
    if (error) {
        return res.redirect(kembali + buatPesan(error, 'error'));
    }
    try {
        await FasilitasKamar.tambah(id_kamar, id_fasilitas, kondisi, keterangan);
        res.redirect('/fasilitas' + buatPesan('Fasilitas berhasil dipasang ke kamar.', 'sukses'));
    } catch (err) {
        const pesan = err.errno === 1062 ? 'Kamar tersebut sudah memiliki fasilitas itu.' : pesanError(err);
        res.redirect(kembali + buatPesan(pesan, 'error'));
    }
};

const formEdit = async (req, res) => {
    const item = await FasilitasKamar.cariById(req.params.id);
    if (!item) {
        return res.redirect('/fasilitas' + buatPesan('Data fasilitas kamar tidak ditemukan.', 'error'));
    }
    res.render('fasilitas/kondisi-form', { item, action: '/fasilitas/alokasi/' + req.params.id + '/edit' });
};

const perbarui = async (req, res) => {
    const kembali = '/fasilitas/alokasi/' + req.params.id + '/edit';
    const { kondisi, keterangan, error } = bacaKondisi(req.body);
    if (error) {
        return res.redirect(kembali + buatPesan(error, 'error'));
    }
    try {
        if (!(await FasilitasKamar.cariById(req.params.id))) {
            return res.redirect('/fasilitas' + buatPesan('Data fasilitas kamar tidak ditemukan.', 'error'));
        }
        await FasilitasKamar.ubahKondisi(req.params.id, kondisi, keterangan);
        res.redirect('/fasilitas' + buatPesan('Kondisi fasilitas berhasil diperbarui.', 'sukses'));
    } catch (err) {
        res.redirect(kembali + buatPesan(pesanError(err), 'error'));
    }
};

const hapus = async (req, res) => {
    try {
        await FasilitasKamar.lepas(req.params.id);
        res.redirect('/fasilitas' + buatPesan('Fasilitas berhasil dilepas dari kamar.', 'sukses'));
    } catch (err) {
        res.redirect('/fasilitas' + buatPesan(pesanError(err), 'error'));
    }
};

module.exports = { daftar, formTambah, simpan, formEdit, perbarui, hapus };