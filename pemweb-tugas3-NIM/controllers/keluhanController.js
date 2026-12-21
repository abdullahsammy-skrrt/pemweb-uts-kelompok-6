const KeluhanModel = require('../models/keluhanModel');
const KamarModel = require('../models/kamarModel');
const PenghuniModel = require('../models/penghuniModel');

exports.index = async (req, res) => {
  const keluhanList = await KeluhanModel.getAll();
  res.render('keluhan/index', { keluhanList, title: 'Keluhan & Maintenance' });
};

exports.createForm = async (req, res) => {
  const kamarList = await KamarModel.opsiDropdown();
  const penghuniList = await PenghuniModel.opsiDropdown();
  res.render('keluhan/form', { keluhan: null, kamarList, penghuniList, title: 'Tambah Keluhan' });
};

exports.store = async (req, res) => {
  await KeluhanModel.create(req.body);
  res.redirect('/keluhan');
};

exports.editForm = async (req, res) => {
  const keluhan = await KeluhanModel.getById(req.params.id);
  const kamarList = await KamarModel.opsiDropdown();
  const penghuniList = await PenghuniModel.opsiDropdown();
  res.render('keluhan/form', { keluhan, kamarList, penghuniList, title: 'Edit Keluhan' });
};

exports.update = async (req, res) => {
  await KeluhanModel.update(req.params.id, req.body);
  res.redirect('/keluhan');
};

exports.destroy = async (req, res) => {
  await KeluhanModel.delete(req.params.id);
  res.redirect('/keluhan');
};



