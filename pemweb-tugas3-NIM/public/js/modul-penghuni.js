// modul-penghuni.js - interaktivitas halaman daftar & formulir Penghuni (Vanilla JS ES6+)
(() => {
  'use strict';

  // ===== 1. Toast notifikasi =====
  const notif = document.querySelector('.alert');
  if (notif) {
    notif.classList.add('toast');
    notif.setAttribute('role', 'status');
    setTimeout(() => notif.classList.add('sembunyi'), 4000);
  }

  // ===== 2. Modal konfirmasi kustom =====
  const modal = document.getElementById('modal-konfirmasi');
  let formTertunda = null; // form yang menunggu konfirmasi
  let pemicu = null;       // tombol pembuka, fokus dikembalikan ke sini

  const bukaModal = (form, pesan, tombol) => {
    formTertunda = form;
    pemicu = tombol;
    document.getElementById('konfirmasi-teks').textContent = pesan;
    modal.classList.remove('sembunyi');
    document.body.classList.add('modal-terbuka');
    document.getElementById('konfirmasi-batal').focus();
  };

  const tutupModal = () => {
    modal.classList.add('sembunyi');
    document.body.classList.remove('modal-terbuka');
    formTertunda = null;
    pemicu?.focus();
  };

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#konfirmasi-batal')) {
        tutupModal(); // klik area luar atau tombol Batal
      } else if (e.target.closest('#konfirmasi-ya')) {
        formTertunda?.submit();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.classList.contains('sembunyi')) tutupModal();
    });
  }

  // ===== 3. Tabel: event delegation + live search =====
  const tbody = document.getElementById('tbody-penghuni');
  if (tbody) {
    const formBanyak = document.getElementById('form-hapus-banyak');
    const tombolBanyak = document.getElementById('tombol-hapus-banyak');
    const pilihSemua = document.getElementById('pilih-semua');
    const inputCari = document.querySelector('.cari input[name="cari"]');
    const jumlahTampil = document.getElementById('jumlah-tampil');
    const barisKosong = document.getElementById('baris-tidak-cocok');
    const baris = [...tbody.querySelectorAll('tr[data-cari]')];

    const kotakTampil = () => baris
      .filter((tr) => !tr.hidden)
      .map((tr) => tr.querySelector('input[name="ids"]'));

    const perbaruiPilihan = () => {
      const kotak = kotakTampil();
      const n = kotak.filter((k) => k.checked).length;
      tombolBanyak.disabled = n === 0;
      tombolBanyak.textContent = n > 0 ? `Hapus Terpilih (${n})` : 'Hapus Terpilih';
      pilihSemua.checked = kotak.length > 0 && n === kotak.length;
      pilihSemua.indeterminate = n > 0 && n < kotak.length;
    };

    const saring = () => {
      const kata = inputCari.value.trim().toLowerCase();
      baris.forEach((tr) => {
        tr.hidden = !tr.dataset.cari.toLowerCase().includes(kata);
        // baris tersembunyi tidak boleh ikut terhapus
        if (tr.hidden) tr.querySelector('input[name="ids"]').checked = false;
      });
      const tampil = kotakTampil().length;
      jumlahTampil.textContent = `Menampilkan ${tampil} dari ${baris.length} penghuni di halaman ini`;
      barisKosong.hidden = !(baris.length > 0 && tampil === 0);
      perbaruiPilihan();
    };

    // satu listener di induk untuk semua tombol Hapus
    tbody.addEventListener('click', (e) => {
      const tombol = e.target.closest('.form-hapus button');
      if (!tombol) return;
      e.preventDefault();
      const form = tombol.closest('.form-hapus');
      const nama = tombol.closest('tr').dataset.nama;
      bukaModal(form, `${nama}: ${form.dataset.pesan}`, tombol);
    });

    tbody.addEventListener('change', (e) => {
      if (e.target.closest('input[name="ids"]')) perbaruiPilihan();
    });

    pilihSemua.addEventListener('change', () => {
      kotakTampil().forEach((k) => { k.checked = pilihSemua.checked; });
      perbaruiPilihan();
    });

    formBanyak.addEventListener('submit', (e) => {
      e.preventDefault();
      const n = kotakTampil().filter((k) => k.checked).length;
      if (n === 0) return;
      bukaModal(formBanyak, `Hapus ${n} penghuni terpilih? Riwayat pembayarannya juga ikut terhapus dan tidak bisa dikembalikan.`, tombolBanyak);
    });

    inputCari.addEventListener('input', saring);
    saring();
  }

  // ===== 4. Validasi formulir real-time (Regex) =====
  const form = document.querySelector('form.form');
  if (form) {
    const aturan = {
      id_kamar: { pola: /^\d+$/, pesan: 'Pilih kamar terlebih dahulu.' },
      nama: { pola: /^\p{L}[\p{L} .'-]{2,99}$/u, pesan: 'Nama 3-100 karakter, diawali huruf, tanpa angka.' },
      no_hp: { pola: /^(?:\+62|62|0)8\d{7,11}$/, pesan: 'Contoh: 081234567890 atau +6281234567890.', opsional: true },
      tanggal_masuk: { pola: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, pesan: 'Tanggal masuk wajib diisi.' },
      status: { pola: /^(aktif|keluar)$/, pesan: 'Pilih status penghuni.' }
    };

    const validasi = (field) => {
      const { pola, pesan, opsional } = aturan[field.name];
      const nilai = field.value.trim();
      const kosongBoleh = opsional && nilai === '';
      const sah = kosongBoleh || pola.test(nilai);

      let galat = field.parentElement.querySelector('.galat');
      if (!galat) {
        galat = document.createElement('small');
        galat.classList.add('galat');
        field.parentElement.append(galat);
      }
      galat.textContent = sah ? '' : pesan;
      field.classList.toggle('valid', sah && !kosongBoleh);
      field.classList.toggle('invalid', !sah);
      field.setAttribute('aria-invalid', String(!sah));
      return sah;
    };

    const cek = (e) => {
      if (aturan[e.target.name]) validasi(e.target);
    };

    form.noValidate = true; // ganti gelembung bawaan browser dengan pesan sendiri
    form.addEventListener('input', cek);
    form.addEventListener('change', cek);
    form.addEventListener('submit', (e) => {
      // map() dulu agar semua field diperiksa, bukan berhenti di galat pertama
      const hasil = Object.keys(aturan).map((nama) => validasi(form.elements[nama]));
      if (hasil.includes(false)) {
        e.preventDefault();
        form.querySelector('.invalid').focus();
      }
    });
  }
})();
