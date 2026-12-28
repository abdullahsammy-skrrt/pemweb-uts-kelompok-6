initCrud({ url: '/api/jenis-fasilitas', pk: 'id_fasilitas', kolom: [['nama_fasilitas', 'Jenis Fasilitas']],
  fields: [['nama_fasilitas', 'Nama Fasilitas', /^[A-Za-z0-9 ]{2,50}$/]] });
