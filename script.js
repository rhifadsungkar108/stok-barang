// ================= PENGATURAN AKUN ADMIN =================
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin123';

// Inisialisasi data default 4 ukuran tabung LPG jika belum ada
const DEFAULT_TABUNG = [
    { jenis: 'LPG 4,5 Kg', isi: 0, kosong: 0 },
    { jenis: 'LPG 9 Kg', isi: 0, kosong: 0 },
    { jenis: 'LPG 12 Kg', isi: 0, kosong: 0 },
    { jenis: 'LPG 50 Kg', isi: 0, kosong: 0 }
];

let dataBarang = JSON.parse(localStorage.getItem('stockapp_barang')) || [];
let dataTransaksi = JSON.parse(localStorage.getItem('stockapp_transaksi')) || [];
let dataTabung = JSON.parse(localStorage.getItem('stockapp_tabung')) || DEFAULT_TABUNG;
let dataPinjamTabung = JSON.parse(localStorage.getItem('stockapp_pinjam_tabung')) || [];
let dataCustomer = JSON.parse(localStorage.getItem('stockapp_customer')) || [];
let chartInstance = null;

// Notifikasi Toast Modern
function tampilkanNotif(pesan, warna = '#0f172a') {
    const toast = document.getElementById('toast');
    toast.innerText = pesan;
    toast.style.backgroundColor = warna;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ================= SISTEM LOGIN & LOGOUT =================
function cekStatusLogin() {
    const sudahLogin = sessionStorage.getItem('stockapp_logged_in') === 'true';
    const halamanLogin = document.getElementById('halamanLogin');
    const appUtama = document.getElementById('appUtama');

    if (sudahLogin) {
        halamanLogin.hidden = true;
        appUtama.hidden = false;
        updateDashboard();
    } else {
        halamanLogin.hidden = false;
        appUtama.hidden = true;
    }
}

document.getElementById('formLogin').addEventListener('submit', function(e) {
    e.preventDefault();
    const user = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value;

    if (user === ADMIN_USER && pass === ADMIN_PASS) {
        sessionStorage.setItem('stockapp_logged_in', 'true');
        this.reset();
        tampilkanNotif('✅ Selamat datang, Admin!', '#16a34a');
        cekStatusLogin();
    } else {
        tampilkanNotif('❌ Username atau Password salah!', '#dc2626');
    }
});

function prosesLogout() {
    if (confirm('Yakin ingin keluar dari aplikasi?')) {
        sessionStorage.removeItem('stockapp_logged_in');
        tampilkanNotif('🚪 Anda telah keluar.', '#0f172a');
        cekStatusLogin();
    }
}

// ================= PENYIMPANAN & TEMA =================
function simpanKeStorage() {
    localStorage.setItem('stockapp_barang', JSON.stringify(dataBarang));
    localStorage.setItem('stockapp_transaksi', JSON.stringify(dataTransaksi));
    localStorage.setItem('stockapp_tabung', JSON.stringify(dataTabung));
    localStorage.setItem('stockapp_pinjam_tabung', JSON.stringify(dataPinjamTabung));
    localStorage.setItem('stockapp_customer', JSON.stringify(dataCustomer));
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('stockapp_theme', isDark ? 'dark' : 'light');
    document.getElementById('btnDarkMode').innerText = isDark ? '☀️ Mode Terang' : '🌙 Mode Gelap';
    updateDashboard();
}

if (localStorage.getItem('stockapp_theme') === 'dark') {
    document.body.classList.add('dark-mode');
    document.getElementById('btnDarkMode').innerText = '☀️ Mode Terang';
}

// ================= NAVIGASI HALAMAN =================
function bukaHalaman(idHalaman, elemenMenu = null) {
    document.querySelectorAll('.halaman').forEach(section => section.hidden = true);
    document.getElementById(idHalaman).hidden = false;

    if (elemenMenu) {
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
        elemenMenu.classList.add('active');
    }

    document.getElementById('sidebar').classList.remove('open');

    if (idHalaman === 'dashboard') updateDashboard();
    if (idHalaman === 'barang') tampilkanBarang();
    if (idHalaman === 'masuk' || idHalaman === 'keluar') isiDropdownBarang();
    if (idHalaman === 'tabung') renderHalamanTabung();
    if (idHalaman === 'customer') tampilkanCustomer();
    if (idHalaman === 'laporan') tampilkanLaporan();
}

// ================= DASHBOARD & GRAFIK =================
function updateDashboard() {
    const totalJenis = dataBarang.length;
    const totalStok = dataBarang.reduce((acc, item) => acc + Number(item.stok), 0);
    const totalAset = dataBarang.reduce((acc, item) => acc + (Number(item.stok) * Number(item.harga)), 0);
    const totalMasuk = dataTransaksi.filter(t => t.jenis === 'Masuk').reduce((acc, t) => acc + Number(t.jumlah), 0);
    const totalKeluar = dataTransaksi.filter(t => t.jenis === 'Keluar').reduce((acc, t) => acc + Number(t.jumlah), 0);

    const totalTabungIsi = dataTabung.reduce((acc, t) => acc + Number(t.isi), 0);
    const totalTabungKosong = dataTabung.reduce((acc, t) => acc + Number(t.kosong), 0);
    const totalTabungPinjam = dataPinjamTabung
        .filter(p => p.status === 'Dipinjam')
        .reduce((acc, p) => acc + Number(p.jumlah), 0);

    document.getElementById('totalBarang').innerText = totalJenis;
    document.getElementById('totalStok').innerText = totalStok;
    document.getElementById('totalAset').innerText = 'Rp ' + totalAset.toLocaleString('id-ID');
    document.getElementById('dashTabungIsi').innerText = totalTabungIsi;
    document.getElementById('dashTabungKosong').innerText = totalTabungKosong;
    document.getElementById('dashTabungPinjam').innerText = totalTabungPinjam;

    renderGrafik(totalStok, totalMasuk, totalKeluar);

    const tbodyMenipis = document.getElementById('tabelStokMenipis');
    tbodyMenipis.innerHTML = '';
    const barangMenipis = dataBarang.filter(item => item.stok <= 5);

    if (barangMenipis.length === 0) {
        tbodyMenipis.innerHTML = '<tr><td colspan="3" style="text-align:center; color:#16a34a;">✅ Semua stok barang aman!</td></tr>';
    } else {
        barangMenipis.forEach(item => {
            tbodyMenipis.innerHTML += `
                <tr class="stok-kritis">
                    <td><strong>${item.nama}</strong></td>
                    <td><strong>${item.stok}</strong></td>
                    <td><span class="badge-kritis">${item.stok === 0 ? 'Habis' : 'Menipis'}</span></td>
                </tr>
            `;
        });
    }
}

function renderGrafik(totalStok, totalMasuk, totalKeluar) {
    const canvas = document.getElementById('grafikStok');
    if (!canvas || typeof Chart === 'undefined') return;

    if (chartInstance) {
        chartInstance.destroy();
    }

    const isDark = document.body.classList.contains('dark-mode');
    const warnaTeks = isDark ? '#cbd5e1' : '#334155';

    chartInstance = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: ['Stok Tersedia', 'Total Masuk', 'Total Keluar'],
            datasets: [{
                label: 'Jumlah Unit',
                data: [totalStok, totalMasuk, totalKeluar],
                backgroundColor: ['#0284c7', '#16a34a', '#dc2626'],
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: { ticks: { color: warnaTeks } },
                y: { beginAtZero: true, ticks: { color: warnaTeks } }
            }
        }
    });
}

