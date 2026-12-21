const KeluhanModel = require('../models/keluhanModel');
const KamarModel = require('../models/kamarModel');
const PenghuniModel = require('../models/penghuniModel');

exports.index = async (req, res, next) => {
  try {
    const statusAktif = (req.query.status || '').toLowerCase();
    const keluhanList = await KeluhanModel.getAll(statusAktif);
    res.render('keluhan/index', {
      keluhanList,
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