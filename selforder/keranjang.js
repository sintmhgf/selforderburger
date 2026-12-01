const MAKS_LAYER = 8; // lebih dari ini, ukuran bahan di preview mengecil otomatis

const $ = id => document.getElementById(id);
const rupiah = n => 'Rp. ' + n.toLocaleString('id-ID');
const hitungTotal = items => items.reduce((jumlah, b) => jumlah + b.harga, 0);
const totalKeranjang = () => keranjang.reduce((t, k) => t + k.total * k.jumlah, 0);

const stack = $('stack');
const dialog = $('dialog-keranjang');
const toastEl = $('toast');

let burger = [];    // bahan yang sedang disusun di preview
let keranjang = []; // { bahan: [...], total: harga 1 burger, jumlah: 1 }

/* ---------- Gambar satu bahan (dipakai di preview) ---------- */
function buatLayer(bahan, i) {
    const img = document.createElement('img');
    img.src = bahan.img;
    img.alt = bahan.nama;
    img.className = 'layer';
    img.style.zIndex = i + 1; // makin akhir diklik, makin di depan
    img.style.setProperty('--rasio', bahan.rasio);
    return img;
}

/* ---------- Preview ---------- */
function renderPreview(animasi) {
    stack.innerHTML = '';
    burger.forEach((bahan, i) => {
        const img = buatLayer(bahan, i);
        img.title = 'Klik untuk menghapus ' + bahan.nama;
        img.dataset.index = i;
        if (animasi && i === burger.length - 1) img.classList.add('baru');
        stack.appendChild(img);
    });
    stack.style.setProperty('--skala', Math.min(1, MAKS_LAYER / Math.max(burger.length, 1)));
    $('total').textContent = rupiah(hitungTotal(burger));
}

// klik bahan di menu -> muncul di preview
document.querySelector('.menu').addEventListener('click', e => {
    const tombol = e.target.closest('.menu-item');
    if (!tombol) return;
    const gambar = tombol.querySelector('img');
    burger.push({
        nama: tombol.querySelector('h4').textContent,
        harga: Number(tombol.dataset.harga),
        img: gambar.getAttribute('src'),
        rasio: gambar.naturalWidth ? gambar.naturalHeight / gambar.naturalWidth : 0.5 // tinggi : lebar
    });
    renderPreview(true);
});

// klik bahan di preview -> bahan dihapus
stack.addEventListener('click', e => {
    const layer = e.target.closest('.layer');
    if (!layer) return;
    burger.splice(Number(layer.dataset.index), 1);
    renderPreview(false);
});

$('btn-reset').addEventListener('click', () => {
    burger = [];
    renderPreview(false);
});

/* ---------- Keranjang ---------- */
function renderKeranjang() {
    $('jumlah-keranjang').textContent = keranjang.reduce((t, k) => t + k.jumlah, 0);
    $('total-keranjang').textContent = rupiah(totalKeranjang());

    const daftar = $('daftar-keranjang');
    daftar.innerHTML = keranjang.length ? '' : '<p class="kosong">Keranjang masih kosong.</p>';

    keranjang.forEach((k, i) => {
        const item = document.createElement('div');
        item.className = 'item-keranjang';

        const info = document.createElement('div');
        info.className = 'info';
        info.innerHTML = `
            <div class="info-atas"><strong>Burger Racikanku</strong><b>${rupiah(k.total * k.jumlah)}</b></div>
            <small>${k.bahan.map(b => b.nama).join(', ')}</small>
            <small>${rupiah(k.total)} per burger</small>
            <div class="qty">
                <button type="button" data-aksi="kurang" data-index="${i}" aria-label="Kurangi">−</button>
                <span>${k.jumlah}</span>
                <button type="button" data-aksi="tambah" data-index="${i}" aria-label="Tambah">+</button>
                <button type="button" class="hapus" data-aksi="hapus" data-index="${i}">Hapus</button>
            </div>`;

        item.append(info);
        daftar.appendChild(item);
    });
}

$('btn-tambah').addEventListener('click', () => {
    if (burger.length === 0) {
        tampilToast('Pilih bahan dulu, klik menu di atas.');
        return;
    }
    keranjang.push({ bahan: [...burger], total: hitungTotal(burger), jumlah: 1 });
    burger = [];
    renderPreview(false);
    renderKeranjang();
    tampilToast('Burger masuk ke keranjang.');
});

