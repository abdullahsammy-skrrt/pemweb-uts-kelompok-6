const kotak = document.getElementById('searchKeluhan');
const filter = document.getElementById('filterStatus');
const jumlahData = document.getElementById('jumlahData');

// Modal konfirmasi hapus (#modal-konfirmasi)
const modal = document.getElementById('modal-konfirmasi');
const teksKonfirmasi = document.getElementById('konfirmasi-teks');
const btnBatal = document.getElementById('konfirmasi-batal');
const btnYa = document.getElementById('konfirmasi-ya');

let formTarget = null;

const tutup = () => {
  modal?.classList.add('sembunyi');
  formTarget = null;
};

const buka = (form, pesan) => {
  if (!form || !modal) return;
  formTarget = form;
  if (teksKonfirmasi) {
    teksKonfirmasi.textContent = pesan || 'Yakin ingin menghapus data ini?';
  }
  modal.classList.remove('sembunyi');
};

btnBatal?.addEventListener('click', tutup);

modal?.addEventListener('click', (e) => {
  if (e.target === modal) tutup();
});

btnYa?.addEventListener('click', () => {
  if (!formTarget) return;
  const formToSubmit = formTarget;
  tutup();
  formToSubmit.submit();
});

// Modal detail (#modal-detail)
const modalDetail = document.getElementById('modal-detail');
const tutupDetail = () => modalDetail?.classList.add('sembunyi');

modalDetail?.addEventListener('click', (e) => {
  if (e.target === modalDetail || e.target.closest('#detail-tutup')) tutupDetail();
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  tutup();
  tutupDetail();
});

// Event delegation tabel keluhan
document.querySelectorAll('.tabel-wrap').forEach((wadah) => {
  wadah.addEventListener('click', (e) => {
    const detail = e.target.closest('.btn-detail');
    if (detail) {
      const baris = detail.closest('tr');
      if (!baris) return;

      document.getElementById('detail-judul').textContent = baris.dataset.judul || '';
      document.getElementById('detail-status').textContent = baris.dataset.status || '';
      document.getElementById('detail-deskripsi').textContent = baris.dataset.deskripsi || '';
      modalDetail?.classList.remove('sembunyi');
      return;
    }

    const tombol = e.target.closest('.form-hapus button');
    if (!tombol) return;
    e.preventDefault();

    const form = tombol.closest('form');
    buka(form, form?.dataset.pesan);
  });
});

// Live search + filter status + sinkron URL
const saring = () => {
  const kata = (kotak?.value || '').trim().toLowerCase();
  const statusDipilih = (filter?.value || '').toLowerCase();
  const barisList = Array.from(
    document.querySelectorAll('#tabelKeluhanBody tr:not(#emptyRow):not(#noResultRow)')
  );
  const noResultRow = document.getElementById('noResultRow');

  let kelihatan = 0;

  barisList.forEach((item) => {
    const salinan = item.cloneNode(true);
    salinan.querySelectorAll('.actions').forEach((el) => el.remove());

    const cocokKata = salinan.textContent.toLowerCase().includes(kata);
    const statusItem = (item.dataset.status || '').toLowerCase();
    const cocokStatus = !statusDipilih || statusItem === statusDipilih;
    const cocok = cocokKata && cocokStatus;

    item.classList.toggle('sembunyi', !cocok);
    if (cocok) kelihatan += 1;
  });

  if (noResultRow) {
    noResultRow.classList.toggle('sembunyi', kelihatan > 0 || barisList.length === 0);
  }

  if (jumlahData) {
    jumlahData.textContent = `Total: ${kelihatan} data`;
  }

  const url = new URL(window.location.href);
  if (statusDipilih) {
    url.searchParams.set('status', statusDipilih);
  } else {
    url.searchParams.delete('status');
  }
  window.history.replaceState({}, '', url);
};

kotak?.addEventListener('input', saring);
filter?.addEventListener('change', saring);