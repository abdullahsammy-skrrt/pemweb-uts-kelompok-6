const Penghuni = require('../models/penghuniModel');
const Kamar = require('../models/kamarModel');
const { PER_PAGE, ambilHalaman, buatPesan, kosong, pesanError } = require('./helpers');

const bacaForm = (b) => ({
  id_kamar: b.id_kamar,
  nama: b.nama.trim(),
  no_hp: b.no_hp || null,
  tanggal_masuk: b.tanggal_masuk,
  status: b.status
});

const daftar = async (req, res) => {
  const cari = (req.query.cari || '').trim();
  const { page, offset } = ambilHalaman(req);
  const { data, total } = await Penghuni.daftar(cari, PER_PAGE, offset);
  res.render('penghuni/index', { data, cari, page, offset, totalHalaman: Math.ceil(total / PER_PAGE) || 1 });
};

const formTambah = async (req, res) => {
  res.render('penghuni/form', { item: null, action: '/penghuni/tambah', daftarKamar: await Kamar.opsiDropdown() });
};

const simpan = async (req, res) => {
  const { id_kamar, nama, tanggal_masuk, status } = req.body;
  if (kosong(id_kamar, nama, tanggal_masuk, status)) {
    return res.redirect('/penghuni/tambah' + buatPesan('Kamar, nama, tanggal masuk, dan status wajib diisi.', 'error'));
  }
  try {
    await Penghuni.buat(bacaForm(req.body));
    res.redirect('/penghuni' + buatPesan('Penghuni berhasil ditambahkan.', 'sukses'));
  } catch (err) {
    res.redirect('/penghuni/tambah' + buatPesan(pesanError(err), 'error'));
  }
};

const formEdit = async (req, res) => {
  const item = await Penghuni.cariById(req.params.id);
  if (!item) {
    return res.redirect('/penghuni' + buatPesan('Data penghuni tidak ditemukan.', 'error'));
  }
  res.render('penghuni/form', { item, action: '/penghuni/' + req.params.id + '/edit', daftarKamar: await Kamar.opsiDropdown() });
};

const perbarui = async (req, res) => {
  const { id_kamar, nama, tanggal_masuk, status } = req.body;
  const kembali = '/penghuni/' + req.params.id + '/edit';
  if (kosong(id_kamar, nama, tanggal_masuk, status)) {
    return res.redirect(kembali + buatPesan('Kamar, nama, tanggal masuk, dan status wajib diisi.', 'error'));
  }
  try {
    await Penghuni.ubah(req.params.id, bacaForm(req.body));
    res.redirect('/penghuni' + buatPesan('Penghuni berhasil diubah.', 'sukses'));
  } catch (err) {
    res.redirect(kembali + buatPesan(pesanError(err), 'error'));
  }
};

const hapus = async (req, res) => {
  try {
    await Penghuni.hapus(req.params.id);
    res.redirect('/penghuni' + buatPesan('Penghuni berhasil dihapus.', 'sukses'));
  } catch (err) {
    res.redirect('/penghuni' + buatPesan(pesanError(err), 'error'));
  }
};

const hapusBanyak = async (req, res) => {
  const ids = [].concat(req.body.ids || []).map(String).filter((v) => /^\d+$/.test(v));
  if (ids.length === 0) {
    return res.redirect('/penghuni' + buatPesan('Pilih minimal satu penghuni untuk dihapus.', 'error'));
  }
  try {
    const terhapus = await Penghuni.hapusBanyak(ids);
    res.redirect('/penghuni' + buatPesan(terhapus + ' penghuni berhasil dihapus.', 'sukses'));
  } catch (err) {
    res.redirect('/penghuni' + buatPesan(pesanError(err), 'error'));
  }
};

module.exports = { daftar, formTambah, simpan, formEdit, perbarui, hapus, hapusBanyak };