// ================= DATA BARANG & EDIT =================
function tampilkanBarang() {
    const keyword = document.getElementById('cariBarang').value.toLowerCase();
    const tbody = document.getElementById('tabelBarang');
    tbody.innerHTML = '';

    const hasilFilter = dataBarang.filter(item =>
        item.nama.toLowerCase().includes(keyword) || item.kategori.toLowerCase().includes(keyword)
    );

    if (hasilFilter.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Tidak ada data barang.</td></tr>';
        return;
    }

    hasilFilter.forEach((item, index) => {
        const formatHarga = Number(item.harga).toLocaleString('id-ID');
        const barisKritis = item.stok <= 5 ? 'class="stok-kritis"' : '';
        tbody.innerHTML += `
            <tr ${barisKritis}>
                <td>${index + 1}</td>
                <td>${item.nama}</td>
                <td>${item.kategori}</td>
                <td><strong>${item.stok}</strong></td>
                <td>Rp ${formatHarga}</td>
                <td>
                    <button class="btn-edit" onclick="bukaModalEdit(${item.id})">Edit</button>
                    <button class="btn-hapus" onclick="hapusBarang(${item.id})">Hapus</button>
                </td>
            </tr>
        `;
    });
}

document.getElementById('formTambah').addEventListener('submit', function(e) {
    e.preventDefault();
    const nama = document.getElementById('nama').value.trim();
    const kategori = document.getElementById('kategori').value.trim();
    const stokAwal = parseInt(document.getElementById('stokAwal').value);
    const harga = parseInt(document.getElementById('harga').value);

    dataBarang.push({ id: Date.now(), nama, kategori, stok: stokAwal, harga });
    if (stokAwal > 0) catatTransaksi('Gudang', nama, 'Masuk', stokAwal, 'Stok awal barang baru');

    simpanKeStorage();
    this.reset();
    tampilkanNotif('✅ Barang berhasil ditambahkan!', '#16a34a');
    bukaHalaman('barang');
});

