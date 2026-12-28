const crud = require('../../lib/apiCrud');

module.exports = crud({
  tabel: 'fasilitas', pk: 'id_fasilitas', select: 'SELECT t.* FROM fasilitas t', cari: 't.nama_fasilitas',
  fields: { nama_fasilitas: [/^[A-Za-z0-9 ]{2,50}$/] },
});
