import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Calculator,
  CheckCircle2,
  Clock,
  Lock,
  Unlock,
  X,
} from 'lucide-react';
import { CashShiftRecord, Transaction, UserAccount } from '../types/pos';
import { calculateShiftCashMetrics } from '../utils/calculations';
import {
  formatDateTimeID,
  formatRupiah,
  generateId,
  generateInvoiceNumber,
} from '../utils/formatters';

interface ShiftViewProps {
  shifts: CashShiftRecord[];
  transactions: Transaction[];
  currentUser: UserAccount;
  onOpenShift: (shift: CashShiftRecord) => void;
  onCloseShift: (closedShift: CashShiftRecord) => void;
}

export const ShiftView: React.FC<ShiftViewProps> = ({
  shifts,
  transactions,
  currentUser,
  onOpenShift,
  onCloseShift,
}) => {
  const activeShift = useMemo(
    () => shifts.find((s) => s.status === 'Terbuka') || null,
    [shifts]
  );

  const closedShifts = useMemo(
    () =>
      shifts
        .filter((s) => s.status === 'Ditutup')
        .sort(
          (a, b) =>
            new Date(b.closedAt || b.openedAt).getTime() -
            new Date(a.closedAt || a.openedAt).getTime()
        ),
    [shifts]
  );

  const [openingCashInput, setOpeningCashInput] = useState('200000');
  const [actualCashInput, setActualCashInput] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const liveMetrics = useMemo(() => {
    if (!activeShift) return null;
    return calculateShiftCashMetrics(
      activeShift.openedAt,
      activeShift.openingCash,
      transactions
    );
  }, [activeShift, transactions]);

  const handleOpenShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const openingCash = Math.round(Number(openingCashInput) || 0);
    if (openingCash < 0) {
      setError('Modal awal laci tidak boleh negatif.');
      return;
    }

    const newShift: CashShiftRecord = {
      id: generateId('shift'),
      shiftCode: generateInvoiceNumber('LACI'),
      cashierId: currentUser.id,
      cashierName: currentUser.displayName,
      openedAt: new Date().toISOString(),
      openingCash,
      expectedCashSales: 0,
      expectedCashDebtPayments: 0,
      expectedCashRefunds: 0,
      expectedNonCashTotal: 0,
      expectedClosingCash: openingCash,
      notes: '',
      status: 'Terbuka',
    };

    onOpenShift(newShift);
    setActualCashInput('');
    setShiftNotes('');
    setError(null);
    setFeedback(
      `Shift laci ${newShift.shiftCode} dibuka dengan modal awal ${formatRupiah(openingCash)}.`
    );
  };

  const actualCashNum =
    actualCashInput.trim() === '' ? null : Math.max(0, Math.round(Number(actualCashInput) || 0));
  const previewDiscrepancy =
    liveMetrics && actualCashNum !== null
      ? actualCashNum - liveMetrics.expectedClosingCash
      : null;

  const handleCloseShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift || !liveMetrics) return;

    if (actualCashNum === null) {
      setError('Masukkan total uang fisik yang ada di laci saat ini.');
      return;
    }

    const closedAt = new Date().toISOString();
    const finalMetrics = calculateShiftCashMetrics(
      activeShift.openedAt,
      activeShift.openingCash,
      transactions,
      closedAt
    );

    const discrepancy = actualCashNum - finalMetrics.expectedClosingCash;
    const closedRecord: CashShiftRecord = {
      ...activeShift,
      closedAt,
      expectedCashSales: finalMetrics.expectedCashSales,
      expectedCashDebtPayments: finalMetrics.expectedCashDebtPayments,
      expectedCashRefunds: finalMetrics.expectedCashRefunds,
      expectedNonCashTotal: finalMetrics.expectedNonCashTotal,
      expectedClosingCash: finalMetrics.expectedClosingCash,
      actualClosingCash: actualCashNum,
      discrepancy,
      notes: shiftNotes.trim(),
      status: 'Ditutup',
    };

    onCloseShift(closedRecord);
    setActualCashInput('');
    setShiftNotes('');
    setError(null);
    setFeedback(
      discrepancy === 0
        ? `Shift ${closedRecord.shiftCode} ditutup. Uang laci COCOK (${formatRupiah(actualCashNum)}).`
        : `Shift ${closedRecord.shiftCode} ditutup dengan selisih ${discrepancy > 0 ? '+' : ''}${formatRupiah(discrepancy)}.`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Tutup Kas &amp; Rekap Shift Laci (Laciku)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Catat modal awal laci kasir, pantau uang tunai masuk secara otomatis, dan hitung selisih kas fisik saat tutup shift.
        </p>
      </div>

      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Active Shift or Open New Shift */}
      {!activeShift ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Unlock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Belum Ada Shift Laci yang Terbuka
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Masukkan modal awal uang tunai di laci (uang kembalian pagi/shift) sebelum memulai transaksi hari ini.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleOpenShiftSubmit}
            className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1 max-w-xs">
              <label className="block text-xs font-semibold text-slate-700">
                Modal Awal Laci (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={openingCashInput}
                onChange={(e) => setOpeningCashInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-base font-bold text-slate-900 tabular-nums focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {[0, 100000, 200000, 500000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setOpeningCashInput(String(amt))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-semibold text-slate-700 hover:bg-slate-100 tabular-nums"
                >
                  {formatRupiah(amt)}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700 whitespace-nowrap"
            >
              <Unlock className="h-4 w-4" />
              <span>Buka Laci Kasir</span>
            </button>
          </form>
        </div>
      ) : (
        liveMetrics && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Live Drawer Summary */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="font-mono text-xs font-bold text-amber-700">
                    {activeShift.shiftCode} · SHIFT AKTIF
                  </div>
                  <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                    Ringkasan Laci Berjalan
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Kasir: {activeShift.cashierName} · Dibuka{' '}
                    {formatDateTimeID(activeShift.openedAt)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Terbuka</span>
                </span>
              </div>

              <div className="space-y-2.5 text-sm tabular-nums">
                <div className="flex justify-between text-slate-600">
                  <span>Modal Awal Laci</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatRupiah(activeShift.openingCash)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>(+) Penjualan &amp; DP Tunai</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    +{formatRupiah(liveMetrics.expectedCashSales)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>(+) Cicilan Kasbon Tunai</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    +{formatRupiah(liveMetrics.expectedCashDebtPayments)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>(-) Retur Tunai Shift Ini</span>
                  <span className="font-mono font-semibold text-red-600">
                    -{formatRupiah(liveMetrics.expectedCashRefunds)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 px-5 py-4 text-white">
                <div className="text-xs text-slate-400">
                  Perkiraan Uang Tunai di Laci (Seharusnya)
                </div>
                <div className="mt-1 font-mono text-3xl font-bold text-amber-400 tabular-nums">
                  {formatRupiah(liveMetrics.expectedClosingCash)}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                <span className="font-medium text-slate-600">
                  Info Penerimaan Non-Tunai (Transfer + QRIS)
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {formatRupiah(liveMetrics.expectedNonCashTotal)}
                </span>
              </div>
            </div>

            {/* Close Shift Reconciliation Form */}
            <form
              onSubmit={handleCloseShiftSubmit}
              className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                  <Calculator className="h-5 w-5 text-amber-600" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Hitung Uang Fisik &amp; Tutup Kas
                    </h2>
                    <p className="text-xs text-slate-500">
                      Hitung seluruh uang kertas &amp; koin di dalam laci, lalu masukkan hasilnya di bawah.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Total Uang Fisik di Laci (Rp) *
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setActualCashInput(String(liveMetrics.expectedClosingCash))
                      }
                      className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                    >
                      Isi Sesuai Sistem
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    required
                    value={actualCashInput}
                    onChange={(e) => setActualCashInput(e.target.value)}
                    placeholder="Masukkan jumlah uang fisik..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-lg font-bold text-slate-900 tabular-nums focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {previewDiscrepancy !== null && (
                  <div
                    className={`flex items-center justify-between rounded-lg border px-4 py-3 ${
                      previewDiscrepancy === 0
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : previewDiscrepancy < 0
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <span className="text-xs font-semibold">
                      {previewDiscrepancy === 0
                        ? 'Status Laci: Cocok / Pas'
                        : previewDiscrepancy < 0
                        ? 'Status Laci: Selisih Kurang'
                        : 'Status Laci: Selisih Lebih'}
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums">
                      {previewDiscrepancy === 0
                        ? 'Rp 0'
                        : `${previewDiscrepancy > 0 ? '+' : ''}${formatRupiah(previewDiscrepancy)}`}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Catatan Shift / Keterangan Selisih (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={shiftNotes}
                    onChange={(e) => setShiftNotes(e.target.value)}
                    placeholder="Contoh: Beli air galon Rp 20.000 atau uang kembalian pas."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800"
              >
                <Lock className="h-4 w-4 text-amber-400" />
                <span>Tutup Kas &amp; Simpan Rekap Shift</span>
              </button>
            </form>
          </div>
        )
      )}

      {/* Closed Shifts History Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
          <Banknote className="h-5 w-5 text-amber-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Riwayat Tutup Kas &amp; Audit Shift
            </h2>
            <p className="text-xs text-slate-500">
              Arsip rekap uang laci dari shift yang telah ditutup
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Kode &amp; Waktu Shift</th>
                <th className="px-4 py-3.5">Kasir</th>
                <th className="px-4 py-3.5 text-right">Modal Awal</th>
                <th className="px-4 py-3.5 text-right">Ekspektasi Sistem</th>
                <th className="px-4 py-3.5 text-right">Uang Fisik Laci</th>
                <th className="px-4 py-3.5 text-right">Selisih</th>
                <th className="px-4 py-3.5">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {closedShifts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-xs text-slate-500"
                  >
                    Belum ada riwayat tutup kas yang tersimpan.
                  </td>
                </tr>
              ) : (
                closedShifts.map((s) => {
                  const diff = s.discrepancy ?? 0;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {s.shiftCode}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          {formatDateTimeID(s.openedAt)}
                          {s.closedAt ? ` – ${formatDateTimeID(s.closedAt)}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-900 whitespace-nowrap">
                        {s.cashierName}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatRupiah(s.openingCash)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatRupiah(s.expectedClosingCash)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatRupiah(s.actualClosingCash ?? 0)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                            diff === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : diff < 0
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {diff === 0
                            ? 'Cocok (Rp 0)'
                            : `${diff > 0 ? '+' : ''}${formatRupiah(diff)}`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">
                        {s.notes || <span className="text-slate-400">-</span>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