function bukaModalEdit(id) {
    const barang = dataBarang.find(item => item.id === id);
    if (!barang) return;

    document.getElementById('editId').value = barang.id;
    document.getElementById('editNama').value = barang.nama;
    document.getElementById('editKategori').value = barang.kategori;
    document.getElementById('editStok').value = barang.stok;
    document.getElementById('editHarga').value = barang.harga;
    document.getElementById('modalEdit').hidden = false;
}

function tutupModal() {
    document.getElementById('modalEdit').hidden = true;
}

document.getElementById('formEdit').addEventListener('submit', function(e) {
    e.preventDefault();
    const id = parseInt(document.getElementById('editId').value);
    const barang = dataBarang.find(item => item.id === id);
    if (!barang) return;

    const stokLama = barang.stok;
    const stokBaru = parseInt(document.getElementById('editStok').value);

    barang.nama = document.getElementById('editNama').value.trim();
    barang.kategori = document.getElementById('editKategori').value.trim();
    barang.stok = stokBaru;
    barang.harga = parseInt(document.getElementById('editHarga').value);

    if (stokBaru !== stokLama) {
        const selisih = Math.abs(stokBaru - stokLama);
        const jenis = stokBaru > stokLama ? 'Masuk' : 'Keluar';
        catatTransaksi('Gudang', barang.nama, jenis, selisih, 'Penyesuaian stok (Edit data)');
    }

    simpanKeStorage();
    tutupModal();
    tampilkanBarang();
    tampilkanNotif('✏️ Data barang diperbarui!', '#0284c7');
});

function hapusBarang(id) {
    if (confirm('Yakin ingin menghapus barang ini?')) {
        dataBarang = dataBarang.filter(item => item.id !== id);
        simpanKeStorage();
        tampilkanBarang();
        updateDashboard();
        tampilkanNotif('🗑️ Barang dihapus.', '#dc2626');
    }
}

// ================= BARANG MASUK & KELUAR =================
function isiDropdownBarang() {
    const selectMasuk = document.getElementById('pilihMasuk');
    const selectKeluar = document.getElementById('pilihKeluar');
    const opsiDefault = '<option value="">-- Pilih Barang --</option>';
    selectMasuk.innerHTML = opsiDefault;
    selectKeluar.innerHTML = opsiDefault;

    dataBarang.forEach(item => {
        const option = `<option value="${item.id}">${item.nama} (Stok: ${item.stok})</option>`;
        selectMasuk.innerHTML += option;
        selectKeluar.innerHTML += option;
    });
}

document.getElementById('formMasuk').addEventListener('submit', function(e) {
    e.preventDefault();
    const idBarang = parseInt(document.getElementById('pilihMasuk').value);
    const qty = parseInt(document.getElementById('qtyMasuk').value);
    const ket = document.getElementById('ketMasuk').value.trim() || '-';

    const barang = dataBarang.find(item => item.id === idBarang);
    if (!barang) return;

    barang.stok += qty;
    catatTransaksi('Supplier', barang.nama, 'Masuk', qty, ket);
    simpanKeStorage();
    this.reset();
    tampilkanNotif('📥 Stok barang masuk dicatat!', '#16a34a');
    bukaHalaman('dashboard');
});

document.getElementById('formKeluar').addEventListener('submit', function(e) {
    e.preventDefault();
    const idBarang = parseInt(document.getElementById('pilihKeluar').value);
    const qty = parseInt(document.getElementById('qtyKeluar').value);
    const ket = document.getElementById('ketKeluar').value.trim() || '-';

    const barang = dataBarang.find(item => item.id === idBarang);
    if (!barang) return;

    if (qty > barang.stok) {
        tampilkanNotif(`⚠️ Stok kurang! Sisa stok: ${barang.stok}`, '#dc2626');
        return;
    }

    barang.stok -= qty;
    catatTransaksi('Customer', barang.nama, 'Keluar', qty, ket);
    simpanKeStorage();
    this.reset();
    tampilkanNotif('📤 Barang keluar dicatat!', '#0284c7');
    bukaHalaman('dashboard');
});

// ================= DATA CUSTOMER (PT + RESTO) =================
document.getElementById('formCustomer').addEventListener('submit', function(e) {
    e.preventDefault();
    const perusahaan = document.getElementById('custPerusahaan').value.trim();
    const resto = document.getElementById('custResto').value.trim();
    const area = document.getElementById('custArea').value;
    const telp = document.getElementById('custTelp').value.trim() || '-';
    const alamat = document.getElementById('custAlamat').value.trim() || '-';

    dataCustomer.push({
        id: Date.now(),
        perusahaan,
        resto,
        area,
        telp,
        alamat
    });

    simpanKeStorage();
    this.reset();
    tampilkanCustomer();
    tampilkanNotif('👥 Customer & Resto berhasil ditambahkan!', '#16a34a');
});

