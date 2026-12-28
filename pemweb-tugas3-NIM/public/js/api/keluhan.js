initCrud({ url: '/api/keluhan', pk: 'id_keluhan',
  kolom: [['nomor_kamar', 'Kamar'], ['nama', 'Penghuni'], ['judul', 'Judul'], ['tanggal_lapor', 'Tanggal'], ['status', 'Status']],
  fields: [['id_kamar', 'Kamar', /^\d+$/, { src: '/api/kamar', teks: 'nomor_kamar' }],
    ['id_penghuni', 'Penghuni (opsional)', /^\d+$/, { src: '/api/penghuni', teks: 'nama', opsional: true }],
    ['judul', 'Judul', /^.{3,100}$/], ['deskripsi', 'Deskripsi', /^[\s\S]{5,1000}$/, { type: 'area' }],
    ['status', 'Status', /./, { pilihan: ['menunggu', 'diproses', 'selesai'] }], ['tanggal_lapor', 'Tanggal Lapor', /^\d{4}-\d{2}-\d{2}$/, { type: 'date' }]] });
