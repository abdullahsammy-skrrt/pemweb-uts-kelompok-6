// Modul penghuni: toast, custom modal, event delegation, validasi Regex, live search
(() => {
// ===== Toast =====
const toast = (teks, tipe = 'error') => {
  const el = document.createElement('div');
  el.className = `toast alert alert-${tipe}`;
  el.textContent = teks;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
};
const notif = document.querySelector('.alert:not(.toast)');
if (notif) {
  notif.classList.add('toast');
  setTimeout(() => notif.classList.add('sembunyi'), 3500);
}

// ===== Custom modal =====
const modal = document.getElementById('modal-konfirmasi');
let formDipilih = null;
const buka = (form, pesan) => {
  formDipilih = form;
  document.getElementById('konfirmasi-teks').textContent = pesan;
  modal.classList.remove('sembunyi');
};
const tutup = () => modal.classList.add('sembunyi');
modal?.addEventListener('click', (e) => {
  if (e.target.closest('#konfirmasi-ya')) formDipilih.submit();
  else if (e.target === modal || e.target.closest('#konfirmasi-batal')) tutup();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal) tutup();
});

// ===== Event delegation pada kontainer data =====
document.querySelectorAll('.tabel-wrap').forEach((wadah) => {
  wadah.addEventListener('click', (e) => {
    const tombol = e.target.closest('.form-hapus button');
    if (!tombol) return;
    e.preventDefault();
    const form = tombol.closest('form');
    buka(form, form.dataset.pesan);
  });
});

// Hapus banyak penghuni
const formBanyak = document.getElementById('form-hapus-banyak');
formBanyak?.addEventListener('submit', (e) => {
  e.preventDefault();
  const n = document.querySelectorAll('input[name="ids"]:checked').length;
  if (n) buka(formBanyak, `Hapus ${n} penghuni terpilih beserta riwayat pembayarannya?`);
});

// ===== Validasi Regex real-time =====
const aturan = {
  id_kamar: [/^\d+$/, 'Pilih kamar.'],
  nama: [/^[A-Za-z .'-]{3,100}$/, 'Nama minimal 3 huruf, tanpa angka.'],
  no_hp: [/^(0\d{9,13})?$/, 'No. HP diawali 0, 10-14 digit.'],
  tanggal_masuk: [/^\d{4}-\d{2}-\d{2}$/, 'Isi tanggal masuk.'],
  status: [/^(aktif|keluar)$/, 'Pilih status.']
};
const form = document.querySelector('form.form, #formKeluhan');
const cariAturan = (input) => aturan[input.name?.startsWith('keterangan') ? 'keterangan' : input.name];
const validasi = (input) => {
  const [regex, pesan] = cariAturan(input);
  const dilewati = input.closest('[hidden]') !== null;
  const valid = dilewati || regex.test(input.value.trim());
  let galat = input.nextElementSibling;
  if (!galat?.classList.contains('galat')) {
    galat = document.createElement('small');
    galat.className = 'galat';
    input.after(galat);
  }
  galat.textContent = valid ? '' : pesan;
  input.classList.toggle('valid', valid && !dilewati);
  input.classList.toggle('invalid', !valid);
  return valid;
};
if (form) {
  form.noValidate = true;
  form.addEventListener('input', (e) => {
    if (cariAturan(e.target)) validasi(e.target);
  });
  form.addEventListener('submit', (e) => {
    const hasil = [...form.elements].filter(cariAturan).map(validasi);
    if (hasil.includes(false)) {
      e.preventDefault();
      toast('Periksa kembali isian yang berwarna merah.');
    }
  });
}

// ===== Live search dan penghitung data =====
const kotak = document.querySelector('.cari input[name="cari"], #searchKeluhan');
if (kotak) {
  const info = document.createElement('p');
  info.className = 'catatan';
  document.querySelector('.toolbar').after(info);
  const saring = () => {
    const kata = kotak.value.trim().toLowerCase();
    let jumlah = 0;
    document.querySelectorAll('tbody tr').forEach((item) => {
      if (item.querySelector('.kosong, .text-center')) return;
      const salinan = item.cloneNode(true);
      salinan.querySelectorAll('.aksi, .actions, a, button').forEach((el) => {
        if (!el.classList.contains('plat-link')) el.remove();
      });
      const cocok = salinan.textContent.toLowerCase().includes(kata);
      item.hidden = !cocok;
      if (cocok) jumlah++;
    });
    info.textContent = `Data tampil: ${jumlah}`;
  };
  kotak.addEventListener('input', saring);
  saring();
}
})();