function tampilkanCustomer() {
    const keyword = document.getElementById('cariCustomer').value.toLowerCase();
    const tbody = document.getElementById('tabelCustomer');
    tbody.innerHTML = '';

    const hasil = dataCustomer.filter(c =>
        c.perusahaan.toLowerCase().includes(keyword) ||
        c.resto.toLowerCase().includes(keyword) ||
        c.area.toLowerCase().includes(keyword)
    );

    if (hasil.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Belum ada data customer. Tambahkan di form sebelah kiri.</td></tr>';
        return;
    }

    hasil.forEach((c, index) => {
        const labelLengkap = `${c.perusahaan} - ${c.resto}`;
        const totalPinjamCust = dataPinjamTabung
            .filter(p => p.status === 'Dipinjam' && p.peminjam === labelLengkap)
            .reduce((acc, p) => acc + Number(p.jumlah), 0);

        const badgePinjam = totalPinjamCust > 0
            ? `<span class="badge-warning">${totalPinjamCust} Tabung</span>`
            : `<span class="badge-masuk">0 Tabung</span>`;

        tbody.innerHTML += `
            <tr>
                <td>${index + 1}</td>
                <td><strong>${c.perusahaan}</strong></td>
                <td>${c.resto}</td>
                <td>${c.area}</td>
                <td>${c.telp}</td>
                <td>${badgePinjam}</td>
                <td><button class="btn-hapus" onclick="hapusCustomer(${c.id})">Hapus</button></td>
            </tr>
        `;
    });
}

function hapusCustomer(id) {
    if (confirm('Yakin ingin menghapus data customer ini?')) {
        dataCustomer = dataCustomer.filter(c => c.id !== id);
        simpanKeStorage();
        tampilkanCustomer();
        tampilkanNotif('🗑️ Customer dihapus.', '#dc2626');
    }
}

function isiDropdownCustomer() {
    const selectTukar = document.getElementById('tukarCustomer');
    const selectPinjam = document.getElementById('pinjamCustomer');

    selectTukar.innerHTML = '<option value="Umum / Eceran">Umum / Eceran</option>';
    selectPinjam.innerHTML = '<option value="">-- Pilih Customer / Resto --</option>';

    dataCustomer.forEach(c => {
        const label = `${c.perusahaan} - ${c.resto}`;
        const opt = `<option value="${label}">${c.resto} (${c.perusahaan}) [${c.area}]</option>`;
        selectTukar.innerHTML += opt;
        selectPinjam.innerHTML += opt;
    });
}

function toggleCustomerTukar() {
    const arah = document.getElementById('tukarArah').value;
    document.getElementById('wrapCustomerTukar').style.display = arah === 'pelanggan' ? 'block' : 'none';
}

// ================= FITUR MANAJEMEN TABUNG =================
function renderHalamanTabung() {
    const tbodyRingkasan = document.getElementById('tabelRingkasanTabung');
    const selectTukar = document.getElementById('tukarJenisTabung');
    const selectPinjam = document.getElementById('pinjamJenisTabung');

    tbodyRingkasan.innerHTML = '';
    selectTukar.innerHTML = '<option value="">-- Pilih Jenis Tabung --</option>';
    selectPinjam.innerHTML = '<option value="">-- Pilih Jenis Tabung --</option>';

    dataTabung.forEach(t => {
        const dipinjam = dataPinjamTabung
            .filter(p => p.status === 'Dipinjam' && p.jenisTabung.toLowerCase() === t.jenis.toLowerCase())
            .reduce((acc, p) => acc + Number(p.jumlah), 0);
        const totalAset = Number(t.isi) + Number(t.kosong) + dipinjam;

        tbodyRingkasan.innerHTML += `
            <tr>
                <td><strong>${t.jenis}</strong></td>
                <td><span class="badge-masuk">${t.isi} Tabung</span></td>
                <td><span class="badge-warning">${t.kosong} Tabung</span></td>
                <td><span class="badge-keluar">${dipinjam} Tabung</span></td>
                <td><strong>${totalAset} Tabung</strong></td>
                <td>
                    <button class="btn-edit" onclick="bukaModalEditTabung('${t.jenis}')">Edit Stok</button>
                </td>
            </tr>
        `;

        const opt = `<option value="${t.jenis}">${t.jenis} (Isi: ${t.isi} | Kosong: ${t.kosong})</option>`;
        selectTukar.innerHTML += opt;
        selectPinjam.innerHTML += opt;
    });

    isiDropdownCustomer();

    // Render tabel peminjaman tabung
    const tbodyPinjam = document.getElementById('tabelPinjamTabung');
    tbodyPinjam.innerHTML = '';

    if (dataPinjamTabung.length === 0) {
        tbodyPinjam.innerHTML = '<tr><td colspan="8" style="text-align:center;">Belum ada riwayat peminjaman tabung.</td></tr>';
    } else {
        dataPinjamTabung.forEach((p, i) => {
            const statusBadge = p.status === 'Dipinjam'
                ? '<span class="badge-warning">Dipinjam</span>'
                : '<span class="badge-masuk">Sudah Kembali</span>';

            const tombolAksi = p.status === 'Dipinjam'
                ? `<button class="btn-kembali" onclick="kembalikanTabung(${p.id})">✅ Kembalikan</button>`
                : '-';

            tbodyPinjam.innerHTML += `
                <tr>
                    <td>${i + 1}</td>
                    <td>${p.tanggal}</td>
                    <td><strong>${p.peminjam}</strong></td>
                    <td>${p.jenisTabung} (${p.kondisi === 'isi' ? 'Isi' : 'Kosong'})</td>
                    <td><strong>${p.jumlah}</strong></td>
                    <td>${p.keterangan}</td>
                    <td>${statusBadge}</td>
                    <td>${tombolAksi}</td>
                </tr>
            `;
        });
    }
}

