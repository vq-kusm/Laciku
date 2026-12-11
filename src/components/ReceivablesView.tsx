import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  History,
  MessageCircle,
  Printer,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import {
  DebtPaymentMethod,
  DebtPaymentRecord,
  StoreProfile,
  Transaction,
} from '../types/pos';
import { getTransactionDebtInfo } from '../utils/calculations';
import {
  buildKasbonReminderText,
  buildWhatsAppUrl,
  formatDateOnlyID,
  formatDateTimeID,
  formatRupiah,
  generateId,
} from '../utils/formatters';

interface ReceivablesViewProps {
  transactions: Transaction[];
  storeProfile: StoreProfile;
  cashierName: string;
  onRecordDebtPayment: (transactionId: string, payment: DebtPaymentRecord) => void;
  onShowReceipt: (transaction: Transaction) => void;
}

type KasbonFilter = 'unpaid' | 'overdue' | 'paid' | 'all';

export const ReceivablesView: React.FC<ReceivablesViewProps> = ({
  transactions,
  storeProfile,
  cashierName,
  onRecordDebtPayment,
  onShowReceipt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<KasbonFilter>('unpaid');

  // Installment modal state
  const [payTarget, setPayTarget] = useState<Transaction | null>(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payMethod, setPayMethod] = useState<DebtPaymentMethod>('Tunai');
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [historyTargetId, setHistoryTargetId] = useState<string | null>(null);

  const historyTarget = useMemo(
    () => transactions.find((t) => t.id === historyTargetId) || null,
    [transactions, historyTargetId]
  );

  const kasbonList = useMemo(() => {
    return transactions
      .filter((t) => t.paymentMethod === 'Kasbon / Tempo')
      .map((trx) => ({
        trx,
        debt: getTransactionDebtInfo(trx),
      }))
      .sort((a, b) => new Date(b.trx.date).getTime() - new Date(a.trx.date).getTime());
  }, [transactions]);

  const summary = useMemo(() => {
    let totalOutstanding = 0;
    let unpaidCount = 0;
    let overdueTotal = 0;
    let overdueCount = 0;
    let totalCollected = 0;

    for (const item of kasbonList) {
      totalCollected += item.debt.paidAmount;
      if (!item.debt.isPaidOff) {
        totalOutstanding += item.debt.remainingDebt;
        unpaidCount += 1;
        if (item.debt.isOverdue) {
          overdueTotal += item.debt.remainingDebt;
          overdueCount += 1;
        }
      }
    }

    return {
      totalOutstanding,
      unpaidCount,
      overdueTotal,
      overdueCount,
      totalCollected,
    };
  }, [kasbonList]);

  const filteredKasbon = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return kasbonList.filter(({ trx, debt }) => {
      if (filter === 'unpaid' && debt.isPaidOff) return false;
      if (filter === 'overdue' && !debt.isOverdue) return false;
      if (filter === 'paid' && !debt.isPaidOff) return false;

      if (!q) return true;
      return (
        trx.invoiceNumber.toLowerCase().includes(q) ||
        trx.customerName.toLowerCase().includes(q) ||
        (trx.customerPhone || '').toLowerCase().includes(q)
      );
    });
  }, [kasbonList, filter, searchQuery]);

  const openPayModal = (trx: Transaction) => {
    const debt = getTransactionDebtInfo(trx);
    setPayTarget(trx);
    setPayAmountInput(String(debt.remainingDebt));
    setPayMethod('Tunai');
    setPayNote('');
    setPayError(null);
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;

    const debt = getTransactionDebtInfo(payTarget);
    const amount = Math.round(Number(payAmountInput) || 0);

    if (amount <= 0) {
      setPayError('Masukkan nominal pembayaran lebih dari Rp 0.');
      return;
    }

    if (amount > debt.remainingDebt) {
      setPayError(
        `Nominal melebihi sisa kasbon (${formatRupiah(debt.remainingDebt)}).`
      );
      return;
    }

    const payment: DebtPaymentRecord = {
      id: generateId('dp'),
      date: new Date().toISOString(),
      amount,
      method: payMethod,
      note: payNote.trim() || undefined,
      receivedBy: cashierName,
    };

    onRecordDebtPayment(payTarget.id, payment);
    const leftAfter = debt.remainingDebt - amount;
    setFeedback(
      leftAfter <= 0
        ? `Kasbon ${payTarget.invoiceNumber} (${payTarget.customerName}) telah LUNAS sebesar ${formatRupiah(amount)}.`
        : `Cicilan ${formatRupiah(amount)} untuk ${payTarget.customerName} dicatat. Sisa kasbon: ${formatRupiah(leftAfter)}.`
    );
    setPayTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Catatan Kasbon &amp; Tempo Pelanggan
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Pantau piutang belanja tempo, catat uang muka (DP) &amp; cicilan pelunasan, serta kirim pengingat WhatsApp.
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

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total Piutang Aktif
            </span>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
              <ClipboardList className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatRupiah(summary.totalOutstanding)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            Dari {summary.unpaidCount} nota belum lunas
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Jatuh Tempo Terlewat
            </span>
            <span
              className={`rounded-lg p-2 ${
                summary.overdueCount > 0
                  ? 'bg-red-50 text-red-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <CalendarClock className="h-4 w-4" />
            </span>
          </div>
          <div
            className={`mt-3 font-mono text-2xl font-bold tabular-nums ${
              summary.overdueCount > 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {formatRupiah(summary.overdueTotal)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {summary.overdueCount > 0
              ? `${summary.overdueCount} nota melewati batas tempo`
              : 'Tidak ada kasbon terlambat'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total DP &amp; Cicilan Masuk
            </span>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatRupiah(summary.totalCollected)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Akumulasi pembayaran piutang
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total Nota Tempo
            </span>
            <span className="rounded-lg bg-slate-100 p-2 text-slate-700">
              <Banknote className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {kasbonList.length}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Seluruh riwayat transaksi kasbon
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pelanggan, No. HP, atau No. Nota..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'unpaid', label: 'Belum Lunas' },
              { id: 'overdue', label: 'Jatuh Tempo' },
              { id: 'paid', label: 'Sudah Lunas' },
              { id: 'all', label: 'Semua' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Kasbon Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3.5">No. Nota &amp; Tanggal</th>
                <th className="px-4 py-3.5">Pelanggan</th>
                <th className="px-4 py-3.5">Jatuh Tempo</th>
                <th className="px-4 py-3.5 text-right">Total Tagihan</th>
                <th className="px-4 py-3.5 text-right">Sudah Dibayar</th>
                <th className="px-4 py-3.5 text-right">Sisa Kasbon</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredKasbon.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-xs text-slate-500"
                  >
                    Tidak ada catatan kasbon pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredKasbon.map(({ trx, debt }) => {
                  const reminderHref = buildWhatsAppUrl(
                    trx.customerPhone,
                    buildKasbonReminderText(trx, storeProfile, debt.remainingDebt)
                  );

                  return (
                    <tr key={trx.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {trx.invoiceNumber}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          {formatDateTimeID(trx.date)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-xs font-bold text-slate-900">
                          {trx.customerName}
                        </div>
                        {trx.customerPhone && (
                          <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                            WA: {trx.customerPhone}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {debt.isPaidOff ? (
                          <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            Lunas
                          </span>
                        ) : (
                          <div>
                            <span
                              className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${
                                debt.isOverdue
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {debt.isOverdue ? 'Terlewat' : 'Belum Lunas'}
                            </span>
                            {trx.dueDate && (
                              <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                                Tempo: {formatDateOnlyID(trx.dueDate)}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                        {formatRupiah(debt.netBill)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="text-xs font-semibold text-emerald-700">
                          {formatRupiah(debt.paidAmount)}
                        </div>
                        {((Array.isArray(trx.debtPayments) &&
                          trx.debtPayments.length > 0) ||
                          debt.paidAmount > 0) && (
                          <button
                            type="button"
                            onClick={() => setHistoryTargetId(trx.id)}
                            className="mt-0.5 text-[11px] font-medium text-amber-700 underline decoration-amber-300 underline-offset-2 hover:text-amber-800"
                          >
                            {Array.isArray(trx.debtPayments) &&
                            trx.debtPayments.length > 0
                              ? `${trx.debtPayments.length}x cicilan · Lihat tgl`
                              : 'Lihat detail DP'}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            debt.isPaidOff ? 'text-emerald-700' : 'text-red-600'
                          }
                        >
                          {formatRupiah(debt.remainingDebt)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!debt.isPaidOff && (
                            <>
                              <button
                                type="button"
                                onClick={() => openPayModal(trx)}
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                              >
                                <Wallet className="h-3.5 w-3.5" />
                                <span>Bayar</span>
                              </button>
                              <a
                                href={reminderHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                                title="Kirim pengingat tagihan ke WhatsApp"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>Tagih WA</span>
                              </a>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setHistoryTargetId(trx.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            title="Lihat riwayat tanggal DP dan semua cicilan"
                          >
                            <History className="h-3.5 w-3.5" />
                            <span>Riwayat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onShowReceipt(trx)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Nota</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Bayar Cicilan / Pelunasan */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleConfirmPayment}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pembayaran Kasbon — {payTarget.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Pelanggan: {payTarget.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {payError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{payError}</span>
                </div>
              )}

              <div className="rounded-lg bg-slate-900 px-4 py-3 text-white">
                <div className="text-xs text-slate-400">Sisa Kasbon Saat Ini</div>
                <div className="mt-1 font-mono text-2xl font-bold text-amber-400 tabular-nums">
                  {formatRupiah(getTransactionDebtInfo(payTarget).remainingDebt)}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Nominal Dibayar (Rp) *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setPayAmountInput(
                        String(getTransactionDebtInfo(payTarget).remainingDebt)
                      )
                    }
                    className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                  >
                    Lunasi Penuh
                  </button>
                </div>
                <input
                  type="number"
                  min="1"
                  required
                  value={payAmountInput}
                  onChange={(e) => setPayAmountInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-base font-bold text-slate-900 tabular-nums focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Metode Pembayaran
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(['Tunai', 'Transfer Bank', 'QRIS'] as DebtPaymentMethod[]).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPayMethod(m)}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                          payMethod === m
                            ? 'border-amber-600 bg-amber-50 text-amber-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {m}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Contoh: Cicilan ke-1 / Ditransfer ke BCA"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 px-5 py-4">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-bold text-white hover:bg-amber-700"
              >
                Simpan Pembayaran
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Riwayat Tanggal Cicilan & DP */}
      {historyTarget &&
        (() => {
          const debt = getTransactionDebtInfo(historyTarget);
          const installments = historyTarget.debtPayments || [];
          const installmentsSum = installments.reduce((s, p) => s + p.amount, 0);
          const dpAmount = Math.max(0, debt.paidAmount - installmentsSum);

          type TimelineEntry = {
            key: string;
            label: string;
            date: string;
            method: string;
            amount: number;
            receivedBy?: string;
            note?: string;
            remainingAfter: number;
          };

          const entries: TimelineEntry[] = [];
          let runningPaid = 0;

          if (dpAmount > 0) {
            runningPaid += dpAmount;
            entries.push({
              key: 'dp',
              label: 'Uang Muka (DP)',
              date: historyTarget.date,
              method: historyTarget.downPaymentMethod || 'Tunai',
              amount: dpAmount,
              receivedBy: historyTarget.cashierName,
              note: 'Pembayaran awal saat transaksi',
              remainingAfter: Math.max(0, debt.netBill - runningPaid),
            });
          }

          installments.forEach((dp, idx) => {
            runningPaid += dp.amount;
            entries.push({
              key: dp.id,
              label: `Cicilan ke-${idx + 1}`,
              date: dp.date,
              method: dp.method,
              amount: dp.amount,
              receivedBy: dp.receivedBy,
              note: dp.note,
              remainingAfter: Math.max(0, debt.netBill - runningPaid),
            });
          });

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
              <div className="my-6 w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Riwayat Pembayaran Cicilan — {historyTarget.invoiceNumber}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Pelanggan: <strong>{historyTarget.customerName}</strong>
                      {historyTarget.dueDate
                        ? ` · Jatuh Tempo: ${formatDateOnlyID(historyTarget.dueDate)}`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistoryTargetId(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-900 p-4 text-white tabular-nums">
                    <div>
                      <div className="text-[11px] text-slate-400">Total Tagihan</div>
                      <div className="mt-0.5 font-mono text-sm font-bold">
                        {formatRupiah(debt.netBill)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">
                        Total Masuk ({installments.length}x cicilan)
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-bold text-emerald-400">
                        {formatRupiah(debt.paidAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Sisa Kasbon</div>
                      <div
                        className={`mt-0.5 font-mono text-sm font-bold ${
                          debt.isPaidOff ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {debt.isPaidOff ? 'LUNAS' : formatRupiah(debt.remainingDebt)}
                      </div>
                    </div>
                  </div>

                  <div className="max-h-[45vh] overflow-y-auto rounded-lg border border-slate-200">
                    {entries.length === 0 ? (
                      <div className="px-4 py-10 text-center text-xs text-slate-500">
                        Belum ada pembayaran DP maupun cicilan yang dicatat untuk nota ini.
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                          <tr>
                            <th className="px-3.5 py-2.5">Tahap</th>
                            <th className="px-3.5 py-2.5">Tanggal &amp; Jam Bayar</th>
                            <th className="px-3.5 py-2.5">Metode</th>
                            <th className="px-3.5 py-2.5 text-right">Nominal</th>
                            <th className="px-3.5 py-2.5 text-right">Sisa Setelahnya</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {entries.map((entry) => (
                            <tr key={entry.key} className="hover:bg-slate-50/70">
                              <td className="px-3.5 py-2.5">
                                <div className="font-semibold text-slate-900">
                                  {entry.label}
                                </div>
                                {(entry.note || entry.receivedBy) && (
                                  <div className="mt-0.5 text-[11px] text-slate-500">
                                    {entry.note ? `${entry.note}` : ''}
                                    {entry.note && entry.receivedBy ? ' · ' : ''}
                                    {entry.receivedBy ? `Oleh ${entry.receivedBy}` : ''}
                                  </div>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-700 tabular-nums whitespace-nowrap">
                                {formatDateTimeID(entry.date)}
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">
                                {entry.method}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                                +{formatRupiah(entry.amount)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                                {entry.remainingAfter <= 0
                                  ? 'Rp 0 (Lunas)'
                                  : formatRupiah(entry.remainingAfter)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => onShowReceipt(historyTarget)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Lihat Struk Lengkap</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {!debt.isPaidOff && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = historyTarget;
                          setHistoryTargetId(null);
                          openPayModal(target);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        <span>Bayar Cicilan Berikutnya</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setHistoryTargetId(null)}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};
