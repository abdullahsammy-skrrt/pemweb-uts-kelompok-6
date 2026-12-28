const KeluhanModel = require('../models/keluhanModel');
const KamarModel = require('../models/kamarModel');
const PenghuniModel = require('../models/penghuniModel');

exports.index = async (req, res, next) => {
  try {
    const statusAktif = String(req.query.status || '').toLowerCase();

    const [keluhanList, kamarList, penghuniList] =
      await Promise.all([
        KeluhanModel.getAll(statusAktif),
        KamarModel.opsiDropdown(),
        PenghuniModel.opsiDropdown()
      ]);

    res.render('keluhan/index', {
      keluhanList,
      kamarList,
      penghuniList,
      statusAktif,
      title: 'Keluhan & Maintenance'
    });

  } catch (err) {
    next(err);
  }
};

exports.createForm = async (req, res, next) => {
  try {
    const kamarList = await KamarModel.opsiDropdown();
    const penghuniList = await PenghuniModel.opsiDropdown();
    res.render('keluhan/form', { keluhan: null, kamarList, penghuniList, title: 'Tambah Keluhan' });
  } catch (err) {
    next(err);
  }
};

exports.store = async (req, res, next) => {
  try {
    await KeluhanModel.create(req.body);
    res.redirect('/keluhan');
  } catch (err) {
    next(err);
  }
};

exports.editForm = async (req, res, next) => {
  try {
    const keluhan = await KeluhanModel.getById(req.params.id);
    const kamarList = await KamarModel.opsiDropdown();
    const penghuniList = await PenghuniModel.opsiDropdown();
    res.render('keluhan/form', { keluhan, kamarList, penghuniList, title: 'Edit Keluhan' });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    await KeluhanModel.update(req.params.id, req.body);
    res.redirect('/keluhan');
  } catch (err) {
    next(err);
  }
};

exports.destroy = async (req, res, next) => {
  try {
    await KeluhanModel.delete(req.params.id);
    res.redirect('/keluhan');
  } catch (err) {
    next(err);
  }
};

// ===== REST API KELUHAN MILESTONE 2 =====

const statusValid = ['menunggu', 'diproses', 'selesai'];

function idValid(id) {
  return ['number', 'string'].includes(typeof id)
    && /^\d+$/.test(String(id))
    && Number(id) > 0
    && Number(id) <= 4294967295;
}

// Validasi data pada server
function validasiKeluhan(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Data keluhan tidak valid.';
  }

  if (!idValid(body.id_kamar)) {
    return 'Kamar wajib dipilih.';
  }

  if (body.id_penghuni != null &&
      body.id_penghuni !== '' &&
      !idValid(body.id_penghuni)) {
    return 'Penghuni tidak valid.';
  }

  if (typeof body.judul !== 'string' ||
      !/^.{5,100}$/u.test(body.judul.trim())) {
    return 'Judul harus 5 sampai 100 karakter.';
  }

  if (typeof body.deskripsi !== 'string' ||
      !/^[\s\S]{10,500}$/.test(body.deskripsi.trim())) {
    return 'Deskripsi harus 10 sampai 500 karakter.';
  }

  const tanggal = body.tanggal_lapor;

  if (typeof tanggal !== 'string' ||
      !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(tanggal)) {
    return 'Tanggal lapor tidak valid.';
  }

  const date = new Date(tanggal + 'T00:00:00Z');

  if (Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== tanggal) {
    return 'Tanggal lapor tidak valid.';
  }

  if (!statusValid.includes(body.status)) {
    return 'Status keluhan tidak valid.';
  }

  return null;
}

// Penanganan kesalahan server
function tanganiError(res, err) {
  console.error(err);

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      sukses: false,
      pesan: 'Data kamar atau penghuni tidak ditemukan.'
    });
  }

  return res.status(500).json({
    sukses: false,
    pesan: 'Terjadi kesalahan pada server.'
  });
}

// GET - Daftar keluhan
exports.apiIndex = async (req, res) => {
  try {
    const status = String(req.query.status || '').toLowerCase();
    const q = String(req.query.q || '').trim();

    const data = await KeluhanModel.getAll(status, q);

    res.status(200).json({
      sukses: true,
      pesan: 'Data keluhan berhasil dimuat.',
      total: data.length,
      data: data
    });

  } catch (err) {
    tanganiError(res, err);
  }
};

// GET - Detail keluhan berdasarkan ID
exports.apiShow = async (req, res) => {
  try {
    const data = idValid(req.params.id)
      ? await KeluhanModel.getById(req.params.id)
      : null;

    if (!data) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Keluhan tidak ditemukan.'
      });
    }

    res.status(200).json({
      sukses: true,
      pesan: 'Detail keluhan berhasil dimuat.',
      data: data
    });

  } catch (err) {
    tanganiError(res, err);
  }
};

// POST - Menambah keluhan
exports.apiStore = async (req, res) => {
  try {
    const error = validasiKeluhan(req.body);

    if (error) {
      return res.status(400).json({
        sukses: false,
        pesan: error
      });
    }

    const insertId = await KeluhanModel.create({
      ...req.body,
      judul: req.body.judul.trim(),
      deskripsi: req.body.deskripsi.trim()
    });

    const data = await KeluhanModel.getById(insertId);

    res.status(201).json({
      sukses: true,
      pesan: 'Keluhan berhasil ditambahkan.',
      insertId: insertId,
      data: data
    });

  } catch (err) {
    tanganiError(res, err);
  }
};

// PUT - Memperbarui keluhan
exports.apiUpdate = async (req, res) => {
  try {
    const id = req.params.id;

    if (!idValid(id)) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Keluhan tidak ditemukan.'
      });
    }

    const error = validasiKeluhan(req.body);

    if (error) {
      return res.status(400).json({
        sukses: false,
        pesan: error
      });
    }

    const keluhan = await KeluhanModel.getById(id);

    if (!keluhan) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Keluhan tidak ditemukan.'
      });
    }

    await KeluhanModel.update(id, {
      ...req.body,
      judul: req.body.judul.trim(),
      deskripsi: req.body.deskripsi.trim()
    });

    const data = await KeluhanModel.getById(id);

    if (!data) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Keluhan tidak ditemukan.'
      });
    }

    res.status(200).json({
      sukses: true,
      pesan: 'Keluhan berhasil diperbarui.',
      data: data
    });

  } catch (err) {
    tanganiError(res, err);
  }
};

// DELETE - Menghapus keluhan
exports.apiDestroy = async (req, res) => {
  try {
    const id = req.params.id;

    const affectedRows = idValid(id)
      ? await KeluhanModel.delete(id)
      : 0;

    if (affectedRows === 0) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Keluhan tidak ditemukan.'
      });
    }

    res.status(200).json({
      sukses: true,
      pesan: 'Keluhan berhasil dihapus.'
    });

  } catch (err) {
    tanganiError(res, err);
  }
};