function bukaModalEditTabung(jenis) {
    const tabung = dataTabung.find(t => t.jenis === jenis);
    if (!tabung) return;

    document.getElementById('editTabungJenis').value = tabung.jenis;
    document.getElementById('labelEditTabung').innerText = `Jenis Tabung: ${tabung.jenis}`;
    document.getElementById('editTabungIsi').value = tabung.isi;
    document.getElementById('editTabungKosong').value = tabung.kosong;
    document.getElementById('modalEditTabung').hidden = false;
}

function tutupModalTabung() {
    document.getElementById('modalEditTabung').hidden = true;
}

document.getElementById('formEditTabung').addEventListener('submit', function(e) {
    e.preventDefault();
    const jenis = document.getElementById('editTabungJenis').value;
    const tabung = dataTabung.find(t => t.jenis === jenis);
    if (!tabung) return;

    tabung.isi = parseInt(document.getElementById('editTabungIsi').value);
    tabung.kosong = parseInt(document.getElementById('editTabungKosong').value);

    simpanKeStorage();
    tutupModalTabung();
    renderHalamanTabung();
    tampilkanNotif('✏️ Stok tabung diperbarui!', '#0284c7');
});

// 1. BELI TABUNG BARU
document.getElementById('formBeliTabung').addEventListener('submit', function(e) {
    e.preventDefault();
    const jenis = document.getElementById('beliJenisTabung').value.trim();
    const kondisi = document.getElementById('beliKondisiTabung').value;
    const qty = parseInt(document.getElementById('beliQtyTabung').value);
    const ket = document.getElementById('beliKetTabung').value.trim() || 'Pembelian tabung baru';

    let tabung = dataTabung.find(t => t.jenis.toLowerCase() === jenis.toLowerCase());
    if (!tabung) {
        tabung = { jenis, isi: 0, kosong: 0 };
        dataTabung.push(tabung);
    }

    if (kondisi === 'isi') {
        tabung.isi += qty;
    } else {
        tabung.kosong += qty;
    }

    catatTransaksi('Supplier / Agen', `Tabung ${tabung.jenis}`, 'Beli Tabung', qty, `${kondisi === 'isi' ? 'Tabung Isi' : 'Tabung Kosong'} - ${ket}`);
    simpanKeStorage();
    this.reset();
    renderHalamanTabung();
    tampilkanNotif('🛒 Pembelian tabung baru dicatat!', '#0284c7');
});

