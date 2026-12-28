// fasilitas-form.js - perilaku formulir fasilitas:
//  - keterangan kerusakan hanya tampil (dan wajib) ketika kondisi = Rusak
//  - pemilih fasilitas di form kamar: centang -> pilihan kondisi muncul, pencarian, penghitung, validasi
(function () {
    // Tampilkan / sembunyikan kolom keterangan sesuai kondisi (dan status centang bila ada)
    function sinkron(grup) {
        var pilih = grup.querySelector('select[data-kondisi]');
        var ket = grup.querySelector('.ket-field');
        if (!pilih || !ket) return;
        var item = grup.closest('.fp-item');
        var cek = item ? item.querySelector('input[type="checkbox"]') : null;
        var aktif = !cek || cek.checked;          // fasilitas yang tidak dicentang tidak divalidasi
        var rusak = pilih.value === 'rusak';
        ket.hidden = !rusak;
        var input = ket.tagName === 'INPUT' ? ket : ket.querySelector('input');
        if (input) {
            input.required = rusak && aktif;      // 'required' pada kolom tersembunyi akan menghalangi submit
            if (!rusak) input.value = '';         // kondisi Baik: keterangan kerusakan dikosongkan
        }
    }

    document.querySelectorAll('.kondisi-grup').forEach(sinkron);
    document.addEventListener('change', function (e) {
        if (e.target.matches('select[data-kondisi]')) {
            sinkron(e.target.closest('.kondisi-grup'));
        }
    });

    // ----- Pemilih fasilitas (form kamar) -----
    var fp = document.querySelector('.fp');
    if (!fp) return;
    var form = fp.closest('form');
    var jumlah = fp.querySelector('.fp-jumlah');
    var pesan = fp.querySelector('.fp-error');
    var kosongInfo = fp.querySelector('.fp-kosong');

    function hitung() {
        if (jumlah) jumlah.textContent = fp.querySelectorAll('input[name="fasilitas"]:checked').length;
    }
    hitung();

    fp.addEventListener('change', function (e) {
        if (!e.target.matches('input[name="fasilitas"]')) return;
        var item = e.target.closest('.fp-item');
        item.classList.toggle('dipilih', e.target.checked);
        item.querySelector('.fp-detail').hidden = !e.target.checked;
        sinkron(item.querySelector('.fp-detail'));
        hitung();
        if (pesan) pesan.hidden = true;
    });

    var cari = fp.querySelector('.fp-cari');
    if (cari) {
        cari.addEventListener('input', function () {
            var q = cari.value.trim().toLowerCase();
            var tampil = 0;
            fp.querySelectorAll('.fp-item').forEach(function (it) {
                var cocok = it.getAttribute('data-nama').indexOf(q) !== -1;
                it.hidden = !cocok;
                if (cocok) tampil++;
            });
            if (kosongInfo) kosongInfo.hidden = tampil > 0;
        });
        // Enter pada kolom cari tidak boleh mengirim form
        cari.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
    }

    // Validasi: minimal satu fasilitas harus dipilih
    if (form) {
        form.addEventListener('submit', function (e) {
            if (fp.querySelectorAll('input[name="fasilitas"]:checked').length === 0) {
                e.preventDefault();
                if (pesan) {
                    pesan.textContent = 'Pilih minimal satu fasilitas untuk kamar ini.';
                    pesan.hidden = false;
                    pesan.scrollIntoView({ block: 'center', behavior: 'smooth' });
                }
            }
        });
    }
})();
