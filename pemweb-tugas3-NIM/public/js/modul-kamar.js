// Modul Kamar: CRUD tanpa reload. $, el, api (cek !res.ok), tombol, keadaanGalat ada di api/inti.js
(() => {
  const form = $('form'), isi = $('isi');
  const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
  const aturan = {
    nomor_kamar: [/^[A-Za-z0-9-]{1,10}$/, 'Nomor kamar 1-10 huruf/angka.'],
    tipe: [/^([A-Za-z0-9 ]{3,30})?$/, 'Tipe 3-30 huruf/angka.'],
    harga_bulanan: [/^\d{1,9}$/, 'Harga harus angka, maksimal 9 digit.'],
    status: [/^(kosong|terisi|perbaikan)$/, 'Pilih status.'],
  };
  let nomor = 0, timer;

  // ===== Daftar: loading, success, empty, error + retry =====
  async function muat() {
    const ini = ++nomor; // abaikan respons lama
    $('status').textContent = '⏳ Memuat data kamar...';
    isi.replaceChildren();
    try {
      const { data } = await api(`/api/kamar?q=${encodeURIComponent($('q').value.trim())}`);
      if (ini !== nomor) return;
      const frag = document.createDocumentFragment();
      data.forEach((k) => {
        const tr = el('tr'), aksi = el('td', '', 'aksi'), st = el('td');
        st.append(el('span', k.status, `badge badge-${k.status}`));
        aksi.append(...['Detail', 'Edit', 'Hapus'].map((t) => tombol(t, t, k.id_kamar)));
        tr.dataset.nomor = k.nomor_kamar;
        tr.append(el('td', k.nomor_kamar), el('td', k.tipe || '-'), el('td', rupiah(k.harga_bulanan)), st, aksi);
        frag.append(tr);
      });
      isi.replaceChildren(frag);
      $('status').textContent = data.length ? `${data.length} kamar.` : 'Tidak ada kamar yang cocok.';
    } catch (err) {
      if (ini === nomor) keadaanGalat($('status'), err.message, muat);
    }
  }

  // ===== Modal =====
  const tutup = () => $('modal').classList.add('sembunyi');
  function buka(judul) {
    $('modal-judul').textContent = judul;
    form.replaceChildren(el('p', '⏳ Memuat...'));
    form.onsubmit = (e) => e.preventDefault();
    form.oninput = null;
    $('modal').classList.remove('sembunyi');
  }
  function kaki(teks) {
    const pesan = el('p', '', 'catatan'), baris = el('div', '', 'form-aksi'), batal = el('button', 'Tutup', 'btn');
    pesan.id = 'pesan';
    batal.type = 'button';
    batal.onclick = tutup;
    if (teks) baris.append(el('button', teks, 'btn btn-primary'));
    baris.append(batal);
    form.append(pesan, baris);
  }

  // ===== Kirim: anti double submit =====
  async function kirim(url, method, body) {
    const btn = form.querySelector('.btn-primary');
    btn.disabled = true;
    $('pesan').textContent = '⏳ Memproses...';
    try {
      const { pesan } = await api(url, method, body);
      tutup();
      await muat();
      $('status').textContent = `✅ ${pesan}`;
    } catch (err) {
      $('pesan').textContent = `${err.message} Tekan tombol lagi untuk mencoba ulang.`;
    } finally {
      btn.disabled = false;
    }
  }

  // ===== Detail =====
  async function detail(id) {
    buka('Detail Kamar');
    try {
      const { data: k } = await api(`/api/kamar/${id}`);
      const baris = [`Nomor: ${k.nomor_kamar}`, `Tipe: ${k.tipe || '-'}`, `Harga: ${rupiah(k.harga_bulanan)}`, `Status: ${k.status}`];
      k.penghuni.forEach((p) => baris.push(`Penghuni: ${p.nama} (${p.no_hp || '-'}), pembayaran: ${p.status_bayar || 'belum ada data'}`));
      if (!k.penghuni.length) baris.push('Belum ada penghuni aktif.');
      k.fasilitas.forEach((f) => baris.push(`• ${f.nama_fasilitas}: ${f.kondisi}${f.keterangan ? ` (${f.keterangan})` : ''}`));
      form.replaceChildren(...baris.map((t) => el('p', t)));
      kaki();
    } catch (err) {
      keadaanGalat(form, err.message, () => detail(id));
    }
  }

  // ===== Form tambah / edit =====
  function periksa(input) {
    const rusak = input.dataset.ket && !input.hidden;
    const [pola, pesan] = input.dataset.ket ? [/^.{3,100}$/, 'Keterangan 3-100 karakter.'] : aturan[input.name];
    const sah = (input.dataset.ket && !rusak) || pola.test(input.value.trim());
    input.nextElementSibling.textContent = sah ? '' : pesan;
    return sah;
  }
  function kolom(label, input) {
    const l = el('label', label);
    l.append(input, el('small', '', 'galat'));
    return l;
  }
  function pilihan(daftar, nilai) {
    const s = el('select');
    s.append(...daftar.map((v) => new Option(v, v)));
    s.value = nilai;
    return s;
  }
  async function formulir(id) {
    buka(id ? 'Edit Kamar' : 'Tambah Kamar');
    try {
      const [opsi, lama] = await Promise.all([
        api('/api/kamar/opsi-fasilitas'), id ? api(`/api/kamar/${id}`) : { data: { pilihan: [] } }]);
      const k = lama.data;
      const nodes = [['nomor_kamar', 'Nomor Kamar'], ['tipe', 'Tipe'], ['harga_bulanan', 'Harga per Bulan']].map(([n, label]) => {
        const input = el('input');
        input.name = n;
        input.value = k[n] ?? '';
        return kolom(label, input);
      });
      const status = pilihan(['kosong', 'terisi', 'perbaikan'], k.status || 'kosong');
      status.name = 'status';
      nodes.push(kolom('Status', status));
      const items = opsi.data.map((f) => {
        const a = k.pilihan.find((x) => x.id_fasilitas === f.id_fasilitas);
        const item = el('div', '', 'item'), label = el('label'), cek = el('input'), ket = el('input');
        const kondisi = pilihan(['baik', 'rusak'], a?.kondisi || 'baik');
        Object.assign(cek, { type: 'checkbox', checked: !!a, value: f.id_fasilitas });
        Object.assign(ket, { value: a?.keterangan || '', placeholder: 'Keterangan kerusakan' });
        ket.dataset.ket = '1';
        const atur = () => { kondisi.hidden = !cek.checked; ket.hidden = !cek.checked || kondisi.value !== 'rusak'; };
        cek.onchange = kondisi.onchange = atur;
        atur();
        label.append(cek, ` ${f.nama_fasilitas}`);
        item.append(label, kondisi, ket, el('small', '', 'galat'));
        return item;
      });
      form.replaceChildren(...nodes, el('strong', 'Fasilitas'), ...items);
      kaki('Simpan');
    } catch (err) {
      keadaanGalat(form, err.message, () => formulir(id));
      return;
    }
    // Validasi Regex real-time
    form.oninput = (e) => { if (aturan[e.target.name] || e.target.dataset.ket) periksa(e.target); };
    form.onsubmit = (e) => {
      e.preventDefault();
      const inputs = [...form.querySelectorAll('[name], [data-ket]')];
      if (inputs.map(periksa).includes(false)) return;
      const fasilitas = [...form.querySelectorAll('.item')]
        .filter((i) => i.querySelector('[type=checkbox]').checked)
        .map((i) => ({ id: i.querySelector('[type=checkbox]').value, kondisi: i.querySelector('select').value, keterangan: i.querySelector('[data-ket]').value }));
      if (!fasilitas.length) { $('pesan').textContent = 'Pilih minimal satu fasilitas.'; return; }
      const body = Object.fromEntries(Object.keys(aturan).map((n) => [n, form.elements[n].value.trim()]));
      kirim(id ? `/api/kamar/${id}` : '/api/kamar', id ? 'PUT' : 'POST', { ...body, fasilitas });
    };
  }

  // ===== Konfirmasi hapus =====
  function konfirmasi(id, namaKamar) {
    buka('Konfirmasi Hapus');
    form.replaceChildren(el('p', `Hapus kamar ${namaKamar}? Tindakan ini tidak bisa dibatalkan.`));
    kaki('Ya, Hapus');
    form.onsubmit = (e) => { e.preventDefault(); kirim(`/api/kamar/${id}`, 'DELETE'); };
  }

  // Event delegation: satu listener untuk semua tombol di tabel
  isi.addEventListener('click', (e) => {
    const b = e.target.closest('[data-aksi]');
    if (!b) return;
    const { aksi, id } = b.dataset;
    if (aksi === 'Detail') detail(id);
    else if (aksi === 'Edit') formulir(id);
    else konfirmasi(id, b.closest('tr').dataset.nomor);
  });
  $('tambah').onclick = () => formulir();
  $('q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(muat, 350); }); // debounce
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
  muat();
})();