// 2. TUKAR TABUNG (REFILL)
document.getElementById('formTukarTabung').addEventListener('submit', function(e) {
    e.preventDefault();
    const arah = document.getElementById('tukarArah').value;
    const customer = document.getElementById('tukarCustomer').value;
    const jenis = document.getElementById('tukarJenisTabung').value;
    const tipeRefill = document.getElementById('tukarTipeRefill').value;
    const qty = parseInt(document.getElementById('tukarQtyTabung').value);
    const ket = document.getElementById('tukarKetTabung').value.trim() || '-';

    const tabung = dataTabung.find(t => t.jenis === jenis);
    if (!tabung) return;

    if (arah === 'pelanggan') {
        if (qty > tabung.isi) {
            tampilkanNotif(`⚠️ Stok tabung isi tidak cukup! Tersedia: ${tabung.isi}`, '#dc2626');
            return;
        }
        tabung.isi -= qty;
        tabung.kosong += qty;
        catatTransaksi(customer, `Refill ${tabung.jenis} (${tipeRefill})`, 'Tukar Tabung', qty, `Isi keluar, Kosong masuk | ${ket}`);
    } else {
        if (qty > tabung.kosong) {
            tampilkanNotif(`⚠️ Stok tabung kosong tidak cukup! Tersedia: ${tabung.kosong}`, '#dc2626');
            return;
        }
        tabung.kosong -= qty;
        tabung.isi += qty;
        catatTransaksi('Agen / SPPBE', `Refill ${tabung.jenis}`, 'Refill Agen', qty, `Kosong keluar, Isi masuk | ${ket}`);
    }

    simpanKeStorage();
    this.reset();
    toggleCustomerTukar();
    renderHalamanTabung();
    tampilkanNotif('🔄 Penukaran tabung berhasil dicatat!', '#16a34a');
});

// 3. PINJAM TABUNG
document.getElementById('formPinjamTabung').addEventListener('submit', function(e) {
    e.preventDefault();
    const peminjam = document.getElementById('pinjamCustomer').value;
    const jenis = document.getElementById('pinjamJenisTabung').value;
    const kondisi = document.getElementById('pinjamKondisi').value;
    const qty = parseInt(document.getElementById('pinjamQty').value);
    const ket = document.getElementById('pinjamKet').value.trim() || '-';

    if (!peminjam) {
        tampilkanNotif('⚠️ Pilih Customer / Resto terlebih dahulu!', '#dc2626');
        return;
    }

    const tabung = dataTabung.find(t => t.jenis === jenis);
    if (!tabung) return;

    if (kondisi === 'isi') {
        if (qty > tabung.isi) {
            tampilkanNotif(`⚠️ Stok tabung isi kurang! Tersedia: ${tabung.isi}`, '#dc2626');
            return;
        }
        tabung.isi -= qty;
    } else {
        if (qty > tabung.kosong) {
            tampilkanNotif(`⚠️ Stok tabung kosong kurang! Tersedia: ${tabung.kosong}`, '#dc2626');
            return;
        }
        tabung.kosong -= qty;
    }

    const tanggal = new Date().toLocaleDateString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    dataPinjamTabung.unshift({
        id: Date.now(),
        tanggal,
        peminjam,
        jenisTabung: tabung.jenis,
        kondisi,
        jumlah: qty,
        keterangan: ket,
        status: 'Dipinjam'
    });

    catatTransaksi(peminjam, `Tabung ${tabung.jenis}`, 'Pinjam Tabung', qty, `Pinjam (${kondisi}) | ${ket}`);
    simpanKeStorage();
    this.reset();
    renderHalamanTabung();
    tampilkanNotif('🤝 Peminjaman tabung berhasil dicatat!', '#f59e0b');
});

function kembalikanTabung(idPinjam) {
    const pinjaman = dataPinjamTabung.find(p => p.id === idPinjam);
    if (!pinjaman || pinjaman.status !== 'Dipinjam') return;

    if (!confirm(`Konfirmasi pengembalian ${pinjaman.jumlah} tabung ${pinjaman.jenisTabung} dari ${pinjaman.peminjam}? (Masuk ke stok Tabung Kosong)`)) {
        return;
    }

    pinjaman.status = 'Sudah Kembali';

    let tabung = dataTabung.find(t => t.jenis.toLowerCase() === pinjaman.jenisTabung.toLowerCase());
    if (!tabung) {
        tabung = { jenis: pinjaman.jenisTabung, isi: 0, kosong: 0 };
        dataTabung.push(tabung);
    }
    tabung.kosong += Number(pinjaman.jumlah);

    catatTransaksi(pinjaman.peminjam, `Tabung ${pinjaman.jenisTabung}`, 'Kembali Tabung', pinjaman.jumlah, 'Tabung pinjaman dikembalikan (Kosong)');
    simpanKeStorage();
    renderHalamanTabung();
    tampilkanNotif('✅ Tabung dikembalikan ke stok kosong!', '#16a34a');
}

// ================= LAPORAN, EXCEL & EXPORT ZAHIR =================
function catatTransaksi(customer, namaBarang, jenis, jumlah, keterangan) {
    const tanggal = new Date().toLocaleDateString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    dataTransaksi.unshift({ tanggal, customer: customer || '-', nama: namaBarang, jenis, jumlah, keterangan });
}

