const crud = require('../../lib/apiCrud');

module.exports = crud({
  tabel: 'pembayaran', pk: 'id_pembayaran',
  select: 'SELECT t.*, p.nama FROM pembayaran t JOIN penghuni p ON p.id_penghuni = t.id_penghuni', cari: 'p.nama, t.periode, t.status',
  fields: { id_penghuni: [/^\d+$/], periode: [/^20\d{2}-(0[1-9]|1[0-2])$/], jumlah: [/^\d{1,9}$/], tanggal_bayar: [/^\d{4}-\d{2}-\d{2}$/, false], status: [/^(belum|lunas|tertagih)$/] },
  cek: (d) => (d.status === 'lunas' && !d.tanggal_bayar ? 'Tanggal bayar wajib diisi jika lunas.' : null),
});
