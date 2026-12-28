const crud = require('../../lib/apiCrud');

module.exports = crud({
  tabel: 'keluhan', pk: 'id_keluhan',
  select: 'SELECT t.*, k.nomor_kamar, p.nama FROM keluhan t JOIN kamar k ON k.id_kamar = t.id_kamar LEFT JOIN penghuni p ON p.id_penghuni = t.id_penghuni',
  cari: 'k.nomor_kamar, p.nama, t.judul, t.status',
  fields: { id_kamar: [/^\d+$/], id_penghuni: [/^\d+$/, false], judul: [/^.{3,100}$/], deskripsi: [/^[\s\S]{5,1000}$/], status: [/^(menunggu|diproses|selesai)$/], tanggal_lapor: [/^\d{4}-\d{2}-\d{2}$/] },
});
