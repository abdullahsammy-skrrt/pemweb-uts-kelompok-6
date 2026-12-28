const crud = require('../../lib/apiCrud');

module.exports = crud({
  tabel: 'fasilitas_kamar', pk: 'id_fasilitas_kamar',
  select: 'SELECT t.*, k.nomor_kamar, f.nama_fasilitas FROM fasilitas_kamar t JOIN kamar k ON k.id_kamar = t.id_kamar JOIN fasilitas f ON f.id_fasilitas = t.id_fasilitas',
  cari: 'k.nomor_kamar, f.nama_fasilitas, t.kondisi',
  fields: { id_kamar: [/^\d+$/], id_fasilitas: [/^\d+$/], kondisi: [/^(baik|rusak)$/], keterangan: [/^.{3,100}$/, false] },
  cek: (d) => {
    if (d.kondisi === 'rusak' && !d.keterangan) return 'Keterangan wajib diisi jika rusak.';
    if (d.kondisi === 'baik') d.keterangan = null;
  },
});
