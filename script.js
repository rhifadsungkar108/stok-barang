// ================= PENGATURAN AKUN ADMIN =================
// Ganti username & password di bawah ini sesuai keinginanmu:
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin123';

let dataBarang = JSON.parse(localStorage.getItem('stockapp_barang')) || [];
let dataTransaksi = JSON.parse(localStorage.getItem('stockapp_transaksi')) || [];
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
    if (idHalaman === 'laporan') tampilkanLaporan();
}

// ================= DASHBOARD & GRAFIK =================
function updateDashboard() {
    const totalJenis = dataBarang.length;
    const totalStok = dataBarang.reduce((acc, item) => acc + Number(item.stok), 0);
    const totalAset = dataBarang.reduce((acc, item) => acc + (Number(item.stok) * Number(item.harga)), 0);
    const totalMasuk = dataTransaksi.filter(t => t.jenis === 'Masuk').reduce((acc, t) => acc + Number(t.jumlah), 0);
    const totalKeluar = dataTransaksi.filter(t => t.jenis === 'Keluar').reduce((acc, t) => acc + Number(t.jumlah), 0);

    document.getElementById('totalBarang').innerText = totalJenis;
    document.getElementById('totalStok').innerText = totalStok;
    document.getElementById('totalAset').innerText = 'Rp ' + totalAset.toLocaleString('id-ID');
    document.getElementById('jumlahMasuk').innerText = totalMasuk;
    document.getElementById('jumlahKeluar').innerText = totalKeluar;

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
    if (stokAwal > 0) catatTransaksi(nama, 'Masuk', stokAwal, 'Stok awal barang baru');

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
        catatTransaksi(barang.nama, jenis, selisih, 'Penyesuaian stok (Edit data)');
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
    catatTransaksi(barang.nama, 'Masuk', qty, ket);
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
    catatTransaksi(barang.nama, 'Keluar', qty, ket);
    simpanKeStorage();
    this.reset();
    tampilkanNotif('📤 Barang keluar dicatat!', '#0284c7');
    bukaHalaman('dashboard');
});

// ================= LAPORAN & EXPORT EXCEL =================
function catatTransaksi(namaBarang, jenis, jumlah, keterangan) {
    const tanggal = new Date().toLocaleDateString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    dataTransaksi.unshift({ tanggal, nama: namaBarang, jenis, jumlah, keterangan });
}

function tampilkanLaporan() {
    const tbody = document.getElementById('tabelLaporan');
    tbody.innerHTML = '';

    if (dataTransaksi.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Belum ada riwayat transaksi.</td></tr>';
        return;
    }

    dataTransaksi.forEach((t, index) => {
        const badgeClass = t.jenis === 'Masuk' ? 'badge-masuk' : 'badge-keluar';
        tbody.innerHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>${t.tanggal}</td>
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
        tampilkanNotif('⚠️ Pastikan laptop terhubung internet untuk memuat fitur Excel!', '#dc2626');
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

            dataSheet.push([
                i + 1,
                b.nama,
                b.kategori,
                Number(b.stok),
                Number(b.harga),
                subtotal
            ]);
        });

        dataSheet.push([]);
        dataSheet.push(['', 'TOTAL KESELURUHAN', '', totalSemuaStok, '', totalSemuaAset]);

        namaSheet = 'Data Stok Barang';
        namaFile = 'Data_Stok_Barang_Rapi.xlsx';
        lebarKolom = [{ wch: 6 }, { wch: 30 }, { wch: 20 }, { wch: 10 }, { wch: 20 }, { wch: 24 }];

    } else {
        if (dataTransaksi.length === 0) return tampilkanNotif('Laporan transaksi masih kosong!', '#dc2626');

        dataSheet.push(['LAPORAN RIWAYAT TRANSAKSI - STOCKAPP']);
        dataSheet.push(['Tanggal Cetak:', new Date().toLocaleDateString('id-ID')]);
        dataSheet.push([]);
        dataSheet.push(['No', 'Tanggal & Waktu', 'Nama Barang', 'Jenis Transaksi', 'Jumlah', 'Keterangan']);

        dataTransaksi.forEach((t, i) => {
            dataSheet.push([
                i + 1,
                t.tanggal,
                t.nama,
                t.jenis,
                Number(t.jumlah),
                t.keterangan
            ]);
        });

        namaSheet = 'Laporan Transaksi';
        namaFile = 'Laporan_Transaksi_Rapi.xlsx';
        lebarKolom = [{ wch: 6 }, { wch: 22 }, { wch: 28 }, { wch: 18 }, { wch: 12 }, { wch: 32 }];
    }

    const ws = XLSX.utils.aoa_to_sheet(dataSheet);
    ws['!cols'] = lebarKolom;

    XLSX.utils.book_append_sheet(wb, ws, namaSheet);
    XLSX.writeFile(wb, namaFile);
    tampilkanNotif('📊 File Excel (.xlsx) rapi berhasil diunduh!', '#16a34a');
}

// Jalankan pengecekan login saat halaman dibuka
cekStatusLogin();