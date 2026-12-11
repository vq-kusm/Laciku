import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Pencil, Printer, X } from 'lucide-react';
import { StoreProfile, Transaction } from '../types/pos';
import { getTransactionDebtInfo } from '../utils/calculations';
import {
  buildWhatsAppReceiptText,
  buildWhatsAppUrl,
  formatDateOnlyID,
  formatDateTimeID,
  formatNumberID,
  formatRupiah,
} from '../utils/formatters';

interface ReceiptModalProps {
  transaction: Transaction | null;
  storeProfile: StoreProfile;
  onClose: () => void;
  onOpenStoreSettings?: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  transaction,
  storeProfile,
  onClose,
  onOpenStoreSettings,
}) => {
  const [waPhone, setWaPhone] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setWaPhone(transaction?.customerPhone || '');
    setCopied(false);
  }, [transaction]);

  const waMessage = useMemo(() => {
    if (!transaction) return '';
    return buildWhatsAppReceiptText(transaction, storeProfile);
  }, [transaction, storeProfile]);

  if (!transaction) return null;

  const debtInfo = getTransactionDebtInfo(transaction);
  const waHref = buildWhatsAppUrl(waPhone, waMessage);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  };

  const addressLine = [
    storeProfile.address.trim(),
    storeProfile.phone.trim() ? `Telp ${storeProfile.phone.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Struk / Nota Pembayaran
            </h3>
            <p className="text-xs text-slate-500">
              Cetak ke printer kasir atau kirim langsung ke WhatsApp pelanggan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Tutup struk"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto bg-slate-50 p-5">
          <div
            id="printable-receipt"
            className="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-5 font-mono text-xs text-slate-900"
          >
            <div className="border-b border-dashed border-slate-300 pb-3 text-center">
              <div className="text-base font-bold tracking-tight uppercase">
                {storeProfile.name}
              </div>
              {storeProfile.tagline.trim() && (
                <div className="mt-0.5 text-[11px] text-slate-600">
                  {storeProfile.tagline}
                </div>
              )}
              {addressLine && (
                <div className="mt-0.5 text-[11px] text-slate-600">
                  {addressLine}
                </div>
              )}
            </div>

            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Nota</span>
                <span className="font-semibold">{transaction.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal</span>
                <span>{formatDateTimeID(transaction.date)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pelanggan</span>
                <span className="font-medium">{transaction.customerName}</span>
              </div>
              {transaction.cashierName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Kasir</span>
                  <span>{transaction.cashierName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Pembayaran</span>
                <span>{transaction.paymentMethod}</span>
              </div>
              {transaction.paymentReference && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Referensi</span>
                  <span>{transaction.paymentReference}</span>
                </div>
              )}
            </div>

            <div className="space-y-2.5 border-b border-dashed border-slate-300 py-3">
              {transaction.items.map((item) => (
                <div key={item.id} className="space-y-0.5">
                  <div className="font-semibold text-slate-900">
                    {item.productName}
                  </div>
                  <div className="flex justify-between text-[11px] tabular-nums">
                    <span className="text-slate-600">
                      {formatNumberID(item.qty)} {item.unitName} ×{' '}
                      {formatRupiah(item.unitSellPrice)}
                    </span>
                    <span className="font-medium">
                      {formatRupiah(item.qty * item.unitSellPrice)}
                    </span>
                  </div>
                  {item.discountAmount > 0 && (
                    <div className="flex justify-between text-[11px] text-amber-700 tabular-nums">
                      <span>Diskon Item</span>
                      <span>-{formatRupiah(item.discountAmount)}</span>
                    </div>
                  )}
                  {item.returnedQty > 0 && (
                    <div className="flex justify-between text-[11px] text-red-600 tabular-nums">
                      <span>
                        Diretur ({formatNumberID(item.returnedQty)} {item.unitName})
                      </span>
                      <span>
                        -{formatRupiah((item.subtotal / item.qty) * item.returnedQty)}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1.5 border-b border-dashed border-slate-300 py-3 tabular-nums">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600">Subtotal Kotor</span>
                <span>{formatRupiah(transaction.grossTotal)}</span>
              </div>
              {transaction.totalDiscount > 0 && (
                <div className="flex justify-between text-[11px] text-amber-700">
                  <span>Total Diskon</span>
                  <span>-{formatRupiah(transaction.totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-950">
                <span>TOTAL BAYAR</span>
                <span>{formatRupiah(transaction.totalAmount)}</span>
              </div>
              {transaction.paymentMethod === 'Tunai' && (
                <>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-600">Tunai Diterima</span>
                    <span>{formatRupiah(transaction.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span>Kembalian</span>
                    <span>{formatRupiah(transaction.changeAmount)}</span>
                  </div>
                </>
              )}
              {debtInfo.isKasbon && (
                <>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-600">Sudah Dibayar (DP/Cicilan)</span>
                    <span>{formatRupiah(debtInfo.paidAmount)}</span>
                  </div>
                  {(() => {
                    const installments = transaction.debtPayments || [];
                    const dpAmount = Math.max(
                      0,
                      debtInfo.paidAmount -
                        installments.reduce((s, p) => s + p.amount, 0)
                    );
                    if (dpAmount <= 0 && installments.length === 0) return null;
                    return (
                      <div className="space-y-0.5 border-l-2 border-slate-200 pl-2 py-0.5 text-[10px] text-slate-600">
                        {dpAmount > 0 && (
                          <div className="flex justify-between">
                            <span>
                              DP ({formatDateOnlyID(transaction.date)},{' '}
                              {transaction.downPaymentMethod || 'Tunai'})
                            </span>
                            <span>{formatRupiah(dpAmount)}</span>
                          </div>
                        )}
                        {installments.map((dp, idx) => (
                          <div key={dp.id} className="flex justify-between">
                            <span>
                              Cicilan #{idx + 1} ({formatDateOnlyID(dp.date)}, {dp.method})
                            </span>
                            <span>{formatRupiah(dp.amount)}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                  <div
                    className={`flex justify-between text-[11px] font-bold ${
                      debtInfo.isPaidOff ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    <span>{debtInfo.isPaidOff ? 'Status Kasbon' : 'SISA KASBON'}</span>
                    <span>
                      {debtInfo.isPaidOff ? 'LUNAS' : formatRupiah(debtInfo.remainingDebt)}
                    </span>
                  </div>
                  {transaction.dueDate && !debtInfo.isPaidOff && (
                    <div className="flex justify-between text-[11px] text-slate-600">
                      <span>Jatuh Tempo</span>
                      <span>{formatDateOnlyID(transaction.dueDate)}</span>
                    </div>
                  )}
                </>
              )}
              {transaction.totalRefunded > 0 && (
                <div className="flex justify-between pt-1 text-[11px] font-semibold text-red-600">
                  <span>Total Retur Dikembalikan</span>
                  <span>-{formatRupiah(transaction.totalRefunded)}</span>
                </div>
              )}
            </div>

            <div className="pt-3 text-center text-[11px] text-slate-500">
              <div>Terima kasih telah berbelanja di {storeProfile.name}.</div>
              {storeProfile.receiptFooterNote.trim() && (
                <div className="mt-0.5">{storeProfile.receiptFooterNote}</div>
              )}
              <div className="mt-1.5 text-[10px] text-slate-400">
                Dicetak dengan Laciku POS &amp; Retail
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp Share Bar */}
        <div className="no-print border-t border-slate-200 bg-slate-50/80 px-5 py-3">
          <label className="block text-[11px] font-semibold text-slate-700">
            Kirim Nota via WhatsApp (Opsional isi No. HP Pelanggan)
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="tel"
              value={waPhone}
              onChange={(e) => setWaPhone(e.target.value)}
              placeholder="0812-xxxx-xxxx (kosong = pilih kontak)"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              title="Salin teks nota"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Kirim WA</span>
            </a>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3.5">
          {onOpenStoreSettings ? (
            <button
              type="button"
              onClick={onOpenStoreSettings}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-amber-700"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Ubah Info Toko</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak Struk</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
