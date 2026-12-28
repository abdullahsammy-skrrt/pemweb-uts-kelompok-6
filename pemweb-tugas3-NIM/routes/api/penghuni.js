const crud = require('../../lib/apiCrud');
const M = require('../../models/penghuniModel'); // model menjaga status kamar tetap sinkron

module.exports = crud({
  tabel: 'penghuni', pk: 'id_penghuni',
  select: 'SELECT t.*, k.nomor_kamar FROM penghuni t JOIN kamar k ON k.id_kamar = t.id_kamar', cari: 't.nama, k.nomor_kamar',
  fields: { id_kamar: [/^\d+$/], nama: [/^\p{L}[\p{L} .'-]{2,99}$/u], no_hp: [/^(\+62|62|0)8\d{7,11}$/, false], tanggal_masuk: [/^\d{4}-\d{2}-\d{2}$/], status: [/^(aktif|keluar)$/] },
  buat: M.buat, ubah: M.ubah, hapus: M.hapus,
});
