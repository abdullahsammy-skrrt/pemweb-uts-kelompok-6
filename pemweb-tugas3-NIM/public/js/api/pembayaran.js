initCrud({ url: '/api/pembayaran', pk: 'id_pembayaran',
  kolom: [['periode', 'Periode'], ['nama', 'Penghuni'], ['jumlah', 'Jumlah (Rp)'], ['tanggal_bayar', 'Tgl Bayar'], ['status', 'Status']],
  fields: [['id_penghuni', 'Penghuni', /^\d+$/, { src: '/api/penghuni', teks: 'nama' }], ['periode', 'Periode', /^20\d{2}-(0[1-9]|1[0-2])$/, { type: 'month' }],
    ['jumlah', 'Jumlah', /^\d{1,9}$/], ['tanggal_bayar', 'Tanggal Bayar', /^\d{4}-\d{2}-\d{2}$/, { type: 'date', opsional: true }],
    ['status', 'Status', /./, { pilihan: ['belum', 'lunas', 'tertagih'] }]] });
