// controllers/helpers.js - fungsi bantu yang dipakai semua controller & rute (tanpa SQL)
const PER_PAGE = 5; // jumlah baris per halaman

// Ambil nomor halaman dari ?page=... dan hitung offset-nya
function ambilHalaman(req) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  return { page, offset: (page - 1) * PER_PAGE };
}

// Susun query string notifikasi untuk dipasang di res.redirect()
function buatPesan(pesan, tipe) {
  return '?pesan=' + encodeURIComponent(pesan) + '&tipe=' + tipe;
}

// True jika ada nilai yang kosong / tidak dikirim
function kosong(...nilai) {
  return nilai.some((n) => n === undefined || String(n).trim() === '');
}

// Validasi parameter :id harus angka (dipasang lewat router.param)
function cekId(kembali) {
  return (req, res, next, id) => {
    if (!/^\d+$/.test(id)) {
      return res.redirect(kembali + buatPesan('ID tidak valid.', 'error'));
    }
    next();
  };
}

// Baca & validasi fasilitas yang dikirim dari form kamar.
// Format field (datar, supaya aman untuk id berapa pun):
//   fasilitas        = id master yang dicentang (checkbox, bisa banyak)
//   kondisi_<id>     = 'baik' | 'rusak'
//   keterangan_<id>  = keterangan kerusakan (wajib jika rusak)
// Hasil: { daftar: [{ id, kondisi, keterangan }], error: null | 'pesan' }
function bacaFasilitas(body) {
  const ids = [...new Set([].concat(body.fasilitas || []).map(String))];
  if (ids.length === 0) {
    return { daftar: [], error: 'Pilih minimal satu fasilitas untuk kamar ini.' };
  }
  const daftar = [];
  for (const id of ids) {
    if (!/^\d+$/.test(id)) return { daftar: [], error: 'Fasilitas yang dipilih tidak valid.' };
    const kondisi = String(body['kondisi_' + id] || '').trim();
    if (kondisi !== 'baik' && kondisi !== 'rusak') {
      return { daftar: [], error: 'Kondisi fasilitas wajib dipilih (Baik / Rusak).' };
    }
    const ket = String(body['keterangan_' + id] || '').trim();
    if (kondisi === 'rusak' && ket === '') {
      return { daftar: [], error: 'Keterangan kerusakan wajib diisi untuk fasilitas yang rusak.' };
    }
    // Fasilitas baik tidak menyimpan keterangan kerusakan
    daftar.push({ id, kondisi, keterangan: kondisi === 'rusak' ? ket.slice(0, 100) : null });
  }
  return { daftar, error: null };
}

// Validasi kondisi + keterangan satu fasilitas kamar (form Tambah & Update Kondisi)
// Hasil: { kondisi, keterangan, error }  (kondisi baik -> keterangan dikosongkan)
function bacaKondisi(body) {
  const kondisi = String(body.kondisi || '').trim();
  const ket = String(body.keterangan || '').trim();
  if (kondisi !== 'baik' && kondisi !== 'rusak') {
    return { error: 'Kondisi wajib dipilih (Baik / Rusak).' };
  }
  if (kondisi === 'rusak' && ket === '') {
    return { error: 'Keterangan kerusakan wajib diisi jika kondisi Rusak.' };
  }
  return { kondisi, keterangan: kondisi === 'rusak' ? ket.slice(0, 100) : null, error: null };
}

// Ubah error MySQL menjadi pesan yang ramah
function pesanError(err) {
  console.error(err.message);
  if (err.errno === 1451) return 'Data tidak bisa dihapus karena masih dipakai data lain.';
  if (err.errno === 1062) return 'Data duplikat: nilai tersebut sudah tersimpan.';
  if (err.errno === 1452) return 'Data terkait tidak valid.';
  return 'Terjadi kesalahan pada database.';
}

module.exports = { PER_PAGE, ambilHalaman, buatPesan, kosong, cekId, pesanError, bacaFasilitas, bacaKondisi };