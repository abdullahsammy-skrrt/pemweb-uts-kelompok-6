(() => {
  'use strict';

  const API = '/api/keluhan';
  const $ = (id) => document.getElementById(id);

  const tabel = $('tabelKeluhanBody');
  const kotak = $('searchKeluhan');
  const filter = $('filterStatus');
  const jumlah = $('jumlahData');

  const loading = $('loadingKeluhan');
  const statusUI = $('statusKeluhan');
  const errorUI = $('errorKeluhan');
  const pesanError = $('pesanErrorKeluhan');
  const retry = $('retryKeluhan');

  const modalDetail = $('modal-detail');
  const modalForm = $('modal-form-keluhan');
  const modalHapus = $('modal-konfirmasi');

  const form = $('formKeluhan');
  const tombolSimpan =
    form?.querySelector('button[type="submit"]');

  const loadingForm = $('loadingFormKeluhan');
  const suksesForm = $('successFormKeluhan');
  const errorForm = $('errorFormKeluhan');

  let idHapus = null;
  let aksiRetry = null;
  let timerCari;
  let urutanMuat = 0;
  let aksiSibuk = false;

  // ======================================
  // FETCH API
  // ======================================

  async function request(url, method = 'GET', data) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      15000
    );

    try {
      const options = {
        method: method,
        headers: {
          Accept: 'application/json'
        },
        signal: controller.signal
      };

      if (data !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(data);
      }

      const response = await fetch(url, options);

      const hasil = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          hasil.pesan || `HTTP Error ${response.status}`
        );
      }

      if (!hasil.sukses) {
        throw new Error('Respons API tidak valid.');
      }

      return hasil;

    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Waktu koneksi habis. Coba lagi.');
      }

      if (error instanceof TypeError) {
        throw new Error(
          'Gagal terhubung ke server. Periksa koneksi.'
        );
      }

      throw error;

    } finally {
      clearTimeout(timeout);
    }
  }

  // ======================================
  // ERROR DAN RETRY STATE
  // ======================================

  function tampilError(pesan, cobaLagi) {
    if (!errorUI) return;

    pesanError.textContent = pesan;
    errorUI.hidden = false;
    aksiRetry = cobaLagi;
    retry.hidden = !cobaLagi;
  }

  function bersihkanError() {
    if (errorUI) errorUI.hidden = true;
    aksiRetry = null;
  }

  retry?.addEventListener('click', () => {
    if (aksiRetry) aksiRetry();
  });

  // ======================================
  // GET - MEMUAT DAFTAR KELUHAN
  // ======================================

  async function muatKeluhan(pesan = '') {
    if (!tabel) return;

    const nomor = ++urutanMuat;

    loading.hidden = false;
    statusUI.hidden = true;
    bersihkanError();

    try {
      const params = new URLSearchParams();

      if (kotak.value.trim()) {
        params.set('q', kotak.value.trim());
      }

      if (filter.value) {
        params.set('status', filter.value);
      }

      const hasil = await request(
        `${API}?${params.toString()}`
      );

      if (nomor !== urutanMuat) return;

      if (!Array.isArray(hasil.data)) {
        throw new Error('Format data keluhan tidak valid.');
      }

      renderKeluhan(hasil.data);

      statusUI.textContent =
        pesan || 'Data keluhan berhasil dimuat.';

      statusUI.hidden = false;

    } catch (error) {
      if (nomor !== urutanMuat) return;

      tampilError(
        pesan
          ? `${pesan} Daftar gagal dimuat: ${error.message}`
          : error.message,
        () => muatKeluhan()
      );

    } finally {
      if (nomor === urutanMuat) {
        loading.hidden = true;
      }
    }
  }

  // ======================================
  // RENDER DOM AMAN
  // ======================================

  function renderKeluhan(data) {
    const fragment = document.createDocumentFragment();

    if (data.length === 0) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');

      cell.colSpan = 6;
      cell.className = 'text-center';
      cell.textContent = 'Tidak ada data keluhan.';

      row.appendChild(cell);
      fragment.appendChild(row);
    }

    data.forEach(item => {
      const row = document.createElement('tr');

      row.dataset.id = item.id_keluhan;

      const nilai = [
        item.nomor_kamar || item.id_kamar,
        item.nama_penghuni || '-',
        item.judul,
        item.tanggal_lapor || '-'
      ];

      nilai.forEach(value => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
      });

      const statusCell = document.createElement('td');
      const badge = document.createElement('span');

      const status = String(item.status || '').toLowerCase();

      badge.className = 'status-badge';

      if (['menunggu', 'diproses', 'selesai'].includes(status)) {
        badge.classList.add(`status-${status}`);
      }

      badge.textContent = status;
      statusCell.appendChild(badge);
      row.appendChild(statusCell);

      const aksi = document.createElement('td');
      aksi.className = 'actions';

      const tombol = [
        ['Detail', 'detail', 'btn-small'],
        ['Edit', 'edit', 'btn-small'],
        ['Hapus', 'hapus', 'btn-small btn-danger']
      ];

      tombol.forEach(([label, action, kelas]) => {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = `btn ${kelas}`;
        button.dataset.aksi = action;
        button.textContent = label;

        aksi.appendChild(button);
      });

      row.appendChild(aksi);
      fragment.appendChild(row);
    });

    tabel.replaceChildren(fragment);
    jumlah.textContent = `Total: ${data.length} data`;
  }

  // ======================================
  // LIVE SEARCH DENGAN DEBOUNCE
  // ======================================

  kotak?.addEventListener('input', () => {
    clearTimeout(timerCari);

    timerCari = setTimeout(() => {
      muatKeluhan();
    }, 350);
  });

  filter?.addEventListener('change', () => {
    clearTimeout(timerCari);
    muatKeluhan();
  });

  // ======================================
  // GET DETAIL DAN EDIT
  // ======================================

  async function ambilDetail(id, mode, tombol) {
    if (aksiSibuk) return;

    aksiSibuk = true;
    if (tombol) tombol.disabled = true;

    bersihkanError();

    statusUI.textContent = 'Memuat detail keluhan...';
    statusUI.hidden = false;

    try {
      const hasil = await request(
        `${API}/${encodeURIComponent(id)}`
      );

      const data = hasil.data;

      if (!data) {
        throw new Error('Detail keluhan tidak tersedia.');
      }

      if (mode === 'detail') {
        $('detail-judul').textContent = data.judul;
        $('detail-status').textContent = data.status;
        $('detail-deskripsi').textContent = data.deskripsi;

        modalDetail.classList.remove('sembunyi');

      } else {
        bukaForm(data);
      }

      statusUI.textContent = 'Detail berhasil dimuat.';

    } catch (error) {
      statusUI.hidden = true;

      tampilError(
        error.message,
        () => ambilDetail(id, mode)
      );

    } finally {
      aksiSibuk = false;

      if (tombol) tombol.disabled = false;
    }
  }

  // ======================================
  // EVENT DELEGATION
  // ======================================

  tabel?.addEventListener('click', (e) => {
    const tombol = e.target.closest('button[data-aksi]');

    if (!tombol || aksiSibuk) return;

    const row = tombol.closest('tr');
    const id = row?.dataset.id;

    if (!id) return;

    const aksi = tombol.dataset.aksi;

    if (aksi === 'detail' || aksi === 'edit') {
      ambilDetail(id, aksi, tombol);
    }

    if (aksi === 'hapus') {
      idHapus = id;

      $('konfirmasi-teks').textContent =
        'Yakin ingin menghapus keluhan ini?';

      modalHapus.classList.remove('sembunyi');
    }
  });

  // ======================================
  // MODAL TAMBAH DAN EDIT
  // ======================================

  function tanggalHariIni() {
    const date = new Date();

    date.setMinutes(
      date.getMinutes() - date.getTimezoneOffset()
    );

    return date.toISOString().slice(0, 10);
  }

  function bukaForm(data = null) {
    if (!modalForm || !form) return;

    form.reset();
    resetValidasi();

    form.dataset.id = data?.id_keluhan || '';

    $('modal-form-judul').textContent =
      data ? 'Edit Keluhan' : 'Tambah Keluhan';

    $('id_kamar').value = data?.id_kamar ?? '';
    $('id_penghuni').value = data?.id_penghuni ?? '';
    $('judul').value = data?.judul ?? '';
    $('deskripsi').value = data?.deskripsi ?? '';

    $('tanggal_lapor').value =
      data?.tanggal_lapor || tanggalHariIni();

    $('status').value = data?.status || 'menunggu';

    loadingForm.hidden = true;
    suksesForm.hidden = true;
    errorForm.hidden = true;

    tombolSimpan.textContent = 'Simpan';

    modalForm.classList.remove('sembunyi');
    $('id_kamar').focus();
  }

  $('tambahKeluhan')?.addEventListener('click', (e) => {
    e.preventDefault();

    if (!aksiSibuk) {
      bukaForm();
    }
  });

  function tutupForm() {
    if (tombolSimpan?.disabled) return;
    modalForm?.classList.add('sembunyi');
  }

  $('batalFormKeluhan')?.addEventListener('click', tutupForm);

  $('detail-tutup')?.addEventListener('click', () => {
    modalDetail?.classList.add('sembunyi');
  });

  // ======================================
  // VALIDASI REGEX REAL-TIME
  // ======================================

  const aturan = {
    id_kamar: {
      pola: /^[1-9]\d*$/,
      pesan: 'Kamar wajib dipilih.',
      target: 'errorKamar'
    },

    id_penghuni: {
      pola: /^(?:[1-9]\d*)?$/,
      pesan: 'Penghuni tidak valid.',
      target: 'errorPenghuni'
    },

    judul: {
      pola: /^.{5,100}$/u,
      pesan: 'Judul harus 5–100 karakter.',
      target: 'errorJudul'
    },

    deskripsi: {
      pola: /^[\s\S]{10,500}$/,
      pesan: 'Deskripsi harus 10–500 karakter.',
      target: 'errorDeskripsi'
    },

    tanggal_lapor: {
      pola: /^[1-9]\d{3}-\d{2}-\d{2}$/,
      pesan: 'Tanggal wajib diisi dengan benar.',
      target: 'errorTanggal'
    },

    status: {
      pola: /^(menunggu|diproses|selesai)$/,
      pesan: 'Status tidak valid.',
      target: 'errorStatus'
    }
  };

  function validasiField(nama) {
    const field = form?.elements.namedItem(nama);
    const rule = aturan[nama];

    if (!field || !rule) return true;

    const nilai = field.value.trim();
    let valid = rule.pola.test(nilai);

    if (nama === 'tanggal_lapor' && valid) {
      const date = new Date(nilai + 'T00:00:00Z');

      valid = !Number.isNaN(date.getTime())
        && date.toISOString().slice(0, 10) === nilai;
    }

    if (
      ['id_kamar', 'id_penghuni'].includes(nama) &&
      nilai
    ) {
      valid = valid && Number(nilai) <= 4294967295;
    }

    const pesan = $(rule.target);

    if (pesan) {
      pesan.textContent = valid ? '' : rule.pesan;
    }

    field.classList.toggle('invalid', !valid);
    field.setAttribute('aria-invalid', String(!valid));

    return valid;
  }

  function resetValidasi() {
    Object.entries(aturan).forEach(([nama, rule]) => {
      const field = form?.elements.namedItem(nama);
      const pesan = $(rule.target);

      if (field) {
        field.classList.remove('invalid');
        field.removeAttribute('aria-invalid');
      }

      if (pesan) pesan.textContent = '';
    });
  }

  form?.addEventListener('input', (e) => {
    validasiField(e.target.name);
  });

  form?.addEventListener('change', (e) => {
    validasiField(e.target.name);
  });

  // ======================================
  // POST DAN PUT TANPA RELOAD
  // ======================================

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (tombolSimpan.disabled) return;

    suksesForm.hidden = true;
    errorForm.hidden = true;

    const valid = Object.keys(aturan)
      .map(validasiField)
      .every(Boolean);

    if (!valid) {
      errorForm.textContent = 'Periksa kembali isian formulir.';
      errorForm.hidden = false;
      return;
    }

    const data = Object.fromEntries(new FormData(form));

    data.judul = data.judul.trim();
    data.deskripsi = data.deskripsi.trim();

    const id = modalForm
      ? form.dataset.id
      : new URL(form.action).pathname.match(/\/edit\/(\d+)$/)?.[1];

    const url = id ? `${API}/${id}` : API;
    const method = id ? 'PUT' : 'POST';

    loadingForm.hidden = false;
    tombolSimpan.disabled = true;

    try {
      const hasil = await request(url, method, data);

      if (modalForm) {
        modalForm.classList.add('sembunyi');
        await muatKeluhan(hasil.pesan);

      } else {
        suksesForm.textContent = hasil.pesan;
        suksesForm.hidden = false;

        if (!id) form.reset();
      }

      tombolSimpan.textContent = 'Simpan';

    } catch (error) {
      errorForm.textContent = error.message;

      if (method === 'POST') {
        errorForm.textContent +=
          ' Jika koneksi terputus, periksa daftar sebelum mengulang.';
      }

      errorForm.hidden = false;

      tombolSimpan.textContent = 'Coba Lagi';

    } finally {
      loadingForm.hidden = true;
      tombolSimpan.disabled = false;
    }
  });

  // ======================================
  // DELETE TANPA RELOAD
  // ======================================

  $('konfirmasi-ya')?.addEventListener('click', async () => {
    if (!idHapus || aksiSibuk) return;

    const id = idHapus;
    const tombolYa = $('konfirmasi-ya');

    aksiSibuk = true;
    tombolYa.disabled = true;

    modalHapus.classList.add('sembunyi');
    idHapus = null;

    bersihkanError();

    statusUI.textContent = 'Menghapus keluhan...';
    statusUI.hidden = false;

    try {
      const hasil = await request(
        `${API}/${encodeURIComponent(id)}`,
        'DELETE'
      );

      await muatKeluhan(hasil.pesan);

    } catch (error) {
      statusUI.hidden = true;

      tampilError(
        `${error.message} Muat ulang daftar untuk memeriksa status.`,
        () => muatKeluhan()
      );

    } finally {
      aksiSibuk = false;
      tombolYa.disabled = false;
    }
  });

  $('konfirmasi-batal')?.addEventListener('click', () => {
    idHapus = null;
    modalHapus?.classList.add('sembunyi');
  });

  // ======================================
  // MENUTUP MODAL
  // ======================================

  modalDetail?.addEventListener('click', (e) => {
    if (e.target === modalDetail) {
      modalDetail.classList.add('sembunyi');
    }
  });

  modalHapus?.addEventListener('click', (e) => {
    if (e.target === modalHapus) {
      idHapus = null;
      modalHapus.classList.add('sembunyi');
    }
  });

  modalForm?.addEventListener('click', (e) => {
    if (e.target === modalForm) tutupForm();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;

    modalDetail?.classList.add('sembunyi');
    modalHapus?.classList.add('sembunyi');

    idHapus = null;

    tutupForm();
  });

  // ======================================
  // MEMUAT DATA SAAT HALAMAN DIBUKA
  // ======================================

  if (tabel) {
    muatKeluhan();
  }

})();