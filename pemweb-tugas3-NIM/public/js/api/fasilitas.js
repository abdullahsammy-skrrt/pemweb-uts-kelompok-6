initCrud({ url: '/api/fasilitas', pk: 'id_fasilitas_kamar',
  kolom: [['nomor_kamar', 'Kamar'], ['nama_fasilitas', 'Fasilitas'], ['kondisi', 'Kondisi'], ['keterangan', 'Keterangan']],
  fields: [['id_kamar', 'Kamar', /^\d+$/, { src: '/api/kamar', teks: 'nomor_kamar' }],
    ['id_fasilitas', 'Fasilitas', /^\d+$/, { src: '/api/jenis-fasilitas', teks: 'nama_fasilitas' }],
    ['kondisi', 'Kondisi', /./, { pilihan: ['baik', 'rusak'] }], ['keterangan', 'Keterangan', /^.{3,100}$/, { opsional: true }]] });
