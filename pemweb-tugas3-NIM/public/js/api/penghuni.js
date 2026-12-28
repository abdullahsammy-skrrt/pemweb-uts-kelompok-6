initCrud({ url: '/api/penghuni', pk: 'id_penghuni',
  kolom: [['nama', 'Nama'], ['nomor_kamar', 'Kamar'], ['no_hp', 'No. HP'], ['tanggal_masuk', 'Tanggal Masuk'], ['status', 'Status']],
  fields: [['id_kamar', 'Kamar', /^\d+$/, { src: '/api/kamar', teks: 'nomor_kamar' }], ['nama', 'Nama', /^\p{L}[\p{L} .'-]{2,99}$/u],
    ['no_hp', 'No. HP', /^(\+62|62|0)8\d{7,11}$/, { opsional: true }], ['tanggal_masuk', 'Tanggal Masuk', /^\d{4}-\d{2}-\d{2}$/, { type: 'date' }],
    ['status', 'Status', /./, { pilihan: ['aktif', 'keluar'] }]] });
