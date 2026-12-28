// modul-pembayaran.js - interaktivitas frontend modul Pembayaran (Milestone 2 UAS).
// Dipakai oleh views/pembayaran/index.ejs dan views/pembayaran/form.ejs.
(function () {
    'use strict';

    var API_URL = '/api/pembayaran';
    var BULAN = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    // ---------- helper (semua teks memakai textContent, aman dari XSS) ----------
    function el(tag, kelas, teks) {
        var n = document.createElement(tag);
        if (kelas) n.className = kelas;
        if (teks !== undefined && teks !== null) n.textContent = teks;
        return n;
    }

    function rupiah(n) {
        return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
    }

    function potongTanggal(s) {
        return String(s || '').split('T')[0].trim();
    }

    function namaTanggal(s) { // 'YYYY-MM-DD' -> '9 November 2026'
        var bersih = potongTanggal(s);
        var p = bersih.split('-');
        if (p.length !== 3) return '-';
        var bln = parseInt(p[1], 10) - 1;
        var tgl = parseInt(p[2], 10);
        if (!BULAN[bln] || Number.isNaN(tgl)) return '-';
        return tgl + ' ' + BULAN[bln] + ' ' + p[0];
    }

    function namaPeriode(s) { // 'YYYY-MM' -> 'November 2026'
        var p = String(s || '').trim().split('-');
        if (p.length !== 2) return '-';
        var bln = parseInt(p[1], 10) - 1;
        if (!BULAN[bln]) return '-';
        return BULAN[bln] + ' ' + p[0];
    }

    function rapikan(s) {
        return String(s || '').replace(/\s+/g, ' ').trim();
    }

    function renderBlokDetail(target, daftarBaris) {
        if (!target) return;
        var frag = document.createDocumentFragment();
        var blok = el('div', 'detail-blok');

        daftarBaris.forEach(function (item) {
            var b = el('div', 'detail-baris');
            b.appendChild(el('span', 'detail-label', item[0]));
            var nilai = item[1];
            b.appendChild(nilai instanceof Node ? nilai : el('span', 'detail-nilai', nilai));
            blok.appendChild(b);
        });

        frag.appendChild(blok);
        target.replaceChildren(frag);
    }

    // ---------- aturan validasi (Regular Expression) ----------
    var POLA = {
        id: /^[1-9]\d*$/,
        periode: /^20\d{2}-(0[1-9]|1[0-2])$/,
        jumlah: /^[1-9]\d{0,8}$/,
        tanggal: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
        status: /^(belum|lunas|tertagih)$/
    };

    function tanggalNyata(s) {
        if (!POLA.tanggal.test(s)) return false;
        var p = s.split('-');
        var tahun = Number(p[0]);
        var bulan = Number(p[1]) - 1;
        var hari = Number(p[2]);
        var t = new Date(Date.UTC(tahun, bulan, hari));
        return t.getUTCFullYear() === tahun && t.getUTCMonth() === bulan && t.getUTCDate() === hari;
    }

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

    // ---------- toast (pengganti alert) ----------
    var areaToast = null;
    function toast(teks, tipe) {
        if (!areaToast) {
            areaToast = el('div', 'toast-area');
            areaToast.setAttribute('aria-live', 'polite');
            document.body.appendChild(areaToast);
        }
        var jenis = tipe === 'error' ? 'error' : 'sukses';
        var item = el('div', 'alert alert-' + jenis + ' toast-item', teks);
        item.setAttribute('role', jenis === 'error' ? 'alert' : 'status');
        areaToast.appendChild(item);

        requestAnimationFrame(function () {
            item.classList.add('tampil');
        });
        setTimeout(function () {
            item.classList.remove('tampil');
            setTimeout(function () {
                if (item.parentNode) item.parentNode.removeChild(item);
            }, 300);
        }, 4000);
    }

    var flash = document.querySelector('main .alert');
    if (flash) {
        toast(flash.textContent.trim(), flash.classList.contains('alert-error') ? 'error' : 'sukses');
        flash.classList.add('sembunyi');
        try {
            var url = new URL(window.location.href);
            url.searchParams.delete('pesan');
            url.searchParams.delete('tipe');
            history.replaceState(null, '', url.pathname + url.search);
        } catch (e) { /* abaikan */ }
    }

    // ---------- kelola modal lewat classList ----------
    var aktif = null;
    var pembuka = null;
    var onTutupModal = null;

    function bukaModal(modal, pemicu, fokus, saatTutup) {
        if (!modal) return;
        aktif = modal;
        pembuka = pemicu || null;
        onTutupModal = typeof saatTutup === 'function' ? saatTutup : null;
        modal.classList.remove('sembunyi');
        document.body.classList.toggle('modal-terbuka', true);
        if (fokus && typeof fokus.focus === 'function') fokus.focus();
    }

    function tutupModal() {
        if (!aktif) return;
        var modalLama = aktif;
        var pemicuLama = pembuka;
        var callbackLama = onTutupModal;

        modalLama.classList.add('sembunyi');
        document.body.classList.toggle('modal-terbuka', false);
        aktif = null;
        pembuka = null;
        onTutupModal = null;

        if (callbackLama) callbackLama();
        if (pemicuLama && typeof pemicuLama.focus === 'function') pemicuLama.focus();
    }

    document.addEventListener('click', function (e) {
        if (aktif && e.target === aktif) tutupModal();
    });

    document.addEventListener('keydown', function (e) {
        if (!aktif) return;
        if (e.key === 'Escape') {
            tutupModal();
            return;
        }
        if (e.key === 'Tab') {
            var fokusables = aktif.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])');
            if (fokusables.length === 0) return;
            var awal = fokusables[0];
            var akhir = fokusables[fokusables.length - 1];
            if (e.shiftKey && document.activeElement === awal) {
                e.preventDefault();
                akhir.focus();
            } else if (!e.shiftKey && document.activeElement === akhir) {
                e.preventDefault();
                awal.focus();
            }
        }
    });

    async function ambilJson(url, opsi) {
        var res = await fetch(url, opsi);
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok) {
            throw new Error(data.pesan || ('HTTP Error ' + res.status));
        }
        return data;
    }

    // =====================================================================
    // HALAMAN DAFTAR (index.ejs) - Fetch API Zero-Reload + 5 UI State
    // =====================================================================
    var tbody = document.getElementById('tbody-pembayaran');
    if (tbody) {
        var modalHapus = document.getElementById('modal-konfirmasi');
        var teksHapus = document.getElementById('konfirmasi-teks');
        var tombolBatal = document.getElementById('konfirmasi-batal');
        var tombolYa = document.getElementById('konfirmasi-ya');
        var modalDetail = document.getElementById('modal-detail');
        var isiDetail = document.getElementById('detail-isi');
        var kolomFilter = document.getElementById('filter-live');
        var infoJumlah = document.getElementById('info-jumlah');
        var infoTotal = document.getElementById('info-total');
        var barisKosong = document.getElementById('baris-tidak-cocok');
        var idTertunda = null;
        var jumlahKolom = (tbody.closest('table') && tbody.closest('table').querySelectorAll('thead th').length) || 8;

        // UI State 1: Idle
        function setIdleState() {
            if (infoJumlah) infoJumlah.textContent = 'Menampilkan 0 data';
            if (infoTotal) infoTotal.textContent = 'Total: ' + rupiah(0);
        }

        // UI State 2, 4, 5: Loading, Empty, Error + Retry
        function tampilkanStateBaris(mode, pesan, aksiRetry) {
            var tr = el('tr', 'baris-state');
            var td = el('td');
            td.colSpan = jumlahKolom;
            td.style.textAlign = 'center';
            td.style.padding = '1.25rem';

            if (mode === 'loading') {
                td.appendChild(el('span', 'teks-loading', pesan || 'Memuat data pembayaran...'));
            } else if (mode === 'empty') {
                td.appendChild(el('span', 'teks-kosong', pesan || 'Belum ada data pembayaran.'));
            } else if (mode === 'error') {
                var box = el('div', 'ui-error-state');
                box.appendChild(el('p', '', pesan || 'Gagal memuat data pembayaran. Periksa koneksi atau server.'));
                if (typeof aksiRetry === 'function') {
                    var btnRetry = el('button', 'btn btn-small', 'Coba Lagi');
                    btnRetry.type = 'button';
                    btnRetry.addEventListener('click', aksiRetry);
                    box.appendChild(btnRetry);
                }
                td.appendChild(box);
            }

            tr.appendChild(td);
            tbody.replaceChildren(tr);
            if (barisKosong) barisKosong.hidden = true;
        }

        // 8 kolom sesuai index.ejs: No | Periode | Penghuni | Kamar | Jumlah | Tgl Bayar | Status | Aksi
        function buatBaris(item, nomor) {
            var tr = el('tr');
            var idRekaman = item.id_pembayaran || item.id;
            var nama = item.nama || item.nama_penghuni || ('Penghuni #' + item.id_penghuni);
            var kamar = item.nomor_kamar || item.kamar || '-';
            var tgl = potongTanggal(item.tanggal_bayar);
            var kelasStatus = POLA.status.test(item.status) ? item.status : '';

            tr.dataset.id = String(idRekaman || '');
            tr.dataset.nama = nama;
            tr.dataset.kamar = kamar;
            tr.dataset.periode = item.periode || '';
            tr.dataset.jumlah = String(item.jumlah || 0);
            tr.dataset.tanggal = tgl;
            tr.dataset.status = item.status || '';

            tr.appendChild(el('td', '', String(nomor)));
            tr.appendChild(el('td', '', item.periode || '-'));
            tr.appendChild(el('td', '', nama));

            var tdKamar = el('td');
            tdKamar.appendChild(el('span', 'plat', kamar));
            tr.appendChild(tdKamar);

            tr.appendChild(el('td', '', rupiah(item.jumlah)));
            tr.appendChild(el('td', '', tgl || '-'));

            var tdStatus = el('td');
            tdStatus.appendChild(el('span', 'badge badge-' + kelasStatus, item.status || '-'));
            tr.appendChild(tdStatus);

            var tdAksi = el('td', 'aksi');
            var btnDetail = el('button', 'btn btn-small', 'Detail');
            btnDetail.type = 'button';
            btnDetail.dataset.aksi = 'detail';

            var linkEdit = el('a', 'btn btn-small', 'Edit');
            linkEdit.href = '/pembayaran/' + encodeURIComponent(idRekaman) + '/edit';

            var btnHapus = el('button', 'btn btn-small btn-danger', 'Hapus');
            btnHapus.type = 'button';
            btnHapus.dataset.aksi = 'hapus';

            tdAksi.append(btnDetail, ' ', linkEdit, ' ', btnHapus);
            tr.appendChild(tdAksi);
            return tr;
        }

        function perbaruiRingkasan(items) {
            var total = 0;
            items.forEach(function (it) { total += Number(it.jumlah) || 0; });
            if (infoJumlah) infoJumlah.textContent = 'Menampilkan ' + items.length + ' data';
            if (infoTotal) infoTotal.textContent = 'Total: ' + rupiah(total);
        }

        async function muatDaftarPembayaran(kataKunci) {
            var q = (kataKunci !== undefined ? kataKunci : (kolomFilter ? kolomFilter.value : '')).trim();
            tampilkanStateBaris('loading', 'Memuat data pembayaran...');

            try {
                var qs = q ? '?q=' + encodeURIComponent(q) : '';
                var hasil = await ambilJson(API_URL + qs);
                var list = Array.isArray(hasil.data) ? hasil.data : [];
                perbaruiRingkasan(list);

                if (list.length === 0) {
                    tampilkanStateBaris(
                        'empty',
                        q ? 'Tidak ada pembayaran yang cocok dengan "' + q + '".' : 'Belum ada data pembayaran.'
                    );
                    return;
                }

                // UI State 3: Success via DocumentFragment + replaceChildren
                var frag = document.createDocumentFragment();
                list.forEach(function (item, idx) {
                    frag.appendChild(buatBaris(item, idx + 1));
                });
                tbody.replaceChildren(frag);
                if (barisKosong) barisKosong.hidden = true;
            } catch (err) {
                perbaruiRingkasan([]);
                tampilkanStateBaris('error', err.message || 'Tidak dapat terhubung ke server.', function () {
                    muatDaftarPembayaran(q);
                });
            }
        }

        function tampilkanDetail(d) {
            var kelas = POLA.status.test(d.status) ? d.status : '';
            renderBlokDetail(isiDetail, [
                ['Penghuni', d.nama || '-'],
                ['Kamar', el('span', 'plat', d.kamar || '-')],
                ['Periode', namaPeriode(d.periode)],
                ['Jumlah', rupiah(d.jumlah)],
                ['Tanggal bayar', d.tanggal ? namaTanggal(d.tanggal) : '-'],
                ['Status', el('span', 'badge badge-' + kelas, d.status || '-')]
            ]);
        }

        tbody.addEventListener('click', function (e) {
            var sumber = e.target instanceof Element ? e.target : null;
            if (!sumber) return;
            var tombol = sumber.closest('[data-aksi]');
            if (!tombol || !tbody.contains(tombol)) return;
            var baris = tombol.closest('tr');
            if (!baris || !baris.dataset.id) return;
            var d = baris.dataset;

            if (tombol.dataset.aksi === 'hapus') {
                e.preventDefault();
                idTertunda = d.id;
                if (teksHapus) {
                    teksHapus.textContent =
                        'Hapus pembayaran ' + d.nama + ' untuk periode ' + namaPeriode(d.periode) +
                        ' (' + rupiah(d.jumlah) + ')? Tindakan ini tidak bisa dibatalkan.';
                }
                bukaModal(modalHapus, tombol, tombolBatal, function () {
                    idTertunda = null;
                });
            } else if (tombol.dataset.aksi === 'detail' && modalDetail) {
                tampilkanDetail(d);
                bukaModal(modalDetail, tombol, modalDetail.querySelector('[data-tutup]'));
            }
        });

        if (tombolBatal) {
            tombolBatal.addEventListener('click', function () {
                tutupModal();
            });
        }

        if (tombolYa) {
            tombolYa.addEventListener('click', async function () {
                if (!idTertunda) return;
                var targetId = idTertunda;
                var teksAsli = tombolYa.textContent;
                tombolYa.disabled = true;
                tombolYa.textContent = 'Menghapus...';

                try {
                    var hasil = await ambilJson(API_URL + '/' + encodeURIComponent(targetId), {
                        method: 'DELETE'
                    });
                    idTertunda = null;
                    tutupModal();
                    toast(hasil.pesan || 'Pembayaran berhasil dihapus.', 'sukses');
                    await muatDaftarPembayaran();
                } catch (err) {
                    toast(err.message || 'Gagal menghapus data pembayaran.', 'error');
                } finally {
                    tombolYa.disabled = false;
                    tombolYa.textContent = teksAsli;
                }
            });
        }

        if (modalDetail) {
            modalDetail.addEventListener('click', function (e) {
                if (e.target instanceof Element && e.target.closest('[data-tutup]')) tutupModal();
            });
        }

        var timerCari = null;
        if (kolomFilter) {
            kolomFilter.addEventListener('input', function () {
                clearTimeout(timerCari);
                timerCari = setTimeout(function () {
                    muatDaftarPembayaran(kolomFilter.value);
                }, 300);
            });
            kolomFilter.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') e.preventDefault();
            });
        }

        setIdleState();
        muatDaftarPembayaran();
    }

    // =====================================================================
    // HALAMAN FORMULIR (form.ejs) - Fetch API POST / PUT Zero-Reload
    // =====================================================================
    var form = document.getElementById('form-pembayaran');
    if (form) {
        form.noValidate = true;
        var namaKolom = Object.keys(ATURAN);
        var tombolSimpan = form.querySelector('[type="submit"]');
        var teksSimpan = tombolSimpan ? tombolSimpan.textContent : '';
        var kotakPratinjau = document.getElementById('pratinjau-isi');

        var cocokEdit = String(form.getAttribute('action') || '').match(/\/pembayaran\/(\d+)\/edit/);
        var editId = form.dataset.id || (cocokEdit ? cocokEdit[1] : null);
        var isEdit = form.dataset.mode === 'edit' && !!editId;

        function nilaiForm() {
            var hasil = {};
            namaKolom.forEach(function (n) {
                hasil[n] = form.elements[n] ? String(form.elements[n].value || '').trim() : '';
            });
            return hasil;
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

        function periksa(n, tampil) {
            var input = form.elements[n];
            if (!input || !ATURAN[n]) return '';
            var semua = nilaiForm();
            var pesan = ATURAN[n](semua[n], semua);
            if (tampil) {
                var kosongOpsional = semua[n] === '' && !pesan;
                input.classList.toggle('valid', !pesan && !kosongOpsional);
                input.classList.toggle('invalid', !!pesan);
                input.setAttribute('aria-invalid', pesan ? 'true' : 'false');
                var g = kotakGalat(input);
                g.textContent = pesan;
                g.hidden = !pesan;
            }
            return pesan;
        }

        function gambarPratinjau() {
            if (!kotakPratinjau) return;
            var v = nilaiForm();
            var sel = form.elements.id_penghuni;
            var opt = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
            var penghuni = POLA.id.test(v.id_penghuni) && opt ? rapikan(opt.textContent) : '-';

            renderBlokDetail(kotakPratinjau, [
                ['Penghuni', penghuni],
                ['Periode', POLA.periode.test(v.periode) ? namaPeriode(v.periode) : '-'],
                ['Jumlah', POLA.jumlah.test(v.jumlah) ? rupiah(v.jumlah) : '-'],
                ['Tanggal bayar', tanggalNyata(v.tanggal_bayar) ? namaTanggal(v.tanggal_bayar) : '-'],
                ['Status', POLA.status.test(v.status) ? el('span', 'badge badge-' + v.status, v.status) : '-']
            ]);
        }

        function saatUbah(e) {
            var n = e.target && e.target.name;
            if (n && ATURAN[n]) {
                periksa(n, true);
                if (n === 'status') periksa('tanggal_bayar', true);
            }
            gambarPratinjau();
        }

        form.addEventListener('input', saatUbah);
        form.addEventListener('change', saatUbah);

        form.addEventListener('submit', async function (e) {
            e.preventDefault();

            var pertamaSalah = null;
            namaKolom.forEach(function (n) {
                if (periksa(n, true) && !pertamaSalah) pertamaSalah = form.elements[n];
            });
            if (pertamaSalah) {
                pertamaSalah.focus();
                toast('Periksa kembali isian yang ditandai merah.', 'error');
                return;
            }

            var v = nilaiForm();
            var payload = {
                id_penghuni: Number(v.id_penghuni),
                periode: v.periode,
                jumlah: Number(v.jumlah),
                tanggal_bayar: v.tanggal_bayar || null,
                status: v.status
            };

            var endpoint = isEdit ? (API_URL + '/' + encodeURIComponent(editId)) : API_URL;
            var method = isEdit ? 'PUT' : 'POST';

            if (tombolSimpan) {
                tombolSimpan.disabled = true;
                tombolSimpan.textContent = 'Menyimpan...';
            }

            try {
                var hasil = await ambilJson(endpoint, {
                    method: method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                toast(
                    hasil.pesan || (isEdit ? 'Pembayaran berhasil diperbarui.' : 'Pembayaran berhasil ditambahkan.'),
                    'sukses'
                );

                if (!isEdit) {
                    form.reset();
                    namaKolom.forEach(function (n) {
                        var input = form.elements[n];
                        if (input) {
                            input.classList.remove('valid', 'invalid');
                            input.setAttribute('aria-invalid', 'false');
                        }
                    });
                    gambarPratinjau();
                }
            } catch (err) {
                toast(err.message || 'Gagal menyimpan data. Periksa koneksi atau server.', 'error');
            } finally {
                if (tombolSimpan) {
                    tombolSimpan.disabled = false;
                    tombolSimpan.textContent = teksSimpan;
                }
            }
        });

        window.addEventListener('pageshow', function () {
            if (tombolSimpan) {
                tombolSimpan.disabled = false;
                tombolSimpan.textContent = teksSimpan;
            }
        });

        if (isEdit) {
            namaKolom.forEach(function (n) { periksa(n, true); });
        }
        gambarPratinjau();
    }
})();