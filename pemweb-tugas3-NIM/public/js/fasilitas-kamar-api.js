(() => {
  'use strict';

  const api = '/api/fasilitas-kamar';
  const el = name => document.getElementById('fk' + name);

  const dialog = el('Dialog');
  const list = el('List');
  const query = el('Query');
  const choice = el('Facility');
  const condition = el('State');
  const note = el('Note');
  const save = el('Save');
  const status = el('Status');

  let page = 1;
  let rooms = [];
  let active;
  let timer;
  let toastTimer;
  let edit;
  let busy = false;
  let version = 0;

  // Fetch API
  async function request(url, options = {}) {
    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok || !result.sukses) {
      throw new Error(result.pesan || 'Permintaan gagal.');
    }

    return result;
  }

  // Pengelolaan UI State
  function state(mode, message) {
    status.dataset.state = mode;
    status.textContent = message;
    el('Retry').hidden = mode !== 'error';
  }

  // Membuat elemen DOM
  function node(tag, cls, text = '') {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = text;
    return n;
  }

  // Membuat tombol aksi
  function button(action, text, room, item) {
    const b = node(
      'button',
      'btn btn-small' +
      (action === 'DELETE' ? ' btn-danger' : ''),
      text
    );

    b.type = 'button';
    b.dataset.action = action;
    b.dataset.room = room.id_kamar;

    if (item) {
      b.dataset.id = item.id_fasilitas_kamar;
    }

    return b;
  }

  // Menampilkan kartu kamar
  function card(room) {
    const box = node('section', 'kartu-kamar');
    const header = node('header', 'kartu-kepala');
    const title = node('h2', '', 'Kamar ');

    title.append(node('span', 'plat', room.nomor_kamar));

    const items = room.fasilitas;

    const damaged = items.filter(
      f => f.kondisi === 'rusak'
    ).length;

    const summary = node(
      'span',
      'kartu-info',
      items.length + ' fasilitas'
    );

    if (damaged) {
      summary.append(
        node('span', 'teks-rusak', ' · ' + damaged + ' rusak')
      );
    }

    const link = node(
      'a',
      'btn btn-small',
      'Atur Fasilitas'
    );

    link.href = '/kamar/' + room.id_kamar + '/edit';

    header.append(
      title,
      summary,
      button('POST', '+ Pasang', room),
      link
    );

    box.append(header);

    if (!items.length) {
      box.append(
        node('p', 'catatan', 'Belum ada fasilitas di kamar ini.')
      );
    }

    const ul = node('ul', 'fas-list');

    for (const f of items) {
      const li = node('li', '');
      const broken = f.kondisi === 'rusak';

      li.append(
        node('span', 'fas-nama', f.nama_fasilitas),
        node(
          'span',
          broken ? 'badge badge-rusak' : 'badge badge-baik',
          broken ? 'Rusak' : 'Baik'
        )
      );

      if (broken && f.keterangan) {
        li.append(node('span', 'fas-ket', f.keterangan));
      }

      const actions = node('span', 'aksi');

      actions.append(
        button('PUT', 'Update Kondisi', room, f),
        button('DELETE', 'Lepas', room, f)
      );

      li.append(actions);
      ul.append(li);
    }

    box.append(ul);
    return box;
  }

  // GET data kamar dan fasilitas
  async function load(target = 1) {
    clearTimeout(timer);
    active?.abort();

    const controller = new AbortController();
    active = controller;

    const q = query.value.trim();

    list.replaceChildren();
    el('Nav').hidden = true;

    state('loading', 'Memuat fasilitas kamar...');

    try {
      const params = new URLSearchParams({
        q,
        page: target
      });

      const result = await request(api + '?' + params, {
        signal: controller.signal
      });

      if (controller.signal.aborted) return;

      if (target > result.totalHalaman) {
        return load(result.totalHalaman);
      }

      page = result.page;
      rooms = result.data;

      list.replaceChildren(...rooms.map(card));

      el('Page').textContent =
        'Halaman ' + page + ' dari ' + result.totalHalaman;

      el('Prev').disabled = page <= 1;
      el('Next').disabled = page >= result.totalHalaman;
      el('Nav').hidden = result.totalHalaman <= 1;

      if (!rooms.length) {
        state(
          'empty',
          q ? 'Tidak ada kamar yang cocok.' : 'Belum ada kamar.'
        );
      } else {
        state(
          'success',
          'Menampilkan ' + rooms.length +
          ' dari ' + result.total + ' kamar.'
        );
      }

    } catch (err) {
      if (!controller.signal.aborted) {
        page = target;
        state('error', 'Gagal memuat kamar. ' + err.message);
      }
    }
  }

  // Menampilkan keterangan jika kondisi rusak
  function toggleNote() {
    const show =
      edit.method !== 'DELETE' &&
      condition.value === 'rusak';

    el('Description').hidden = !show;
    note.required = show;
    note.disabled = !show;
  }

  // Event delegation
  list.addEventListener('click', async event => {
    const b = event.target.closest('button[data-action]');

    if (!b || busy || dialog.open) return;

    const room = rooms.find(
      r => String(r.id_kamar) === b.dataset.room
    );

    if (!room) return;

    const method = b.dataset.action;

    const item = room.fasilitas.find(
      f => String(f.id_fasilitas_kamar) === b.dataset.id
    );

    if (method !== 'POST' && !item) return;

    const current = ++version;
    const adding = method === 'POST';
    const removing = method === 'DELETE';

    edit = { method, room, item };

    el('Title').textContent = adding
      ? 'Pasang fasilitas'
      : removing
        ? 'Lepas fasilitas?'
        : 'Update kondisi';

    el('Info').textContent =
      'Kamar ' + room.nomor_kamar +
      (item ? ' · ' + item.nama_fasilitas : '') +
      (removing
        ? '. Jenis fasilitas tetap tersedia di data master.'
        : '');

    el('Error').textContent = '';
    el('Choice').hidden = !adding;

    choice.disabled = !adding;
    choice.replaceChildren(new Option('Pilih fasilitas', ''));

    el('Condition').hidden = removing;

    condition.value = item?.kondisi || 'baik';
    note.value = item?.keterangan || '';

    toggleNote();

    save.disabled = adding;

    save.className = removing
      ? 'btn btn-danger'
      : 'btn btn-primary';

    save.textContent = adding
      ? 'Memuat...'
      : removing
        ? 'Lepas'
        : 'Simpan';

    dialog.showModal();

    if (removing) el('Cancel').focus();
    if (!adding) return;

    try {
      const result = await request('/api/fasilitas');

      if (!dialog.open || version !== current) return;

      const used = new Set(
        room.fasilitas.map(f => f.nama_fasilitas)
      );

      for (const f of result.data) {
        if (!used.has(f.nama_fasilitas)) {
          choice.add(
            new Option(f.nama_fasilitas, f.id_fasilitas)
          );
        }
      }

      save.textContent = 'Pasang';
      save.disabled = choice.length === 1;

      if (save.disabled) {
        el('Error').textContent =
          'Tidak ada jenis fasilitas lain yang tersedia.';
      }

    } catch (err) {
      if (dialog.open && current === version) {
        save.textContent = 'Pasang';

        el('Error').textContent =
          'Gagal memuat pilihan. Tutup dan coba lagi.';
      }
    }
  });

  // POST, PUT, dan DELETE tanpa reload
  el('Form').addEventListener('submit', async event => {
    event.preventDefault();

    if (busy || save.disabled) return;

    const { method, room, item } = edit;
    const options = { method };

    if (method !== 'DELETE') {
      const body = {
        kondisi: condition.value,
        keterangan: note.disabled ? '' : note.value.trim()
      };

      if (
        !note.disabled &&
        !/^.{3,100}$/.test(body.keterangan)
      ) {
        el('Error').textContent =
          'Isi keterangan kerusakan sepanjang 3-100 karakter.';

        note.focus();
        return;
      }

      if (method === 'POST') {
        body.id_kamar = room.id_kamar;
        body.id_fasilitas = Number(choice.value);
      }

      options.headers = {
        'Content-Type': 'application/json'
      };

      options.body = JSON.stringify(body);
    }

    const label = save.textContent;
    const previous = status.textContent;

    busy = true;
    save.disabled = true;
    el('Cancel').disabled = true;

    save.textContent = method === 'DELETE'
      ? 'Melepas...'
      : 'Menyimpan...';

    state('submitting', save.textContent);

    el('Error').textContent = '';

    try {
      const url = item
        ? api + '/' + item.id_fasilitas_kamar
        : api;

      const result = await request(url, options);

      dialog.close();

      clearTimeout(toastTimer);

      el('Toast').textContent = result.pesan;
      el('Toast').hidden = false;

      toastTimer = setTimeout(() => {
        el('Toast').hidden = true;
      }, 3500);

      await load(page);

    } catch (err) {
      el('Error').textContent = err.message;

      state(
        'error',
        'Perubahan belum terkonfirmasi. ' + previous
      );

    } finally {
      busy = false;
      save.disabled = false;
      el('Cancel').disabled = false;
      save.textContent = label;
    }
  });

  // Perubahan kondisi
  condition.addEventListener('change', toggleNote);

  // Tombol batal
  el('Cancel').onclick = () => {
    if (!busy) dialog.close();
  };

  // Escape
  dialog.oncancel = event => {
    if (busy) event.preventDefault();
  };

  // Klik di luar modal
  dialog.onclick = event => {
    if (busy || event.target !== dialog) return;

    const r = dialog.getBoundingClientRect();

    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    ) {
      dialog.close();
    }
  };

  // Live search dengan debounce
  query.oninput = () => {
    clearTimeout(timer);
    active?.abort();

    list.replaceChildren();
    el('Nav').hidden = true;

    state('loading', 'Mencari kamar...');

    timer = setTimeout(() => load(), 350);
  };

  el('Search').onsubmit = event => {
    event.preventDefault();
    load();
  };

  // Paginasi tanpa reload
  el('Prev').onclick = () => load(page - 1);
  el('Next').onclick = () => load(page + 1);

  // Retry
  el('Retry').onclick = () => load(page);

  // Inisialisasi
  load(page);
})();