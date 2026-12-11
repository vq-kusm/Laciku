import { Product, SellingUnit, StoreProfile, Transaction } from '../types/pos';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${formatted}`;
}

export function formatNumberID(value: number, maxDecimals = 2): string {
  if (Number.isInteger(value)) {
    return value.toLocaleString('id-ID');
  }
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function formatDateTimeID(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnlyID(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getStockStatus(product: Product): 'Aman' | 'Menipis' | 'Habis' {
  if (product.currentStockInBase <= 0) return 'Habis';
  if (product.currentStockInBase <= product.minStockAlertInBase) return 'Menipis';
  return 'Aman';
}

/**
 * Formats base stock into a human-friendly largest unit breakdown + exact base equivalent.
 * Examples:
 * - 18500 gram -> primary: "18,5 Kg", secondary: "18.500 gram"
 * - 6200 cm (Roll 50m + Meter) -> primary: "1 Roll + 12 Meter", secondary: "6.200 cm"
 * - 4800 cm (Batang 4m) -> primary: "12 Batang", secondary: "4.800 cm"
 * - 120 pcs (Dus Isi 6) -> primary: "20 Dus", secondary: "120 pcs"
 */
export function formatStockDisplay(
  stockInBase: number,
  baseUnit: string,
  sellingUnits: SellingUnit[]
): { primary: string; secondary: string; combined: string } {
  const cleanStock = Math.max(0, Math.round(stockInBase * 100) / 100);
  const secondary = `${formatNumberID(cleanStock)} ${baseUnit}`;

  if (cleanStock === 0) {
    return {
      primary: `0 ${baseUnit}`,
      secondary,
      combined: `0 ${baseUnit}`,
    };
  }

  const normalizedBase = baseUnit.toLowerCase().trim();
  const sortedUnits = [...sellingUnits].sort(
    (a, b) => b.conversionToBase - a.conversionToBase
  );

  // Special clean breakdown for Panjang (base: cm)
  if (normalizedBase === 'cm') {
    const largestBulk = sortedUnits.find((u) => u.conversionToBase > 100);
    const meterUnit = sortedUnits.find((u) => u.conversionToBase === 100);

    if (largestBulk && cleanStock >= largestBulk.conversionToBase) {
      const bulkQty = Math.floor(cleanStock / largestBulk.conversionToBase);
      const remainder = Math.round((cleanStock % largestBulk.conversionToBase) * 100) / 100;
      const bulkShortName = largestBulk.unitName.split('(')[0].trim();

      if (remainder === 0) {
        const primary = `${formatNumberID(bulkQty)} ${bulkShortName}`;
        return { primary, secondary, combined: `${primary} (${secondary})` };
      }

      if (remainder >= 100 && meterUnit) {
        const meters = Math.round((remainder / 100) * 100) / 100;
        const primary = `${formatNumberID(bulkQty)} ${bulkShortName} + ${formatNumberID(meters)} Meter`;
        return { primary, secondary, combined: `${primary} (${secondary})` };
      }

      if (remainder >= 100) {
        const meters = Math.round((remainder / 100) * 100) / 100;
        const primary = `${formatNumberID(bulkQty)} ${bulkShortName} + ${formatNumberID(meters)} m`;
        return { primary, secondary, combined: `${primary} (${secondary})` };
      }

      const primary = `${formatNumberID(bulkQty)} ${bulkShortName} + ${formatNumberID(remainder)} cm`;
      return { primary, secondary, combined: `${primary} (${secondary})` };
    }

    if (cleanStock >= 100) {
      const meters = Math.round((cleanStock / 100) * 100) / 100;
      const primary = `${formatNumberID(meters)} Meter`;
      return { primary, secondary, combined: `${primary} (${secondary})` };
    }
  }

  // Special clean breakdown for Berat (base: gram) with Indonesian Ons = 100 gram
  if (normalizedBase === 'gram') {
    const sakUnit = sortedUnits.find((u) => u.conversionToBase >= 25000);
    if (sakUnit && cleanStock >= sakUnit.conversionToBase) {
      const sakCount = Math.floor(cleanStock / sakUnit.conversionToBase);
      const remGram = cleanStock % sakUnit.conversionToBase;
      const shortName = sakUnit.unitName.split('(')[0].trim();
      if (remGram === 0) {
        const primary = `${formatNumberID(sakCount)} ${shortName} (${formatNumberID(cleanStock / 1000)} Kg)`;
        return { primary, secondary, combined: `${primary} (${secondary})` };
      }
      const primary = `${formatNumberID(sakCount)} ${shortName} + ${formatNumberID(remGram / 1000)} Kg`;
      return { primary, secondary, combined: `${primary} (${secondary})` };
    }

    if (cleanStock >= 1000) {
      const kg = Math.round((cleanStock / 1000) * 100) / 100;
      const primary = `${formatNumberID(kg)} Kg`;
      return { primary, secondary, combined: `${primary} (${secondary})` };
    }

    if (cleanStock >= 100) {
      const ons = Math.round((cleanStock / 100) * 100) / 100;
      const primary = `${formatNumberID(ons)} Ons`;
      return { primary, secondary, combined: `${primary} (${secondary})` };
    }
  }

  // General Satuan/Volume decomposition using largest selling unit > 1
  const bigUnit = sortedUnits.find((u) => u.conversionToBase > 1);
  if (bigUnit && cleanStock >= bigUnit.conversionToBase) {
    const bigCount = Math.floor(cleanStock / bigUnit.conversionToBase);
    const rem = Math.round((cleanStock % bigUnit.conversionToBase) * 100) / 100;
    const shortName = bigUnit.unitName.split('(')[0].trim();

    if (rem === 0) {
      const primary = `${formatNumberID(bigCount)} ${shortName}`;
      return { primary, secondary, combined: `${primary} (${secondary})` };
    }
    const primary = `${formatNumberID(bigCount)} ${shortName} + ${formatNumberID(rem)} ${baseUnit}`;
    return { primary, secondary, combined: `${primary} (${secondary})` };
  }

  return {
    primary: secondary,
    secondary,
    combined: secondary,
  };
}

export function generateInvoiceNumber(prefix = 'INV'): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeWhatsAppPhone(rawPhone?: string): string {
  if (!rawPhone) return '';
  const digits = rawPhone.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  const encoded = encodeURIComponent(message);
  if (normalized.length >= 9) {
    return `https://wa.me/${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function buildWhatsAppReceiptText(
  transaction: Transaction,
  storeProfile: StoreProfile
): string {
  const lines: string[] = [];
  lines.push(`*${storeProfile.name.toUpperCase()}*`);
  if (storeProfile.address.trim()) {
    lines.push(storeProfile.address.trim());
  }
  if (storeProfile.phone.trim()) {
    lines.push(`Telp: ${storeProfile.phone.trim()}`);
  }
  lines.push('--------------------------------');
  lines.push(`No. Nota: ${transaction.invoiceNumber}`);
  lines.push(`Tanggal : ${formatDateTimeID(transaction.date)}`);
  lines.push(`Pelanggan: ${transaction.customerName}`);
  if (transaction.cashierName) {
    lines.push(`Kasir   : ${transaction.cashierName}`);
  }
  lines.push('--------------------------------');

  for (const item of transaction.items) {
    lines.push(
      `• ${item.productName}\n  ${formatNumberID(item.qty)} ${item.unitName} × ${formatRupiah(item.unitSellPrice)} = ${formatRupiah(item.qty * item.unitSellPrice)}`
    );
    if (item.discountAmount > 0) {
      lines.push(`  Diskon: -${formatRupiah(item.discountAmount)}`);
    }
    if (item.returnedQty > 0) {
      lines.push(
        `  Retur: ${formatNumberID(item.returnedQty)} ${item.unitName}`
      );
    }
  }

  lines.push('--------------------------------');
  if (transaction.totalDiscount > 0) {
    lines.push(`Subtotal Kotor : ${formatRupiah(transaction.grossTotal)}`);
    lines.push(`Total Diskon   : -${formatRupiah(transaction.totalDiscount)}`);
  }
  lines.push(`*TOTAL TAGIHAN : ${formatRupiah(transaction.totalAmount)}*`);

  if (transaction.totalRefunded > 0) {
    lines.push(`Total Retur    : -${formatRupiah(transaction.totalRefunded)}`);
  }

  lines.push(`Pembayaran     : ${transaction.paymentMethod}`);
  if (transaction.paymentMethod === 'Tunai') {
    lines.push(`Tunai Diterima : ${formatRupiah(transaction.cashReceived)}`);
    lines.push(`Kembalian      : ${formatRupiah(transaction.changeAmount)}`);
  } else if (transaction.paymentMethod === 'Kasbon / Tempo') {
    const netBill = Math.max(0, transaction.totalAmount - transaction.totalRefunded);
    const paid = Math.min(
      netBill,
      Math.max(0, transaction.paidAmount ?? transaction.cashReceived ?? 0)
    );
    const remaining = Math.max(0, netBill - paid);
    const installments = transaction.debtPayments || [];
    const dpAmount = Math.max(
      0,
      paid - installments.reduce((sum, p) => sum + p.amount, 0)
    );
    lines.push(`Sudah Dibayar  : ${formatRupiah(paid)}`);
    if (dpAmount > 0) {
      lines.push(
        `  • DP (${formatDateOnlyID(transaction.date)}, ${transaction.downPaymentMethod || 'Tunai'}): ${formatRupiah(dpAmount)}`
      );
    }
    installments.forEach((dp, idx) => {
      lines.push(
        `  • Cicilan #${idx + 1} (${formatDateOnlyID(dp.date)}, ${dp.method}): ${formatRupiah(dp.amount)}`
      );
    });
    lines.push(
      remaining > 0
        ? `*SISA KASBON   : ${formatRupiah(remaining)}*`
        : `*STATUS        : LUNAS*`
    );
    if (transaction.dueDate && remaining > 0) {
      lines.push(`Jatuh Tempo    : ${formatDateOnlyID(transaction.dueDate)}`);
    }
  }

  lines.push('--------------------------------');
  lines.push(`Terima kasih telah berbelanja di ${storeProfile.name}.`);
  if (storeProfile.receiptFooterNote.trim()) {
    lines.push(storeProfile.receiptFooterNote.trim());
  }
  lines.push('_Dikirim via Laciku POS & Retail_');

  return lines.join('\n');
}

export function buildKasbonReminderText(
  transaction: Transaction,
  storeProfile: StoreProfile,
  remainingDebt: number
): string {
  const dueStr = transaction.dueDate
    ? formatDateOnlyID(transaction.dueDate)
    : 'segera';
  return [
    `Halo Bapak/Ibu *${transaction.customerName}*,`,
    `Kami dari *${storeProfile.name}* ingin menginformasikan pengingat tagihan kasbon/tempo:`,
    '',
    `• No. Nota: ${transaction.invoiceNumber}`,
    `• Tanggal Belanja: ${formatDateOnlyID(transaction.date)}`,
    `• Total Tagihan: ${formatRupiah(Math.max(0, transaction.totalAmount - transaction.totalRefunded))}`,
    `• *Sisa Tagihan: ${formatRupiah(remainingDebt)}*`,
    `• Jatuh Tempo: ${dueStr}`,
    '',
    'Mohon konfirmasinya apabila pembayaran sudah dilakukan. Terima kasih atas kerja samanya.',
    `_Pesan dari ${storeProfile.name} (Laciku POS)_`,
  ].join('\n');
}
