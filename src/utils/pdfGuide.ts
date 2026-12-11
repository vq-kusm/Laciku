import { jsPDF } from 'jspdf';
import { StoreProfile } from '../types/pos';

type Rgb = [number, number, number];

async function loadLacikuLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch('./pwa-192x192.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadUserGuidePdf(
  _storeProfile?: StoreProfile
): Promise<void> {
  const logoDataUrl = await loadLacikuLogoDataUrl();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const maxTextWidth = pageWidth - marginX * 2;
  let y = 20;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const drawFallbackDrawerIcon = (x: number, iy: number, size: number) => {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, iy, size, size, 2.5, 2.5, 'F');
    const pad = size * 0.18;
    const inner = size - pad * 2;
    // Ascending amber bars
    doc.setFillColor(245, 158, 11);
    doc.rect(x + pad + inner * 0.15, iy + pad + inner * 0.35, inner * 0.18, inner * 0.25, 'F');
    doc.rect(x + pad + inner * 0.41, iy + pad + inner * 0.2, inner * 0.18, inner * 0.4, 'F');
    doc.rect(x + pad + inner * 0.67, iy + pad + inner * 0.05, inner * 0.18, inner * 0.55, 'F');
    // Navy drawer base
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(x + pad, iy + pad + inner * 0.64, inner, inner * 0.32, 0.8, 0.8, 'F');
  };

  const addHeaderBanner = (title: string, subtitle: string) => {
    doc.setFillColor(15, 23, 42); // Slate 900
    doc.rect(0, 0, pageWidth, 34, 'F');
    doc.setFillColor(245, 158, 11); // Amber 500
    doc.rect(0, 34, pageWidth, 2, 'F');

    // Logo badge on left
    if (logoDataUrl) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(marginX, 7, 20, 20, 3, 3, 'F');
      doc.addImage(logoDataUrl, 'PNG', marginX + 1.5, 8.5, 17, 17);
    } else {
      drawFallbackDrawerIcon(marginX, 7, 20);
    }

    const textStartX = marginX + 25;
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(title, textStartX, 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(203, 213, 225);
    doc.text(subtitle, textStartX, 24);

    doc.setTextColor(15, 23, 42);
    y = 44;
  };

  const addSectionTitle = (text: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(180, 83, 9); // Amber 700
    doc.text(text, marginX, y);
    y += 2.2;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 5.5;
    doc.setTextColor(15, 23, 42);
  };

  const addSubTitle = (text: string) => {
    ensureSpace(9);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(text, marginX, y);
    y += 4.8;
  };

  const addParagraph = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, maxTextWidth) as string[];
    ensureSpace(lines.length * 4.4 + 2.5);
    doc.text(lines, marginX, y);
    y += lines.length * 4.4 + 2.5;
  };

  const addBullet = (lead: string, body: string) => {
    doc.setFontSize(9);
    const combined = `${lead}: ${body}`;
    const lines = doc.splitTextToSize(combined, maxTextWidth - 5.5) as string[];
    ensureSpace(lines.length * 4.4 + 2);

    doc.setFillColor(217, 119, 6);
    doc.circle(marginX + 1.6, y - 1.1, 0.85, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(lines, marginX + 5.5, y);
    y += lines.length * 4.4 + 2;
  };

  const drawArrowRight = (x1: number, ay: number, x2: number) => {
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.5);
    doc.line(x1, ay, x2 - 1.8, ay);
    doc.setFillColor(148, 163, 184);
    doc.triangle(x2, ay, x2 - 2.3, ay - 1.4, x2 - 2.3, ay + 1.4, 'F');
  };

  const drawUiButton = (
    x: number,
    by: number,
    w: number,
    h: number,
    label: string,
    bg: Rgb,
    fg: Rgb,
    border?: Rgb
  ) => {
    doc.setFillColor(bg[0], bg[1], bg[2]);
    if (border) {
      doc.setDrawColor(border[0], border[1], border[2]);
      doc.setLineWidth(0.35);
      doc.roundedRect(x, by, w, h, 1.8, 1.8, 'FD');
    } else {
      doc.roundedRect(x, by, w, h, 1.8, 1.8, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(fg[0], fg[1], fg[2]);
    doc.text(label, x + w / 2, by + h / 2 + 1.1, { align: 'center' });
  };

  const drawStepCard = (
    x: number,
    cy: number,
    w: number,
    h: number,
    stepNo: string,
    title: string,
    desc: string,
    accent: Rgb
  ) => {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, cy, w, h, 2, 2, 'FD');

    // Step badge
    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.roundedRect(x + 2.5, cy + 2.5, 6.5, 5, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(stepNo, x + 5.75, cy + 5.9, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(title, x + 10.5, cy + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(71, 85, 105);
    const lines = doc.splitTextToSize(desc, w - 5) as string[];
    doc.text(lines, x + 2.5, cy + 11.2);
  };

  // =========================================================================
  // PAGE 1: Pengenalan, Kartu Peran, Akun Login & Cara Install PWA
  // =========================================================================
  addHeaderBanner(
    'PANDUAN PENGGUNAAN — LACIKU',
    'Laciku POS & Retail · Aplikasi Kasir & Inventaris Multi-Satuan (Versi PWA)'
  );

  addSectionTitle('1. Pengenalan Sistem & Pembagian Akses');
  addParagraph(
    'Aplikasi Laciku dirancang untuk operasional berbagai jenis usaha retail maupun toko bangunan yang menjual barang secara eceran maupun grosir (Dus/Sak/Roll hingga Ons/Kg/Meter/Pcs). Sistem menerapkan standar metrik Indonesia (1 Ons = 100 Gram, 10 Ons = 1 Kg) dan memisahkan tampilan sesuai peran pengguna:'
  );

  // Visual 1: Owner vs Kasir Role Comparison Cards
  ensureSpace(44);
  const roleCardW = (maxTextWidth - 5) / 2;
  const roleCardY = y;

  // Owner Card
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(252, 211, 77);
  doc.setLineWidth(0.4);
  doc.roundedRect(marginX, roleCardY, roleCardW, 38, 2.5, 2.5, 'FD');
  drawUiButton(marginX + 3.5, roleCardY + 3.5, 28, 6, 'PERAN OWNER', [217, 119, 6], [255, 255, 255]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Username: owner  |  PIN: 123456', marginX + 34, roleCardY + 7.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  const ownerMenuLines = doc.splitTextToSize(
    'Akses Penuh: Dashboard Omzet & Laba, Kasir (POS), Kasbon & Piutang, Tutup Kas Laci, Inventaris + Harga Modal (HPP), Export/Import Excel, Stok Masuk & Supplier, Retur Barang, Laporan Keuangan, & Profil Toko.',
    roleCardW - 7
  ) as string[];
  doc.text(ownerMenuLines, marginX + 3.5, roleCardY + 13.5);

  // Kasir Card
  const kasirX = marginX + roleCardW + 5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(kasirX, roleCardY, roleCardW, 38, 2.5, 2.5, 'FD');
  drawUiButton(kasirX + 3.5, roleCardY + 3.5, 28, 6, 'PERAN KASIR', [15, 23, 42], [255, 255, 255]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Username: kasir  |  PIN: 112233', kasirX + 34, roleCardY + 7.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  const kasirMenuLines = doc.splitTextToSize(
    'Fokus Meja Pelayanan: Kasir (POS), Kasbon & Piutang, Tutup Kas Laci, Cek Stok & Harga Jual (HPP disembunyikan), Riwayat & Cetak Ulang Struk, serta Kalkulator Konversi Satuan.',
    roleCardW - 7
  ) as string[];
  doc.text(kasirMenuLines, kasirX + 3.5, roleCardY + 13.5);

  y = roleCardY + 43;

  addSectionTitle('2. Tampilan Halaman Login & Tombol Cepat');
  addParagraph(
    'Saat aplikasi dibuka pertama kali, masukkan Username dan PIN di atas (atau klik tombol bantu Isi Owner / Isi Kasir di bagian bawah form login). Demi keamanan usaha, Owner disarankan segera mengganti PIN bawaan melalui menu Profil Toko & Akun.'
  );

  // Visual 2: Mini Login UI Mockup Strip
  ensureSpace(24);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, y, maxTextWidth, 20, 2.2, 2.2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Ilustrasi Tombol Utama di Layar Login:', marginX + 4, y + 5.5);

  drawUiButton(marginX + 4, y + 8.5, 36, 7.5, 'Masuk ke Aplikasi', [217, 119, 6], [255, 255, 255]);
  drawUiButton(marginX + 43, y + 8.5, 25, 7.5, 'Isi Owner', [255, 255, 255], [51, 65, 85], [203, 213, 225]);
  drawUiButton(marginX + 71, y + 8.5, 25, 7.5, 'Isi Kasir', [255, 255, 255], [51, 65, 85], [203, 213, 225]);
  drawUiButton(marginX + 99, y + 8.5, 35, 7.5, 'Install Aplikasi', [15, 23, 42], [255, 255, 255]);
  drawUiButton(marginX + 137, y + 8.5, 37, 7.5, 'Unduh Panduan PDF', [255, 255, 255], [180, 83, 9], [245, 158, 11]);
  y += 25;

  addSectionTitle('3. Cara Install sebagai Aplikasi (PWA) di HP & Laptop');
  addBullet(
    'Android / Chrome / Edge Desktop',
    'Klik tombol "Install Aplikasi" yang muncul di layar login atau sidebar (atau ikon Install di bilah alamat browser Chrome/Edge), lalu konfirmasi Install. Aplikasi akan muncul di layar utama dan tetap berjalan walau internet terputus.'
  );
  addBullet(
    'iPhone / iPad (Safari)',
    'Buka aplikasi di Safari -> ketuk ikon Bagikan (Share) -> pilih "Tambahkan ke Layar Utama" (Add to Home Screen) -> ketuk Tambah.'
  );

  // =========================================================================
  // PAGE 2: Alur Operasional Kasir (POS), WhatsApp & Kasbon
  // =========================================================================
  doc.addPage();
  y = 18;
  addSectionTitle('4. Alur Operasional Kasir (POS), WhatsApp & Kasbon');

  // Visual 3: 4-Step POS Flow Diagram
  addSubTitle('A. Diagram Alur Transaksi Penjualan (Kasir POS)');
  ensureSpace(34);
  const flowY = y;
  const gap = 4.5;
  const boxW = (maxTextWidth - gap * 3) / 4;
  const boxH = 26;

  drawStepCard(
    marginX,
    flowY,
    boxW,
    boxH,
    '1',
    'Pilih Barang',
    'Cari nama/SKU lalu klik produk & pilih satuan (Dus/Kg/Ons/Pcs).',
    [15, 23, 42]
  );
  drawArrowRight(marginX + boxW + 0.6, flowY + boxH / 2, marginX + boxW + gap - 0.6);

  drawStepCard(
    marginX + (boxW + gap),
    flowY,
    boxW,
    boxH,
    '2',
    'Atur Keranjang',
    'Isi jumlah (bisa desimal 1.5), diskon Rp/%, & isi No. WA opsional.',
    [217, 119, 6]
  );
  drawArrowRight(
    marginX + (boxW + gap) + boxW + 0.6,
    flowY + boxH / 2,
    marginX + (boxW + gap) * 2 - 0.6
  );

  drawStepCard(
    marginX + (boxW + gap) * 2,
    flowY,
    boxW,
    boxH,
    '3',
    'Pilih Bayar',
    'Tunai (hitung kembalian), Transfer, QRIS, atau Kasbon / Tempo.',
    [217, 119, 6]
  );
  drawArrowRight(
    marginX + (boxW + gap) * 2 + boxW + 0.6,
    flowY + boxH / 2,
    marginX + (boxW + gap) * 3 - 0.6
  );

  drawStepCard(
    marginX + (boxW + gap) * 3,
    flowY,
    boxW,
    boxH,
    '4',
    'Struk & WA',
    'Struk muncul otomatis: cetak termal atau kirim ke WhatsApp.',
    [5, 150, 105]
  );

  y = flowY + boxH + 5;

  addBullet(
    'Validasi Anti-Minus',
    'Jika total permintaan di keranjang melebihi stok tersedia, tombol utama otomatis berubah menjadi "Jumlah Keranjang Melebihi Stok" dan terkunci sampai jumlah disesuaikan.'
  );
  addBullet(
    'Pembayaran Cepat & Kasbon',
    'Pada metode Tunai tersedia tombol cepat Uang Pas hingga Rp 500.000. Pada metode Kasbon / Tempo, isi Nama Pelanggan, No. WhatsApp, Uang Muka/DP (opsional via Tunai/Transfer/QRIS), dan tanggal Jatuh Tempo.'
  );

  // Visual 4: Receipt & WhatsApp Buttons Illustration
  ensureSpace(28);
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(marginX, y, maxTextWidth, 23, 2.2, 2.2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(6, 95, 70);
  doc.text('Ilustrasi Tombol di Pop-up Struk / Nota (Kirim Nota WhatsApp):', marginX + 4, y + 5.5);

  // Mock phone input + buttons
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(marginX + 4, y + 8.5, 62, 7.5, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('0812-xxxx-xxxx (otomatis -> 628xx)', marginX + 6.5, y + 13.3);

  drawUiButton(marginX + 69, y + 8.5, 22, 7.5, 'Salin', [255, 255, 255], [51, 65, 85], [203, 213, 225]);
  drawUiButton(marginX + 94, y + 8.5, 32, 7.5, 'Kirim WA', [5, 150, 105], [255, 255, 255]);
  drawUiButton(marginX + 129, y + 8.5, 36, 7.5, 'Cetak Struk', [217, 119, 6], [255, 255, 255]);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Klik "Kirim WA" untuk membuka WhatsApp dengan rincian belanja lengkap (termasuk riwayat tanggal DP & cicilan kasbon).',
    marginX + 4,
    y + 20.3
  );
  y += 28;

  addSubTitle('B. Catatan Kasbon / Tempo Pelanggan (Piutang & Cicilan)');
  addParagraph(
    'Menu "Kasbon & Piutang" merangkum seluruh nota tempo, status jatuh tempo, serta total sisa piutang. Setiap baris nota memiliki tombol aksi cepat:'
  );

  // Visual 5: Kasbon Action Buttons Legend
  ensureSpace(26);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, y, maxTextWidth, 22, 2.2, 2.2, 'FD');

  drawUiButton(marginX + 4, y + 3.5, 24, 6.8, 'Bayar', [217, 119, 6], [255, 255, 255]);
  drawUiButton(marginX + 31, y + 3.5, 28, 6.8, 'Tagih WA', [236, 253, 245], [6, 95, 70], [110, 231, 183]);
  drawUiButton(marginX + 62, y + 3.5, 26, 6.8, 'Riwayat', [255, 255, 255], [51, 65, 85], [203, 213, 225]);
  drawUiButton(marginX + 91, y + 3.5, 24, 6.8, 'Nota', [255, 255, 255], [51, 65, 85], [203, 213, 225]);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text('• Bayar: Catat cicilan sebagian atau Lunasi Penuh (Tunai/Transfer/QRIS).', marginX + 4, y + 14);
  doc.text('• Tagih WA: Kirim pesan pengingat tagihan & jatuh tempo ke WhatsApp pelanggan.', marginX + 4, y + 18.2);
  doc.text('• Riwayat: Lihat daftar tanggal & jam setiap cicilan (ke-1, ke-2, dst) + sisa hutang.', marginX + 96, y + 14);
  doc.text('• Nota: Cetak ulang struk kasbon lengkap.', marginX + 96, y + 18.2);
  y += 27;

  addSubTitle('C. Tutup Kas / Rekap Shift Laci');
  // Visual 6: Shift Cash Flow Diagram
  ensureSpace(31);
  const shY = y;
  drawStepCard(
    marginX,
    shY,
    boxW,
    24,
    '1',
    'Buka Laci',
    'Isi Modal Awal uang kecil di laci (mis. Rp 200.000) & klik Buka Shift.',
    [15, 23, 42]
  );
  drawArrowRight(marginX + boxW + 0.6, shY + 12, marginX + boxW + gap - 0.6);

  drawStepCard(
    marginX + (boxW + gap),
    shY,
    boxW,
    24,
    '2',
    'Pantau Kas',
    'Sistem hitung otomatis jual tunai, cicilan tunai, retur tunai & non-tunai.',
    [217, 119, 6]
  );
  drawArrowRight(
    marginX + (boxW + gap) + boxW + 0.6,
    shY + 12,
    marginX + (boxW + gap) * 2 - 0.6
  );

  drawStepCard(
    marginX + (boxW + gap) * 2,
    shY,
    boxW,
    24,
    '3',
    'Hitung Fisik',
    'Saat pergantian shift / tutup toko, hitung uang tunai fisik di laci.',
    [217, 119, 6]
  );
  drawArrowRight(
    marginX + (boxW + gap) * 2 + boxW + 0.6,
    shY + 12,
    marginX + (boxW + gap) * 3 - 0.6
  );

  drawStepCard(
    marginX + (boxW + gap) * 3,
    shY,
    boxW,
    24,
    '4',
    'Cek Selisih',
    'Status Cocok, Kurang, atau Lebih langsung tercatat ke riwayat audit.',
    [5, 150, 105]
  );
  y = shY + 29;

  addSubTitle('D. Cek Stok, Harga & Kalkulator Konversi (Mode Kasir)');
  addParagraph(
    'Kasir dapat membuka menu "Cek Stok & Harga" untuk melihat ketersediaan barang dan daftar harga jual eceran hingga grosir, serta memakai menu "Kalkulator Satuan" (Ton/Kuintal/Kg/Ons/Gram dan Roll/Batang/Meter/Cm) saat melayani pelanggan.'
  );

  // =========================================================================
  // PAGE 3: Panduan Pemilik Toko (Owner) — Inventaris vs Stok Masuk & Retur
  // =========================================================================
  doc.addPage();
  y = 18;
  addSectionTitle('5. Panduan Khusus Pemilik Toko (Owner)');

  addSubTitle('A. Perbedaan Menu: Inventaris & Satuan vs Stok Masuk & Supplier');
  addParagraph(
    'Kedua menu ini saling melengkapi namun punya fungsi berbeda dalam operasional harian:'
  );

  // Visual 7: Side-by-side Comparison Inventaris vs Stok Masuk
  ensureSpace(42);
  const compY = y;
  const compW = (maxTextWidth - 6) / 2;

  // Left: Inventaris & Satuan
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, compY, compW, 36, 2.2, 2.2, 'FD');
  drawUiButton(marginX + 3.5, compY + 3.5, 42, 6.2, 'Inventaris & Satuan', [15, 23, 42], [255, 255, 255]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  doc.text('Fungsi: Master Katalog Produk', marginX + 3.5, compY + 14.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(71, 85, 105);
  const invLines = doc.splitTextToSize(
    '• Dipakai saat mendaftarkan barang BARU pertama kali.\n• Mengatur SKU, satuan dasar (gram/cm/pcs), konversi satuan jual, harga modal, harga jual bertingkat, & batas min.\n• Tempat Export/Import Excel & Backup JSON.',
    compW - 7
  ) as string[];
  doc.text(invLines, marginX + 3.5, compY + 19);

  drawArrowRight(marginX + compW + 0.8, compY + 18, marginX + compW + 5.2);

  // Right: Stok Masuk & Supplier
  const rightCompX = marginX + compW + 6;
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(252, 211, 77);
  doc.roundedRect(rightCompX, compY, compW, 36, 2.2, 2.2, 'FD');
  drawUiButton(rightCompX + 3.5, compY + 3.5, 45, 6.2, 'Stok Masuk & Supplier', [217, 119, 6], [255, 255, 255]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 23, 42);
  doc.text('Fungsi: Catat Kulakan / Restock Rutin', rightCompX + 3.5, compY + 14.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(71, 85, 105);
  const siLines = doc.splitTextToSize(
    '• Dipakai saat barang YANG SUDAH ADA datang dari supplier.\n• Mencatat No. Surat Jalan/Nota, supplier, total modal kulakan, serta menambah stok sesuai satuan beli.\n• Tersedia centang Update HPP bila harga kulakan berubah.',
    compW - 7
  ) as string[];
  doc.text(siLines, rightCompX + 3.5, compY + 19);

  y = compY + 41;

  addSubTitle('B. Konsep Satuan Dasar & Harga Bertingkat (Multi-Satuan)');
  addBullet(
    'Satuan Dasar Terkecil',
    'Setiap barang menyimpan stok dalam satuan dasar terkecil (gram untuk Berat, cm untuk Panjang, pcs/kg untuk Satuan/Volume) agar tidak ada selisih pembulatan saat jual grosir maupun eceran.'
  );
  addBullet(
    'Margin & Peringatan Stok Menipis',
    'Margin keuntungan (%) tiap tingkatan satuan terhitung otomatis. Dashboard menampilkan lencana peringatan stok <= Batas Minimum beserta tombol cepat "Restock Sekarang".'
  );

  addSubTitle('C. Retur Barang & Laporan Keuangan');
  addBullet(
    'Retur Barang (Menu Riwayat & Retur)',
    'Klik tombol "Retur" pada transaksi yang ingin dikembalikan, isi jumlah retur, dan pilih alasan ("Salah ukuran", "Barang cacat", "Sisa proyek", "Tukar barang lain", atau "Alasan lain"). Stok otomatis bertambah kembali dan status kasbon tetap terjaga bila masih ada sisa piutang.'
  );
  addBullet(
    'Laporan Keuangan',
    'Saring periode (Hari Ini, 7 Hari Terakhir, Bulan Ini, Semua Waktu) untuk melihat Omzet Bersih, Total HPP, Laba Kotor, Nilai Retur, rincian Metode Pembayaran (termasuk Kasbon / Tempo), dan 10 Barang Terlaris, lalu klik "Export Laporan (.xlsx)".'
  );

  // =========================================================================
  // PAGE 4: Excel (.xlsx), Profil Toko & Keamanan Data (Backup JSON)
  // =========================================================================
  doc.addPage();
  y = 18;
  addSectionTitle('6. Alur Excel (.xlsx), Profil Toko & Keamanan Data');

  // Visual 8: Excel & Backup Flow Diagram
  addSubTitle('A. Alur Impor Barang Massal via Excel (.xlsx)');
  ensureSpace(31);
  const exY = y;
  const exGap = 6;
  const exBoxW = (maxTextWidth - exGap * 2) / 3;

  drawStepCard(
    marginX,
    exY,
    exBoxW,
    24,
    '1',
    'Template Excel',
    'Di menu Inventaris klik tombol "Template Excel" untuk mengunduh format resmi.',
    [15, 23, 42]
  );
  drawArrowRight(marginX + exBoxW + 0.8, exY + 12, marginX + exBoxW + exGap - 0.8);

  drawStepCard(
    marginX + exBoxW + exGap,
    exY,
    exBoxW,
    24,
    '2',
    'Isi Data Produk',
    'Lengkapi SKU, nama, stok dasar, dan daftar satuan jual di Excel / Google Sheets.',
    [217, 119, 6]
  );
  drawArrowRight(
    marginX + (exBoxW + exGap) + exBoxW + 0.8,
    exY + 12,
    marginX + (exBoxW + exGap) * 2 - 0.8
  );

  drawStepCard(
    marginX + (exBoxW + exGap) * 2,
    exY,
    exBoxW,
    24,
    '3',
    'Import Excel',
    'Klik "Import Excel" lalu pilih file; katalog produk langsung bertambah/diperbarui.',
    [5, 150, 105]
  );
  y = exY + 29;

  addBullet(
    'Export Katalog (.xlsx)',
    'Klik tombol "Export Excel (.xlsx)" kapan saja untuk mengunduh seluruh stok beserta rincian harga modal dan harga jual per satuan.'
  );

  addSubTitle('B. Pengaturan Profil Toko & Kelola Akun Pengguna');
  addParagraph(
    'Klik menu "Profil Toko & Akun" di bagian bawah sidebar (khusus Owner) untuk mengubah Nama Toko, slogan, alamat, nomor telepon, catatan bawah struk cetak, serta menambah atau mengubah PIN akun kasir maupun owner.'
  );

  addSubTitle('C. Wajib Rutin: Backup & Restore Data (JSON)');
  // Visual 9: Backup / Restore Action Strip
  ensureSpace(24);
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(251, 191, 36);
  doc.roundedRect(marginX, y, maxTextWidth, 20, 2.2, 2.2, 'FD');

  drawUiButton(marginX + 4, y + 3.5, 32, 6.8, 'Backup JSON', [255, 255, 255], [15, 23, 42], [148, 163, 184]);
  drawUiButton(marginX + 39, y + 3.5, 32, 6.8, 'Restore JSON', [255, 255, 255], [15, 23, 42], [148, 163, 184]);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(120, 53, 15);
  const backupNote = doc.splitTextToSize(
    'Selama berjalan di penyimpanan lokal browser (offline/PWA), klik "Backup JSON" secara berkala (tiap hari/minggu). File backup berisi seluruh produk, supplier, transaksi, kasbon, riwayat tutup kas laci, profil toko, dan akun untuk dipulihkan via "Restore JSON".',
    maxTextWidth - 8
  ) as string[];
  doc.text(backupNote, marginX + 4, y + 13.5);
  y += 24;

  // Add page numbers on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      'Laciku · Panduan Pengguna Aplikasi POS & Retail',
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

  doc.save('Panduan_Penggunaan_Laciku.pdf');
}
