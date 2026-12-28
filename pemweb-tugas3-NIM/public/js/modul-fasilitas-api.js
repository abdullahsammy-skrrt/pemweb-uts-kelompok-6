
(() => {
  'use strict';

  const API = '/api/fasilitas';
  const $ = (id) => document.getElementById(id);

  const tabel = $('tabelFasilitas');
  const pencarian = $('cariFasilitas');
  const status = $('statusFasilitas');
  const modal = $('modalFasilitas');
  const modalHapus = $('modalHapusFasilitas');
  const form = $('formFasilitas');
  const nama = $('namaFasilitas');
  const btnSimpan = $('btnSimpan');
  const btnHapus = $('btnHapus');

  let daftar = [];
  let idHapus = null;
  let timerCari;
  let timerToast;
  let requestAktif;
  let submitting = false;

  // Fetch API
  async function request(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    const hasil = await response.json();

    if (!response.ok || !hasil.sukses) {
      throw new Error(hasil.pesan || 'Request gagal.');
    }

    return hasil;
  }

  // Pengelolaan UI State
  function setState(state, pesan) {
    status.dataset.state = state;
    status.textContent = pesan;
  }

  // Toast notification
  function toast(pesan, tipe = 'success') {
    const el = $('toastFasilitas');

    clearTimeout(timerToast);
    el.textContent = pesan;
    el.classList.toggle('error', tipe === 'error');
    el.hidden = false;

    timerToast = setTimeout(() => {
      el.hidden = true;
    }, 3500);
  }

  function tampilPesanTabel(pesan) {
    tabel.replaceChildren();

    const tr = document.createElement('tr');
    const td = document.createElement('td');

    td.colSpan = 4;
    td.className = 'kosong';
    td.textContent = pesan;

    tr.appendChild(td);
    tabel.appendChild(tr);
  }

  // Render data secara dinamis
  function render(data) {
    tabel.replaceChildren();

    const fragment = document.createDocumentFragment();

    data.forEach((item, index) => {
      const tr = document.createElement('tr');

      [
        index + 1,
        item.nama_fasilitas,
        `${item.jumlah_kamar ?? 0} kamar`
      ].forEach((nilai) => {
        const td = document.createElement('td');
        td.textContent = nilai;
        tr.appendChild(td);
      });

      const aksi = document.createElement('td');
      aksi.className = 'aksi';

      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn btn-small';
      edit.dataset.action = 'edit';
      edit.dataset.id = item.id_fasilitas;
      edit.textContent = 'Edit';

      const hapus = document.createElement('button');
      hapus.type = 'button';
      hapus.className = 'btn btn-small btn-danger';
      hapus.dataset.action = 'hapus';
      hapus.dataset.id = item.id_fasilitas;
      hapus.textContent = 'Hapus';

      aksi.append(edit, hapus);
      tr.appendChild(aksi);
      fragment.appendChild(tr);
    });

    tabel.appendChild(fragment);
  }

  // READ dan pencarian dari database
  async function muatData() {
    requestAktif?.abort();

    const controller = new AbortController();
    requestAktif = controller;

    setState('loading', 'Memuat data fasilitas...');
    tampilPesanTabel('Memuat data...');

    try {
      const q = encodeURIComponent(pencarian.value.trim());

      const hasil = await request(`${API}?q=${q}`, {
        signal: controller.signal
      });

      if (controller.signal.aborted) return;

      daftar = hasil.data;

      if (daftar.length === 0) {
        tampilPesanTabel('Tidak ada fasilitas ditemukan.');
        setState('empty', 'Data tampil: 0');
        return;
      }

      render(daftar);
      setState('success', `Data tampil: ${daftar.length}`);

    } catch (error) {
      if (error.name === 'AbortError') return;

      tampilPesanTabel('Gagal memuat data fasilitas.');
      setState('error', error.message);
      toast(error.message, 'error');
    }
  }

  // Validasi Regex
  function validasiNama() {
    const valid = /^[A-Za-z0-9 ]{2,50}$/.test(
      nama.value.trim()
    );

    $('galatNama').textContent = valid
      ? ''
      : 'Nama wajib berisi 2-50 huruf atau angka.';

    nama.classList.toggle('valid', valid);
    nama.classList.toggle('invalid', !valid);

    return valid;
  }

  nama.addEventListener('input', validasiNama);

  function bukaForm(item = null) {
    form.reset();

    $('idFasilitas').value = item?.id_fasilitas || '';
    nama.value = item?.nama_fasilitas || '';

    $('judulModal').textContent = item
      ? 'Edit Jenis Fasilitas'
      : 'Tambah Jenis Fasilitas';

    $('galatNama').textContent = '';
    nama.classList.remove('valid', 'invalid');

    modal.showModal();
    nama.focus();
  }

  $('btnTambah').addEventListener('click', () => {
    bukaForm();
  });

  $('batalForm').addEventListener('click', () => {
    if (!submitting) modal.close();
  });

  $('batalHapus').addEventListener('click', () => {
    if (!submitting) modalHapus.close();
  });

  // CREATE dan UPDATE
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (submitting || !validasiNama()) return;

    const id = $('idFasilitas').value;

    submitting = true;
    btnSimpan.disabled = true;
    btnSimpan.textContent = 'Menyimpan...';

    setState('submitting', 'Menyimpan data fasilitas...');

    try {
      const hasil = await request(
        id ? `${API}/${id}` : API,
        {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify({
            nama_fasilitas: nama.value.trim()
          })
        }
      );

      modal.close();
      toast(hasil.pesan);

      pencarian.value = '';
      await muatData();

    } catch (error) {
      setState('error', error.message);
      $('galatNama').textContent = error.message;
      toast(error.message, 'error');

    } finally {
      submitting = false;
      btnSimpan.disabled = false;
      btnSimpan.textContent = 'Simpan';
    }
  });

  // Event delegation
  tabel.addEventListener('click', (event) => {
    const tombol = event.target.closest('button[data-action]');

    if (!tombol || submitting) return;

    const item = daftar.find(
      (data) => String(data.id_fasilitas) === tombol.dataset.id
    );

    if (!item) return;

    if (tombol.dataset.action === 'edit') {
      bukaForm(item);
    }

    if (tombol.dataset.action === 'hapus') {
      idHapus = item.id_fasilitas;

      $('pesanHapus').textContent =
        `Yakin ingin menghapus fasilitas "${item.nama_fasilitas}"?`;

      modalHapus.showModal();
    }
  });

  // DELETE
  btnHapus.addEventListener('click', async () => {
    if (submitting || !idHapus) return;

    submitting = true;
    btnHapus.disabled = true;
    btnHapus.textContent = 'Menghapus...';

    setState('submitting', 'Menghapus data fasilitas...');

    try {
      const hasil = await request(`${API}/${idHapus}`, {
        method: 'DELETE'
      });

      modalHapus.close();
      toast(hasil.pesan);

      await muatData();

    } catch (error) {
      modalHapus.close();
      setState('error', error.message);
      toast(error.message, 'error');

    } finally {
      submitting = false;
      idHapus = null;
      btnHapus.disabled = false;
      btnHapus.textContent = 'Hapus';
    }
  });

  // Escape dan klik backdrop
  [modal, modalHapus].forEach((dialog) => {
    dialog.addEventListener('cancel', (event) => {
      if (submitting) event.preventDefault();
    });

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog && !submitting) {
        const rect = dialog.getBoundingClientRect();

        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          dialog.close();
        }
      }
    });
  });

  // Live search dengan debounce
  pencarian.addEventListener('input', () => {
    clearTimeout(timerCari);
    timerCari = setTimeout(muatData, 350);
  });

  $('formCariFasilitas').addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(timerCari);
    muatData();
  });

  // Inisialisasi
  muatData();
})();
