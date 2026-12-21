// modul-pembayaran.js - interaktivitas frontend modul Pembayaran (Milestone 1 UAS).
// Dipakai oleh views/pembayaran/index.ejs dan views/pembayaran/form.ejs.
//   1. Custom modal (hapus + detail) dan toast  -> pengganti confirm()/alert()
//   2. Event delegation pada <tbody> (closest)  -> tombol Hapus / Detail
//   3. Validasi formulir real-time berbasis Regex (event input & submit), pesan via textContent
//   4. DOM dinamis tanpa reload: live filter + penghitung (index), live preview (form)
(function () {
    'use strict';

    var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    // ---------- helper (semua teks memakai textContent, jadi aman dari XSS) ----------
    function el(tag, kelas, teks) {
        var n = document.createElement(tag);
        if (kelas) n.className = kelas;
        if (teks !== undefined && teks !== null) n.textContent = teks;
        return n;
    }
    function rupiah(n) { return 'Rp ' + Number(n).toLocaleString('id-ID'); }
    function namaTanggal(s) {            // 'YYYY-MM-DD' -> '9 November 2026'
        var p = String(s || '').split('-');
        return p.length === 3 ? parseInt(p[2], 10) + ' ' + BULAN[parseInt(p[1], 10) - 1] + ' ' + p[0] : '-';
    }
    function namaPeriode(s) {            // 'YYYY-MM' -> 'November 2026'
        var p = String(s || '').split('-');
        return p.length === 2 ? BULAN[parseInt(p[1], 10) - 1] + ' ' + p[0] : '-';
    }
    function rapikan(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

    // <validators>
    // ---------- aturan validasi (Regular Expression) ----------
    var POLA = {
        id: /^[1-9]\d*$/,                                            // id penghuni dari <select>
        periode: /^20\d{2}-(0[1-9]|1[0-2])$/,                        // YYYY-MM, tahun 2000-2099
        jumlah: /^[1-9]\d{0,8}$/,                                    // angka bulat > 0, maksimal 9 digit
        tanggal: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,    // YYYY-MM-DD
        status: /^(belum|lunas|tertagih)$/
    };

    // Regex saja tidak menolak 2026-02-31, jadi tanggal dicek lagi ke kalender sungguhan
    function tanggalNyata(s) {
        if (!POLA.tanggal.test(s)) return false;
        var p = s.split('-');
        var t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
        return t.getUTCFullYear() === +p[0] && t.getUTCMonth() === +p[1] - 1 && t.getUTCDate() === +p[2];
    }

    // Tiap aturan menerima (nilai, semuaNilai) dan mengembalikan '' bila valid, atau pesan galat
    var ATURAN = {
        id_penghuni: function (v) {
            return POLA.id.test(v) ? '' : 'Pilih penghuni terlebih dahulu.';
        },
        periode: function (v) {
            if (!v) return 'Periode wajib diisi.';
            return POLA.periode.test(v) ? '' : 'Format periode harus YYYY-MM, misalnya 2026-11.';
        },
        jumlah: function (v) {
            if (!v) return 'Jumlah wajib diisi.';
            return POLA.jumlah.test(v) ? '' : 'Isi angka saja (tanpa titik, koma, atau huruf), mulai dari 1, maksimal 9 digit.';
        },
        tanggal_bayar: function (v, semua) {
            if (!v) return semua.status === 'lunas' ? 'Tanggal bayar wajib diisi jika status lunas.' : '';
            return tanggalNyata(v) ? '' : 'Tanggal tidak valid. Gunakan format YYYY-MM-DD.';
        },
        status: function (v) {
            return POLA.status.test(v) ? '' : 'Pilih status: belum, lunas, atau tertagih.';
        }
    };
    // </validators>

    // ---------- toast (pengganti alert) ----------
    var areaToast = null;
    function toast(teks, tipe) {
        if (!areaToast) {
            areaToast = el('div', 'toast-area');
            areaToast.setAttribute('aria-live', 'polite');
            document.body.appendChild(areaToast);
        }
        var t = el('div', 'alert alert-' + (tipe === 'error' ? 'error' : 'sukses') + ' toast-item', teks);
        t.setAttribute('role', tipe === 'error' ? 'alert' : 'status');
        areaToast.appendChild(t);
        requestAnimationFrame(function () { t.classList.add('tampil'); });
        setTimeout(function () {
            t.classList.remove('tampil');
            setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
        }, 4000);
    }

    // Pesan sukses/galat dari server (?pesan=...) ditampilkan sebagai toast, bukan kotak statis
    var flash = document.querySelector('main .alert');
    if (flash) {
        toast(flash.textContent.trim(), flash.classList.contains('alert-error') ? 'error' : 'sukses');
        flash.classList.add('sembunyi');
        try {
            var url = new URL(window.location.href);
            url.searchParams.delete('pesan');
            url.searchParams.delete('tipe');
            history.replaceState(null, '', url.pathname + url.search);   // refresh tidak memunculkan toast lagi
        } catch (e) { /* abaikan */ }
    }

    // ---------- kelola modal lewat classList ----------
    var aktif = null;     // modal yang sedang terbuka
    var pembuka = null;   // elemen pemicu; fokus dikembalikan ke sini saat modal ditutup
    function bukaModal(modal, pemicu, fokus) {
        aktif = modal;
        pembuka = pemicu;
        modal.classList.remove('sembunyi');
        document.body.classList.toggle('modal-terbuka', true);
        if (fokus) fokus.focus();
    }
    function tutupModal() {
        if (!aktif) return;
        aktif.classList.add('sembunyi');
        document.body.classList.toggle('modal-terbuka', false);
        aktif = null;
        if (pembuka && pembuka.focus) pembuka.focus();
        pembuka = null;
    }

    // Satu set listener global untuk semua modal: klik area luar, tombol Escape, dan fokus tetap di dalam modal
    document.addEventListener('click', function (e) {
        if (aktif && e.target === aktif) tutupModal();
    });
    document.addEventListener('keydown', function (e) {
        if (!aktif) return;
        if (e.key === 'Escape') { tutupModal(); return; }
        if (e.key === 'Tab') {
            var f = aktif.querySelectorAll('button:not([disabled]), a[href]');
            if (f.length === 0) return;
            var awal = f[0], akhir = f[f.length - 1];
            if (e.shiftKey && document.activeElement === awal) { e.preventDefault(); akhir.focus(); }
            else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
        }
    });

    // =====================================================================
    // HALAMAN DAFTAR (index.ejs)
    // =====================================================================
    var tbody = document.getElementById('tbody-pembayaran');
    if (tbody) {
        var modalHapus = document.getElementById('modal-konfirmasi');
        var teksHapus = document.getElementById('konfirmasi-teks');
        var tombolBatal = document.getElementById('konfirmasi-batal');
        var tombolYa = document.getElementById('konfirmasi-ya');
        var modalDetail = document.getElementById('modal-detail');
        var isiDetail = document.getElementById('detail-isi');
        var formTertunda = null;   // form hapus yang menunggu persetujuan

        function barisDetail(label, nilai) {
            var b = el('div', 'detail-baris');
            b.appendChild(el('span', 'detail-label', label));
            b.appendChild(nilai instanceof Node ? nilai : el('span', 'detail-nilai', nilai));
            return b;
        }

        function tampilkanDetail(d) {
            isiDetail.textContent = '';
            var blok = el('div', 'detail-blok');
            blok.appendChild(barisDetail('Penghuni', d.nama));
            blok.appendChild(barisDetail('Kamar', el('span', 'plat', d.kamar)));
            blok.appendChild(barisDetail('Periode', namaPeriode(d.periode)));
            blok.appendChild(barisDetail('Jumlah', rupiah(d.jumlah)));
            blok.appendChild(barisDetail('Tanggal bayar', d.tanggal ? namaTanggal(d.tanggal) : '-'));
            var kelas = POLA.status.test(d.status) ? d.status : '';
            blok.appendChild(barisDetail('Status', el('span', 'badge badge-' + kelas, d.status)));
            isiDetail.appendChild(blok);
        }

        // ---- EVENT DELEGATION: satu listener di <tbody> untuk semua tombol aksi ----
        tbody.addEventListener('click', function (e) {
            var sumber = e.target instanceof Element ? e.target : null;
            if (!sumber) return;
            var tombol = sumber.closest('[data-aksi]');
            if (!tombol || !tbody.contains(tombol)) return;
            var baris = tombol.closest('tr');
            if (!baris) return;
            var d = baris.dataset;

            if (tombol.dataset.aksi === 'hapus') {
                e.preventDefault();                                  // tahan submit sampai pengguna setuju
                formTertunda = tombol.closest('form');
                teksHapus.textContent = 'Hapus pembayaran ' + d.nama + ' untuk periode ' + namaPeriode(d.periode) +
                    ' (' + rupiah(d.jumlah) + ')? Tindakan ini tidak bisa dibatalkan.';
                bukaModal(modalHapus, tombol, tombolBatal);          // fokus awal di Batal (pilihan aman)
            } else if (tombol.dataset.aksi === 'detail' && modalDetail) {
                tampilkanDetail(d);
                bukaModal(modalDetail, tombol, modalDetail.querySelector('[data-tutup]'));
            }
        });

        if (tombolBatal) tombolBatal.addEventListener('click', function () { formTertunda = null; tutupModal(); });
        if (modalHapus) modalHapus.addEventListener('click', function (e) { if (e.target === modalHapus) formTertunda = null; });
        if (tombolYa) tombolYa.addEventListener('click', function () {
            var f = formTertunda;
            formTertunda = null;
            tutupModal();
            if (f) f.submit();                                       // lanjutkan penghapusan (POST biasa)
        });
        if (modalDetail) modalDetail.addEventListener('click', function (e) {
            if (e.target instanceof Element && e.target.closest('[data-tutup]')) tutupModal();
        });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') formTertunda = null; });

        // ---- LIVE FILTER + penghitung (tanpa reload) ----
        var kolomFilter = document.getElementById('filter-live');
        var infoJumlah = document.getElementById('info-jumlah');
        var infoTotal = document.getElementById('info-total');
        var barisKosong = document.getElementById('baris-tidak-cocok');
        var semuaBaris = Array.prototype.slice.call(tbody.querySelectorAll('tr[data-id]')).map(function (tr) {
            var sel = Array.prototype.slice.call(tr.cells, 1, tr.cells.length - 1);   // kecuali kolom No & Aksi
            return {
                tr: tr,
                teks: sel.map(function (c) { return c.textContent; }).join(' ').toLowerCase().replace(/\s+/g, ' '),
                jumlah: Number(tr.dataset.jumlah) || 0
            };
        });

        function saring() {
            var q = kolomFilter ? kolomFilter.value.trim().toLowerCase() : '';
            var tampil = 0, total = 0;
            semuaBaris.forEach(function (b) {
                var cocok = q === '' || b.teks.indexOf(q) !== -1;
                b.tr.hidden = !cocok;
                if (cocok) { tampil++; total += b.jumlah; }
            });
            if (infoJumlah) infoJumlah.textContent = 'Menampilkan ' + tampil + ' dari ' + semuaBaris.length + ' data di halaman ini';
            if (infoTotal) infoTotal.textContent = 'Total: ' + rupiah(total);
            if (barisKosong) barisKosong.hidden = !(semuaBaris.length > 0 && tampil === 0);
        }

        if (kolomFilter) {
            kolomFilter.addEventListener('input', saring);
            kolomFilter.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
        }
        saring();
    }

    // =====================================================================
    // HALAMAN FORMULIR (form.ejs)
    // =====================================================================
    var form = document.getElementById('form-pembayaran');
    if (form) {
        form.noValidate = true;    // validasi bawaan browser dimatikan; JS yang mengurus (atribut HTML tetap jadi cadangan)
        var nama = Object.keys(ATURAN);
        var tersentuh = {};
        var tombolSimpan = form.querySelector('[type="submit"]');
        var teksSimpan = tombolSimpan ? tombolSimpan.textContent : '';
        var kotakPratinjau = document.getElementById('pratinjau-isi');

        function nilaiForm() {
            var o = {};
            nama.forEach(function (n) { o[n] = form.elements[n] ? form.elements[n].value.trim() : ''; });
            return o;
        }

        function kotakGalat(input) {
            var e = input.parentNode.querySelector('.galat');
            if (!e) {
                e = el('small', 'galat');
                e.id = 'galat-' + input.name;
                e.hidden = true;
                input.parentNode.appendChild(e);
                input.setAttribute('aria-describedby', e.id);
            }
            return e;
        }

        // Periksa satu kolom. Bila tampil = true, tampilkan border hijau/merah dan pesan di bawah input.
        function periksa(n, tampil) {
            var input = form.elements[n];
            var semua = nilaiForm();
            var pesan = ATURAN[n](semua[n], semua);
            if (tampil) {
                var kosongOpsional = semua[n] === '' && !pesan;      // kolom opsional yang memang dikosongkan: netral
                input.classList.toggle('valid', !pesan && !kosongOpsional);
                input.classList.toggle('invalid', !!pesan);
                input.setAttribute('aria-invalid', pesan ? 'true' : 'false');
                var g = kotakGalat(input);
                g.textContent = pesan;                               // textContent -> aman dari XSS
                g.hidden = !pesan;
            }
            return pesan;
        }

        // ---- Live preview (DOM dinamis) ----
        function gambarPratinjau() {
            if (!kotakPratinjau) return;
            var v = nilaiForm();
            var sel = form.elements.id_penghuni;
            var opt = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
            var penghuni = POLA.id.test(v.id_penghuni) && opt ? rapikan(opt.textContent) : '-';

            kotakPratinjau.textContent = '';
            function baris(label, nilai) {
                var b = el('div', 'detail-baris');
                b.appendChild(el('span', 'detail-label', label));
                b.appendChild(nilai instanceof Node ? nilai : el('span', 'detail-nilai', nilai));
                kotakPratinjau.appendChild(b);
            }
            baris('Penghuni', penghuni);
            baris('Periode', POLA.periode.test(v.periode) ? namaPeriode(v.periode) : '-');
            baris('Jumlah', POLA.jumlah.test(v.jumlah) ? rupiah(v.jumlah) : '-');
            baris('Tanggal bayar', tanggalNyata(v.tanggal_bayar) ? namaTanggal(v.tanggal_bayar) : '-');
            baris('Status', POLA.status.test(v.status) ? el('span', 'badge badge-' + v.status, v.status) : '-');
        }

        // ---- Validasi saat mengetik (event input / change) ----
        function saatUbah(e) {
            var n = e.target && e.target.name;
            if (n && ATURAN[n]) {
                tersentuh[n] = true;
                periksa(n, true);
                if (n === 'status') periksa('tanggal_bayar', true);  // aturan tanggal bergantung pada status
            }
            gambarPratinjau();
        }
        form.addEventListener('input', saatUbah);
        form.addEventListener('change', saatUbah);

        // ---- Validasi saat submit ----
        form.addEventListener('submit', function (e) {
            var pertamaSalah = null;
            nama.forEach(function (n) {
                tersentuh[n] = true;
                if (periksa(n, true) && !pertamaSalah) pertamaSalah = form.elements[n];
            });
            if (pertamaSalah) {
                e.preventDefault();                                  // tahan submit selama masih ada galat
                pertamaSalah.focus();
                toast('Periksa kembali isian yang ditandai merah.', 'error');
                return;
            }
            if (tombolSimpan) {                                      // cegah klik ganda
                tombolSimpan.disabled = true;
                tombolSimpan.textContent = 'Menyimpan...';
            }
        });
        window.addEventListener('pageshow', function () {            // tombol "Back" browser: pulihkan tombol
            if (tombolSimpan) { tombolSimpan.disabled = false; tombolSimpan.textContent = teksSimpan; }
        });

        // Mode edit: data lama langsung dinilai supaya indikator hijau/merah muncul
        if (form.dataset.mode === 'edit') nama.forEach(function (n) { periksa(n, true); });
        gambarPratinjau();
    }
})();
