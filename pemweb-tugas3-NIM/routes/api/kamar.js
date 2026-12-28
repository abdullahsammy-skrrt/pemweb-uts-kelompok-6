// REST API modul Kamar (5 endpoint). Semua nilai masuk SQL lewat placeholder (?).
const router = require('express').Router();
const pool = require('../../config/db');
const Kamar = require('../../models/kamarModel'); // buat/ubah kamar + fasilitas dalam 1 transaksi

const galat = (res, status, pesan) => res.status(status).json({ sukses: false, pesan });
const sukses = (res, status, pesan, data) =>
  res.status(status).json({ sukses: true, pesan, ...(Array.isArray(data) && { total: data.length }), data });

// Menangkap error async: detail dicatat di server, klien hanya menerima pesan ramah
const aman = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error(err);
    if (err.errno === 1062) return galat(res, 400, 'Nomor kamar sudah dipakai.');
    if (err.errno === 1451) return galat(res, 400, 'Kamar masih memiliki penghuni.');
    if (err.errno === 1452) return galat(res, 400, 'Fasilitas tidak ditemukan.');
    galat(res, 500, 'Terjadi kesalahan pada server.');
  }
};

// Validasi ulang di server. Hasil: { error } atau { data, fasilitas }
function validasi(body = {}) {
  const teks = (v) => String(v ?? '').trim();
  const data = { nomor_kamar: teks(body.nomor_kamar), tipe: teks(body.tipe), harga_bulanan: teks(body.harga_bulanan), status: teks(body.status) };
  if (!/^[A-Za-z0-9-]{1,10}$/.test(data.nomor_kamar)) return { error: 'Nomor kamar 1-10 huruf/angka.' };
  if (!/^([A-Za-z0-9 ]{3,30})?$/.test(data.tipe)) return { error: 'Tipe 3-30 huruf/angka.' };
  if (!/^\d{1,9}$/.test(data.harga_bulanan)) return { error: 'Harga harus angka, maksimal 9 digit.' };
  if (!/^(kosong|terisi|perbaikan)$/.test(data.status)) return { error: 'Status tidak valid.' };
  data.tipe = data.tipe || null;

  const fasilitas = [];
  for (const f of [].concat(body.fasilitas || [])) {
    const id = teks(f?.id), kondisi = teks(f?.kondisi), ket = teks(f?.keterangan);
    if (!/^\d+$/.test(id) || !/^(baik|rusak)$/.test(kondisi)) return { error: 'Data fasilitas tidak valid.' };
    if (kondisi === 'rusak' && (ket.length < 3 || ket.length > 100)) return { error: 'Keterangan kerusakan 3-100 karakter.' };
    fasilitas.push({ id, kondisi, keterangan: kondisi === 'rusak' ? ket : null });
  }
  if (!fasilitas.length) return { error: 'Pilih minimal satu fasilitas.' };
  return { data, fasilitas };
}

const cariKamar = (id) => (/^\d+$/.test(id) ? Kamar.detail(id) : null);

// Pilihan fasilitas untuk form (harus di atas /:id)
router.get('/opsi-fasilitas', aman(async (req, res) => {
  const [rows] = await pool.execute('SELECT id_fasilitas, nama_fasilitas FROM fasilitas ORDER BY nama_fasilitas');
  sukses(res, 200, 'Data berhasil dimuat.', rows);
}));

// 1. Daftar + pencarian
router.get('/', aman(async (req, res) => {
  const q = `%${String(req.query.q || '').trim()}%`;
  const [rows] = await pool.execute(
    'SELECT * FROM kamar WHERE nomor_kamar LIKE ? OR tipe LIKE ? OR status LIKE ? ORDER BY nomor_kamar', [q, q, q]);
  sukses(res, 200, 'Data berhasil dimuat.', rows);
}));

// 2. Detail: kamar, penghuni aktif, fasilitas
router.get('/:id', aman(async (req, res) => {
  const d = await cariKamar(req.params.id);
  if (!d) return galat(res, 404, 'Kamar tidak ditemukan.');
  const [pilih] = await pool.execute('SELECT id_fasilitas, kondisi, keterangan FROM fasilitas_kamar WHERE id_kamar = ?', [req.params.id]);
  sukses(res, 200, 'Data berhasil dimuat.', { ...d.kamar, penghuni: d.penghuni, fasilitas: d.fasilitas, pilihan: pilih });
}));

// 3. Tambah
router.post('/', aman(async (req, res) => {
  const v = validasi(req.body);
  if (v.error) return galat(res, 400, v.error);
  const insertId = await Kamar.buat(v.data, v.fasilitas);
  sukses(res, 201, 'Kamar berhasil ditambahkan.', { insertId, id_kamar: insertId, ...v.data });
}));

// 4. Ubah
router.put('/:id', aman(async (req, res) => {
  const { id } = req.params;
  if (!(await cariKamar(id))) return galat(res, 404, 'Kamar tidak ditemukan.');
  const v = validasi(req.body);
  if (v.error) return galat(res, 400, v.error);
  await Kamar.ubah(id, v.data, v.fasilitas);
  sukses(res, 200, 'Kamar berhasil diperbarui.', (await Kamar.detail(id)).kamar);
}));

// 5. Hapus
router.delete('/:id', aman(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return galat(res, 404, 'Kamar tidak ditemukan.');
  const [hasil] = await pool.execute('DELETE FROM kamar WHERE id_kamar = ?', [req.params.id]);
  if (hasil.affectedRows === 0) return galat(res, 404, 'Kamar tidak ditemukan.');
  sukses(res, 200, 'Kamar berhasil dihapus.', { id: Number(req.params.id) });
}));

module.exports = router;