// tombol − / + / Hapus di tiap burger
$('daftar-keranjang').addEventListener('click', e => {
    const tombol = e.target.closest('[data-aksi]');
    if (!tombol) return;
    const i = Number(tombol.dataset.index);
    const aksi = tombol.dataset.aksi;
    if (aksi === 'tambah') keranjang[i].jumlah++;
    if (aksi === 'kurang' && keranjang[i].jumlah > 1) keranjang[i].jumlah--;
    if (aksi === 'hapus') keranjang.splice(i, 1);
    renderKeranjang();
});

$('btn-keranjang').addEventListener('click', () => {
    pesanForm('');
    dialog.showModal();
});
$('btn-tutup').addEventListener('click', () => dialog.close());
$('btn-racik-lagi').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); }); // klik area gelap = tutup

/* ---------- Form pemesan ---------- */
function pesanForm(teks, sukses) {
    const el = $('pesan-form');
    el.textContent = teks;
    el.classList.toggle('sukses', !!sukses);
}

// nomor meja hanya perlu kalau makan di tempat
$('cara-makan').addEventListener('change', () => {
    $('grup-meja').hidden = $('cara-makan').value !== 'Makan di tempat';
});

function kirimPesanan() {
    const nama = $('nama').value.trim();
    const caraMakan = $('cara-makan').value;
    const meja = $('meja').value.trim();

    if (keranjang.length === 0) return pesanForm('Keranjang masih kosong, racik burger dulu.');
    if (!nama) { $('nama').focus(); return pesanForm('Isi nama pemesan dulu, ya.'); }
    if (caraMakan === 'Makan di tempat' && !meja) { $('meja').focus(); return pesanForm('Isi nomor meja dulu, ya.'); }

    const pesanan = {
        nama,
        caraMakan,
        meja: caraMakan === 'Makan di tempat' ? meja : null,
        catatan: $('catatan').value.trim(),
        burger: keranjang,
        total: totalKeranjang()
    };
    console.log(pesanan); // TODO: kirim ke server / kasir di sini

    keranjang = [];
    renderKeranjang();
    $('form-pesanan').reset();
    $('grup-meja').hidden = false;
    pesanForm('Pesanan atas nama ' + nama + ' sudah dikirim. Mohon ditunggu ya.', true);
}

$('btn-pesan').addEventListener('click', kirimPesanan);
$('form-pesanan').addEventListener('submit', e => e.preventDefault());

/* ---------- Notifikasi ---------- */
function tampilToast(teks) {
    toastEl.textContent = teks;
    toastEl.classList.add('show');
    clearTimeout(tampilToast.timer);
    tampilToast.timer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

renderPreview(false);
renderKeranjang();
function kirimPesanan() {
    const nama = $('nama').value.trim();
    const caraMakan = $('cara-makan').value;
    const meja = $('meja').value.trim();

    if (keranjang.length === 0) return pesanForm('Keranjang masih kosong, racik burger dulu.');
    if (!nama) { $('nama').focus(); return pesanForm('Isi nama pemesan dulu, ya.'); }
    if (caraMakan === 'Makan di tempat' && !meja) { $('meja').focus(); return pesanForm('Isi nomor meja dulu, ya.'); }

    const pesanan = {
        id: Math.floor(100 + Math.random() * 900),
        waktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        nama,
        caraMakan,
        meja: caraMakan === 'Makan di tempat' ? meja : null,
        catatan: $('catatan').value.trim(),
        burger: keranjang,
        total: totalKeranjang(),
        status: 'Baru'
    };

    // Wajib ada agar masuk ke halaman karyawan:
    const daftarLama = JSON.parse(localStorage.getItem('burgerku_pesanan') || '[]');
    daftarLama.unshift(pesanan);
    localStorage.setItem('burgerku_pesanan', JSON.stringify(daftarLama));

    keranjang = [];
    renderKeranjang();
    $('form-pesanan').reset();
    $('grup-meja').hidden = false;
    pesanForm('Pesanan atas nama ' + nama + ' sudah dikirim. Mohon ditunggu ya.', true);
}