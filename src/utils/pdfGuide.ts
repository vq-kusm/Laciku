import { jsPDF } from 'jspdf';
import { StoreProfile } from '../types/pos';

export function downloadUserGuidePdf(storeProfile: StoreProfile): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 18;
  const maxTextWidth = pageWidth - marginX * 2;
  let y = 20;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 20) {
      doc.addPage();
      y = 20;
    }
  };

  const addHeaderBanner = (title: string, subtitle: string) => {
    doc.setFillColor(15, 23, 42); // Slate 900
    doc.rect(0, 0, pageWidth, 34, 'F');
    doc.setFillColor(245, 158, 11); // Amber 500
    doc.rect(0, 34, pageWidth, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(title, marginX, 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(203, 213, 225);
    doc.text(subtitle, marginX, 24);

    doc.setTextColor(15, 23, 42);
    y = 46;
  };

  const addSectionTitle = (text: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(180, 83, 9); // Amber 700
    doc.text(text, marginX, y);
    y += 2.5;
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 6;
    doc.setTextColor(15, 23, 42);
  };

  const addSubTitle = (text: string) => {
    ensureSpace(10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(text, marginX, y);
    y += 5.5;
  };

  const addParagraph = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, maxTextWidth) as string[];
    ensureSpace(lines.length * 4.8 + 3);
    doc.text(lines, marginX, y);
    y += lines.length * 4.8 + 3;
  };

  const addBullet = (lead: string, body: string) => {
    doc.setFontSize(9.5);
    const combined = `${lead}: ${body}`;
    const lines = doc.splitTextToSize(combined, maxTextWidth - 6) as string[];
    ensureSpace(lines.length * 4.8 + 2);

    doc.setFillColor(217, 119, 6);
    doc.circle(marginX + 1.8, y - 1.2, 0.9, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(lines, marginX + 6, y);
    y += lines.length * 4.8 + 2;
  };

  // PAGE 1: Ringkasan, Akun Login & Cara Install PWA
  addHeaderBanner(
    `PANDUAN PENGGUNAAN — ${storeProfile.name.toUpperCase()}`,
    'Laciku POS & Retail · Sistem Kasir & Inventaris Multi-Satuan (Versi PWA)'
  );

  addSectionTitle('1. Pengenalan Sistem & Pembagian Akses');
  addParagraph(
    `Aplikasi ${storeProfile.name} dirancang khusus untuk operasional toko bangunan yang menjual barang secara eceran maupun grosir (Dus/Sak/Roll hingga Ons/Kg/Meter). Sistem menerapkan standar metrik Indonesia (1 Ons = 100 Gram, 10 Ons = 1 Kg) dan memisahkan tampilan sesuai peran pengguna:`
  );
  addBullet(
    'Peran Owner (Pemilik Toko)',
    'Memiliki akses penuh: Dashboard omzet & laba harian, Kasir (POS), Manajemen Inventaris & Harga Modal/HPP, Export/Import Excel (.xlsx), Backup/Restore JSON, Stok Masuk & Supplier, Riwayat Transaksi + Retur Barang, Laporan Keuangan, serta Pengaturan Profil Toko & Akun Pengguna.'
  );
  addBullet(
    'Peran Kasir',
    'Fokus di meja pelayanan agar cepat dan aman: Kasir (POS), Cek Stok & Harga Jual Barang (tanpa melihat Harga Modal/HPP dan tanpa akses ubah/hapus stok), Kalkulator Konversi Satuan, serta Riwayat Transaksi untuk cetak ulang struk (retur barang hanya oleh Owner).'
  );

  addSectionTitle('2. Akun Masuk Bawaan (Default)');
  addParagraph(
    'Saat pertama kali menggunakan aplikasi, tersedia dua akun bawaan yang bisa langsung dipakai untuk masuk:'
  );
  addBullet('Akun Owner', 'Username: owner  |  PIN Bawaan: 123456');
  addBullet('Akun Kasir', 'Username: kasir  |  PIN Bawaan: 112233');
  addParagraph(
    'Penting: Demi keamanan toko, Owner sangat disarankan segera mengganti PIN bawaan melalui menu Pengaturan Profil Toko & Akun -> tab Kelola Akun Pengguna.'
  );

  addSectionTitle('3. Cara Install sebagai Aplikasi (PWA) di HP & Laptop');
  addBullet(
    'Android / Chrome / Edge Desktop',
    'Klik tombol "Install Aplikasi" yang muncul di sidebar aplikasi (atau ikon Install di bilah alamat browser Chrome/Edge), lalu konfirmasi Install. Aplikasi akan muncul di layar utama / desktop dan tetap dapat dibuka walau internet terputus.'
  );
  addBullet(
    'iPhone / iPad (Safari)',
    'Buka aplikasi di Safari -> ketuk ikon Bagikan (Share) -> pilih "Tambahkan ke Layar Utama" (Add to Home Screen) -> ketuk Tambah.'
  );

  // PAGE 2: Panduan Operasional Kasir
  doc.addPage();
  y = 20;
  addSectionTitle('4. Panduan Operasional Kasir (POS)');

  addSubTitle('A. Melayani Penjualan di Menu Kasir (POS)');
  addBullet(
    'Cari & Pilih Barang',
    'Gunakan kotak pencarian (nama barang atau SKU) atau filter kategori (Berat, Panjang, Satuan/Volume). Klik kartu produk untuk menambahkan ke keranjang.'
  );
  addBullet(
    'Pilih / Ganti Satuan Jual',
    'Jika barang memiliki banyak satuan (misalnya Dus, Kg, Ons, atau Roll, Meter), pilih satuan yang dibeli pelanggan. Di dalam keranjang Anda tetap bisa mengganti satuan lewat dropdown, dan harga serta pemotongan stok dasar otomatis menyesuaikan.'
  );
  addBullet(
    'Jumlah Desimal & Diskon Item',
    'Kolom jumlah mendukung angka desimal (contoh: 1.5 meter kabel atau 2.5 kg paku). Anda juga bisa memberi diskon per item dalam nominal Rupiah (Rp) atau Persentase (%).'
  );
  addBullet(
    'Validasi Stok Real-Time',
    'Sistem menghitung gabungan kebutuhan satuan dasar per barang. Jika total permintaan melebihi stok tersedia, tombol pembayaran otomatis dikunci agar stok tidak minus.'
  );
  addBullet(
    'Pembayaran, Kasbon & Kirim Nota WhatsApp',
    'Klik "Proses Pembayaran", pilih Tunai (tersedia tombol cepat Uang Pas hingga Rp 500.000 beserta hitung kembalian otomatis), Transfer Bank, QRIS, atau Kasbon / Tempo (dengan opsi DP, tanggal jatuh tempo, dan nomor WhatsApp pelanggan). Setelah selesai, struk dapat dicetak atau langsung dikirim ke WhatsApp pelanggan lewat tombol "Kirim WA" maupun "Salin".'
  );

  addSubTitle('B. Catatan Kasbon / Tempo Pelanggan');
  addParagraph(
    'Menu "Kasbon & Piutang" merangkum seluruh nota tempo yang belum lunas beserta indikator jatuh tempo. Kasir dan Owner dapat mencatat pembayaran cicilan atau pelunasan (Tunai/Transfer/QRIS) dan mengirim pesan pengingat tagihan langsung ke WhatsApp pelanggan.'
  );

  addSubTitle('C. Tutup Kas / Rekap Shift Laci');
  addParagraph(
    'Gunakan menu "Tutup Kas Laci" saat membuka laci kasir untuk mengisi Modal Awal Laci. Sistem otomatis menghitung penjualan tunai, cicilan kasbon tunai, retur tunai, dan ringkasan non-tunai (Transfer/QRIS). Saat pergantian shift atau tutup toko, masukkan jumlah uang fisik di laci untuk melihat status kecocokan kas (Cocok, Kurang, atau Lebih) secara transparan.'
  );

  addSubTitle('D. Cek Stok, Harga & Kalkulator Konversi (Mode Kasir)');
  addParagraph(
    'Kasir dapat membuka menu "Cek Stok & Harga" untuk melihat ketersediaan barang, harga eceran terkecil, harga grosir terbesar, serta menggunakan Kalkulator Konversi Satuan (Ton/Kuintal/Kg/Ons/Gram dan Roll/Batang/Meter/Cm) saat pelanggan menanyakan hitungan ukuran.'
  );

  // PAGE 3: Panduan Pemilik (Owner)
  doc.addPage();
  y = 20;
  addSectionTitle('5. Panduan Khusus Pemilik Toko (Owner)');

  addSubTitle('A. Inventaris & Harga Bertingkat (Multi-Satuan)');
  addBullet(
    'Konsep Satuan Dasar',
    'Setiap barang menyimpan stok dalam satuan dasar terkecil (gram untuk Berat, cm untuk Panjang, pcs/kg untuk Satuan/Volume) agar tidak terjadi selisih pembulatan saat jual eceran maupun grosir.'
  );
  addBullet(
    'Harga Modal & Harga Jual per Satuan',
    'Di menu Inventaris -> Tambah/Edit Produk, atur Harga Modal (HPP) dan Harga Jual untuk tiap tingkatan satuan (misal eceran per Ons margin lebih tinggi dibanding per Dus). Margin keuntungan (%) otomatis dihitung.'
  );
  addBullet(
    'Notifikasi Stok Menipis',
    'Dashboard menampilkan jumlah item yang stoknya <= Batas Minimum pada lencana merah di sidebar. Klik "Restock Sekarang" pada panel peringatan untuk langsung mengisi stok masuk barang tersebut.'
  );

  addSubTitle('B. Stok Masuk & Database Supplier');
  addParagraph(
    'Gunakan menu "Stok Masuk & Supplier" setiap kali kulakan datang dari supplier. Pilih supplier, isi nomor surat jalan/nota, pilih barang beserta satuan masuk (misal 5 Dus = +50.000 gram), dan centang Update HPP bila harga kulakan terbaru berubah.'
  );

  addSubTitle('C. Retur Barang & Laporan Keuangan');
  addBullet(
    'Retur Barang (Menu Riwayat & Retur)',
    'Pilih transaksi lalu klik "Retur", masukkan jumlah barang yang dikembalikan dan alasannya (misal sisa proyek atau salah ukuran). Stok otomatis bertambah kembali ke inventaris dan laporan omzet/laba otomatis menyesuaikan.'
  );
  addBullet(
    'Laporan Keuangan',
    'Saring periode (Hari Ini, 7 Hari Terakhir, Bulan Ini, Semua Waktu) untuk melihat Total Omzet Bersih, Total HPP, Laba Kotor, Nilai Retur, rincian Metode Pembayaran (termasuk Kasbon / Tempo), dan 10 Barang Terlaris. Klik "Export Laporan (.xlsx)" untuk mengunduh laporan Excel lengkap.'
  );

  // PAGE 4: Excel, Backup JSON & Profil Toko
  doc.addPage();
  y = 20;
  addSectionTitle('6. Excel (.xlsx), Profil Toko & Keamanan Data');

  addSubTitle('A. Impor & Ekspor Excel (.xlsx)');
  addBullet(
    'Template & Import Excel',
    'Untuk memasukkan banyak barang sekaligus dari komputer, klik "Template Excel" di menu Inventaris, isi daftar produk dan rincian satuannya di Microsoft Excel atau Google Sheets, lalu unggah kembali lewat tombol "Import Excel".'
  );
  addBullet(
    'Export Excel',
    'Unduh seluruh katalog stok beserta rincian harga dan konversi satuannya kapan saja dalam format .xlsx.'
  );

  addSubTitle('B. Pengaturan Profil Toko & Akun');
  addParagraph(
    'Klik "Profil Toko & Akun" di sidebar (khusus Owner) untuk mengubah Nama Toko Bangunan, slogan, alamat, nomor telepon, catatan bawah struk cetak, serta menambah atau mengubah PIN akun kasir.'
  );

  addSubTitle('C. Penting: Backup Data Berkala (JSON)');
  addParagraph(
    'Selama menggunakan penyimpanan lokal browser (offline/PWA), seluruh data tersimpan otomatis di perangkat tersebut. Biasakan mengklik "Backup JSON" di menu Inventaris setiap minggu atau sebelum berpindah perangkat/membersihkan browser. Jika suatu saat butuh memulihkan data, cukup unggah file backup tersebut melalui tombol "Restore JSON".'
  );

  // Add page numbers on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${storeProfile.name} · Panduan Pengguna Laciku POS & Retail`,
      marginX,
      pageHeight - 10
    );
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 10,
      { align: 'right' }
    );
  }

  const safeSlug = storeProfile.name
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  doc.save(`Panduan_Penggunaan_${safeSlug || 'Laciku'}.pdf`);
}