function tampilkanLaporan() {
    const tbody = document.getElementById('tabelLaporan');
    tbody.innerHTML = '';

    if (dataTransaksi.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Belum ada riwayat transaksi.</td></tr>';
        return;
    }

    dataTransaksi.forEach((t, index) => {
        let badgeClass = 'badge-masuk';
        if (t.jenis === 'Keluar' || t.jenis === 'Pinjam Tabung') badgeClass = 'badge-keluar';
        if (t.jenis === 'Tukar Tabung') badgeClass = 'badge-warning';

        tbody.innerHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>${t.tanggal}</td>
                <td><strong>${t.customer || '-'}</strong></td>
                <td>${t.nama}</td>
                <td><span class="${badgeClass}">${t.jenis}</span></td>
                <td>${t.jumlah}</td>
                <td>${t.keterangan}</td>
            </tr>
        `;
    });
}

function eksporExcel(tipe) {
    if (typeof XLSX === 'undefined') {
        tampilkanNotif('⚠️ Pastikan perangkat terhubung internet untuk memuat fitur Excel!', '#dc2626');
        return;
    }

    const wb = XLSX.utils.book_new();
    let dataSheet = [];
    let namaSheet = '';
    let namaFile = '';
    let lebarKolom = [];

    if (tipe === 'barang') {
        if (dataBarang.length === 0) return tampilkanNotif('Data barang masih kosong!', '#dc2626');

        dataSheet.push(['LAPORAN DATA STOK BARANG - STOCKAPP']);
        dataSheet.push(['Tanggal Cetak:', new Date().toLocaleDateString('id-ID')]);
        dataSheet.push([]);
        dataSheet.push(['No', 'Nama Barang', 'Kategori', 'Stok', 'Harga Satuan (Rp)', 'Total Nilai Aset (Rp)']);

        let totalSemuaStok = 0;
        let totalSemuaAset = 0;

        dataBarang.forEach((b, i) => {
            const subtotal = Number(b.stok) * Number(b.harga);
            totalSemuaStok += Number(b.stok);
            totalSemuaAset += subtotal;
            dataSheet.push([i + 1, b.nama, b.kategori, Number(b.stok), Number(b.harga), subtotal]);
        });

        dataSheet.push([]);
        dataSheet.push(['', 'TOTAL KESELURUHAN', '', totalSemuaStok, '', totalSemuaAset]);

        namaSheet = 'Data Stok Barang';
        namaFile = 'Data_Stok_Barang.xlsx';
        lebarKolom = [{ wch: 6 }, { wch: 30 }, { wch: 20 }, { wch: 10 }, { wch: 20 }, { wch: 24 }];

    } else if (tipe === 'tabung') {
        dataSheet.push(['LAPORAN STOK & PEMINJAMAN TABUNG LPG - STOCKAPP']);
        dataSheet.push(['Tanggal Cetak:', new Date().toLocaleDateString('id-ID')]);
        dataSheet.push([]);
        dataSheet.push(['Jenis Tabung', 'Stok Isi', 'Stok Kosong', 'Sedang Dipinjam', 'Total Aset Tabung']);

        dataTabung.forEach(t => {
            const dipinjam = dataPinjamTabung
                .filter(p => p.status === 'Dipinjam' && p.jenisTabung.toLowerCase() === t.jenis.toLowerCase())
                .reduce((acc, p) => acc + Number(p.jumlah), 0);
            dataSheet.push([t.jenis, Number(t.isi), Number(t.kosong), dipinjam, Number(t.isi) + Number(t.kosong) + dipinjam]);
        });

        dataSheet.push([]);
        dataSheet.push(['DAFTAR PEMINJAMAN TABUNG CUSTOMER']);
        dataSheet.push(['No', 'Tanggal', 'Customer / Resto', 'Jenis Tabung', 'Jumlah', 'Status', 'Keterangan']);
        dataPinjamTabung.forEach((p, i) => {
            dataSheet.push([i + 1, p.tanggal, p.peminjam, p.jenisTabung, Number(p.jumlah), p.status, p.keterangan]);
        });

        namaSheet = 'Data Tabung';
        namaFile = 'Laporan_Stok_Tabung_LPG.xlsx';
        lebarKolom = [{ wch: 22 }, { wch: 20 }, { wch: 32 }, { wch: 20 }, { wch: 12 }, { wch: 18 }, { wch: 32 }];

    } else {
        if (dataTransaksi.length === 0) return tampilkanNotif('Laporan transaksi masih kosong!', '#dc2626');

        dataSheet.push(['LAPORAN RIWAYAT TRANSAKSI - STOCKAPP']);
        dataSheet.push(['Tanggal Cetak:', new Date().toLocaleDateString('id-ID')]);
        dataSheet.push([]);
        dataSheet.push(['No', 'Tanggal & Waktu', 'Customer / Tujuan', 'Nama Barang / Tabung', 'Jenis Transaksi', 'Jumlah', 'No. SJ / Keterangan']);

        dataTransaksi.forEach((t, i) => {
            dataSheet.push([i + 1, t.tanggal, t.customer || '-', t.nama, t.jenis, Number(t.jumlah), t.keterangan]);
        });

        namaSheet = 'Laporan Transaksi';
        namaFile = 'Laporan_Transaksi_Gas.xlsx';
        lebarKolom = [{ wch: 6 }, { wch: 20 }, { wch: 32 }, { wch: 26 }, { wch: 18 }, { wch: 10 }, { wch: 34 }];
    }

    const ws = XLSX.utils.aoa_to_sheet(dataSheet);
    ws['!cols'] = lebarKolom;
    XLSX.utils.book_append_sheet(wb, ws, namaSheet);
    XLSX.writeFile(wb, namaFile);
    tampilkanNotif('📊 File Excel (.xlsx) berhasil diunduh!', '#16a34a');
}

// EXPORT CSV SIAP IMPORT KE ZAHIR ACCOUNTING
function eksporZahir(jenisExport) {
    let csvRows = [];
    let filename = '';

    if (jenisExport === 'customer') {
        if (dataCustomer.length === 0) return tampilkanNotif('Data customer masih kosong!', '#dc2626');
        csvRows.push(['Kode Customer', 'Nama Customer', 'Nama Outlet / Resto', 'Kota / Area', 'Telepon', 'Alamat']);
        dataCustomer.forEach((c, i) => {
            const kode = 'CUST-' + String(i + 1).padStart(4, '0');
            csvRows.push([
                kode,
                `"${c.perusahaan}"`,
                `"${c.resto}"`,
                `"${c.area}"`,
                `"${c.telp}"`,
                `"${c.alamat}"`
            ]);
        });
        filename = 'Zahir_Master_Customer.csv';
    } else {
        if (dataTransaksi.length === 0) return tampilkanNotif('Data transaksi masih kosong!', '#dc2626');
        csvRows.push(['Tanggal', 'Nama Customer', 'Nama Barang', 'Jenis Transaksi', 'Qty', 'Keterangan / No SJ']);
        dataTransaksi.forEach(t => {
            csvRows.push([
                `"${t.tanggal}"`,
                `"${t.customer || 'Umum'}"`,
                `"${t.nama}"`,
                `"${t.jenis}"`,
                t.jumlah,
                `"${t.keterangan}"`
            ]);
        });
        filename = 'Zahir_Import_Transaksi.csv';
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    tampilkanNotif(`📥 File ${filename} siap diimpor ke Zahir!`, '#7c3aed');
}

// Jalankan pengecekan login saat halaman dibuka
cekStatusLogin();
// ================= IMPORT CUSTOMER DARI EXCEL =================
function prosesImportCustomer(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (typeof XLSX === 'undefined') {
        tampilkanNotif('⚠️ Pastikan perangkat terhubung internet untuk memuat fitur Excel!', '#dc2626');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });

            // Cari sheet bernama 'cust' (sesuai LAPORAN GAS 2026.xlsx) atau pakai sheet pertama
            const namaSheet = workbook.SheetNames.find(s => s.toLowerCase().includes('cust')) || workbook.SheetNames[0];
            const rows = XLSX.utils.sheet_to_json(workbook.Sheets[namaSheet], { header: 1 });

            let jumlahMasuk = 0;

            rows.forEach((row) => {
                if (!row || row.length < 3) return;
                const noUrut = row[0];
                const perusahaan = String(row[1] || '').trim();
                const resto = String(row[2] || '').trim();

                // Lewati baris header / judul / total
                if (!perusahaan || !resto) return;
                if (isNaN(Number(noUrut))) return;

                // Cek apakah sudah ada agar tidak dobel
                const sudahAda = dataCustomer.some(
                    c => c.perusahaan.toLowerCase() === perusahaan.toLowerCase() &&
                         c.resto.toLowerCase() === resto.toLowerCase()
                );

                if (!sudahAda) {
                    dataCustomer.push({
                        id: Date.now() + Math.floor(Math.random() * 100000),
                        perusahaan: perusahaan,
                        resto: resto,
                        area: 'Jakarta',
                        telp: '-',
                        alamat: '-'
                    });
                    jumlahMasuk++;
                }
            });

            simpanKeStorage();
            tampilkanCustomer();
            event.target.value = ''; // Reset input file
            tampilkanNotif(`✅ Berhasil import ${jumlahMasuk} Customer & Resto baru!`, '#16a34a');
        } catch (err) {
            tampilkanNotif('❌ Gagal membaca file Excel. Pastikan format sesuai!', '#dc2626');
        }
    };
    reader.readAsArrayBuffer(file);
}
