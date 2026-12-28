// Inti frontend: fetch async/await, 5 UI state, modal, event delegation, validasi Regex.
const $ = (id) => document.getElementById(id);
const el = (tag, teks = '', kelas = '') => Object.assign(document.createElement(tag), { textContent: teks, className: kelas });

async function api(url, method = 'GET', body) {
  const res = await fetch(url, { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const hasil = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(hasil.pesan || `HTTP Error ${res.status}`);
  return hasil;
}
function tombol(teks, aksi, id) {
  const b = el('button', teks, 'btn btn-small');
  Object.assign(b, { type: 'button' });
  Object.assign(b.dataset, { aksi, id });
  return b;
}
function keadaanGalat(wadah, pesan, ulang) {
  const b = el('button', 'Coba Lagi', 'btn btn-small');
  b.type = 'button';
  b.onclick = ulang;
  wadah.replaceChildren(el('span', `Gagal: ${pesan} `), b);
}

// fields: [nama, label, regex, { type, pilihan, src, teks, opsional }]
function initCrud({ url, pk, kolom, fields }) {
  const form = $('form'), isi = $('isi');
  let nomor = 0, timer;

  async function muat() {
    const ini = ++nomor;
    $('status').textContent = '⏳ Memuat...';
    isi.replaceChildren();
    try {
      const { data } = await api(`${url}?q=${encodeURIComponent($('q').value.trim())}`);
      if (ini !== nomor) return;
      const frag = document.createDocumentFragment();
      data.forEach((r) => {
        const tr = el('tr');
        kolom.forEach(([k]) => tr.append(el('td', r[k] ?? '-')));
        const aksi = el('td', '', 'aksi');
        aksi.append(...['Detail', 'Edit', 'Hapus'].map((t) => tombol(t, t, r[pk])));
        tr.append(aksi);
        frag.append(tr);
      });
      isi.replaceChildren(frag);
      $('status').textContent = data.length ? `${data.length} data dimuat.` : 'Belum ada data yang cocok.';
    } catch (err) {
      if (ini === nomor) keadaanGalat($('status'), err.message, muat);
    }
  }

  function buka(judul) {
    $('modal-judul').textContent = judul;
    form.replaceChildren();
    $('modal').classList.remove('sembunyi');
  }
  const tutup = () => $('modal').classList.add('sembunyi');
  function kaki(teksOk) {
    const pesan = el('p', '', 'catatan'), batal = el('button', 'Tutup', 'btn'), baris = el('div', '', 'form-aksi');
    pesan.id = 'pesan';
    batal.type = 'button';
    batal.onclick = tutup;
    if (teksOk) baris.append(el('button', teksOk, 'btn btn-primary'));
    baris.append(batal);
    form.append(pesan, baris);
  }

  function cek([nama, label, pola, o = {}]) {
    if (o.type === 'multi') return form.querySelector(`[name="${nama}"]:checked`) ? '' : `Pilih ${label}.`;
    const v = form.elements[nama].value.trim();
    return (!v && o.opsional) || (v && pola.test(v)) ? '' : `${label} tidak valid.`;
  }
  function tandai(f) {
    const pesan = cek(f);
    $(`g-${f[0]}`).textContent = pesan;
    return !pesan;
  }

  async function formulir(id) {
    buka(id ? 'Edit Data' : 'Tambah Data');
    form.append(el('p', '⏳ Memuat formulir...'));
    form.onsubmit = (e) => e.preventDefault();
    try {
      const lama = id ? (await api(`${url}/${id}`)).data : {};
      const nodes = await Promise.all(fields.map(async ([nama, label, , o = {}]) => {
        const wadah = el('label', label);
        const opsi = o.src ? (await api(o.src)).data.map((r) => [r[o.nilai || nama], r[o.teks]]) : (o.pilihan || []).map((p) => [p, p]);
        if (o.type === 'multi') {
          opsi.forEach(([v, t]) => {
            const l = el('label'), c = el('input');
            Object.assign(c, { type: 'checkbox', name: nama, value: v, checked: (lama.fasilitas_ids || []).includes(v) });
            l.append(c, ` ${t}`);
            wadah.append(l);
          });
        } else {
          const input = el(o.src || o.pilihan ? 'select' : o.type === 'area' ? 'textarea' : 'input');
          if (input.tagName === 'INPUT') input.type = o.type || 'text';
          if (input.tagName === 'SELECT') input.append(new Option('-- pilih --', ''), ...opsi.map(([v, t]) => new Option(t, v)));
          input.name = nama;
          input.value = lama[nama] ?? '';
          wadah.append(input);
        }
        const g = el('small', '', 'galat');
        g.id = `g-${nama}`;
        wadah.append(g);
        return wadah;
      }));
      form.replaceChildren(...nodes);
      kaki('Simpan');
    } catch (err) {
      keadaanGalat(form, err.message, () => formulir(id));
      return;
    }
    form.oninput = (e) => {
      const f = fields.find((x) => x[0] === e.target.name);
      if (f) tandai(f);
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (fields.map(tandai).includes(false)) return;
      const data = new FormData(form);
      const body = Object.fromEntries(fields.map(([n, , , o]) => [n, o?.type === 'multi' ? data.getAll(n) : data.get(n)]));
      await kirim(id ? `${url}/${id}` : url, id ? 'PUT' : 'POST', body);
    };
  }

  async function kirim(tujuan, method, body) {
    const btn = form.querySelector('.btn-primary');
    btn.disabled = true;
    $('pesan').textContent = '⏳ Memproses...';
    try {
      const { pesan } = await api(tujuan, method, body);
      tutup();
      await muat();
      $('status').textContent = `✅ ${pesan}`;
    } catch (err) {
      $('pesan').textContent = `${err.message} Tekan tombol lagi untuk mencoba ulang.`;
    } finally {
      btn.disabled = false;
    }
  }

  async function detail(id) {
    buka('Detail');
    form.onsubmit = (e) => e.preventDefault();
    form.append(el('p', '⏳ Memuat...'));
    try {
      const { data } = await api(`${url}/${id}`);
      form.replaceChildren(...kolom.map(([k, label]) => el('p', `${label}: ${data[k] ?? '-'}`)));
      if (data.deskripsi) form.append(el('p', data.deskripsi));
      if (data.penghuni) form.append(el('p', `Penghuni aktif: ${data.penghuni.map((p) => `${p.nama} (${p.status_bayar || 'belum ada tagihan'})`).join(', ') || '-'}`));
      if (Array.isArray(data.fasilitas)) form.append(el('p', `Fasilitas: ${data.fasilitas.map((f) => `${f.nama_fasilitas} (${f.kondisi})`).join(', ') || '-'}`));
      kaki();
    } catch (err) {
      keadaanGalat(form, err.message, () => detail(id));
    }
  }

  const header = el('tr');
  header.append(...kolom.map(([, label]) => el('th', label)), el('th', 'Aksi'));
  $('kepala').replaceChildren(header);
  isi.addEventListener('click', (e) => {
    const b = e.target.closest('[data-aksi]');
    if (!b) return;
    const { aksi, id } = b.dataset;
    if (aksi === 'Edit') formulir(id);
    else if (aksi === 'Detail') detail(id);
    else {
      buka('Konfirmasi Hapus');
      form.append(el('p', 'Yakin ingin menghapus data ini? Tindakan tidak bisa dibatalkan.'));
      kaki('Ya, Hapus');
      form.oninput = null;
      form.onsubmit = (ev) => { ev.preventDefault(); kirim(`${url}/${id}`, 'DELETE'); };
    }
  });
  $('tambah').onclick = () => formulir();
  $('q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(muat, 350); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
  muat();
}

// Public REST API: Open-Meteo (cuaca Denpasar, tanpa API key)
async function muatCuaca() {
  const w = $('cuaca');
  w.textContent = '⏳ Memuat cuaca...';
  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-8.65&longitude=115.22&current=temperature_2m,precipitation&daily=precipitation_probability_max&timezone=Asia%2FMakassar&forecast_days=1');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    const peluang = d.daily.precipitation_probability_max[0];
    w.textContent = `Cuaca Denpasar: ${d.current.temperature_2m}°C, peluang hujan ${peluang}%. ${peluang >= 60 ? 'Cek atap, talang, dan jemuran kos.' : 'Cocok untuk perawatan kamar.'}`;
  } catch {
    keadaanGalat(w, 'layanan cuaca tidak dapat diakses.', muatCuaca);
  }
}
muatCuaca();
