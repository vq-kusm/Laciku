import { Transaction, TransactionItem } from '../types/pos';

export interface ItemFinancials {
  activeQty: number;
  effectiveUnitSellPrice: number;
  grossSubtotal: number;
  refundedAmount: number;
  netRevenue: number;
  activeHpp: number;
  grossProfit: number;
}

export function calculateItemFinancials(item: TransactionItem): ItemFinancials {
  const activeQty = Math.max(0, item.qty - item.returnedQty);
  const effectiveUnitSellPrice = item.qty > 0 ? item.subtotal / item.qty : 0;
  const grossSubtotal = Math.round(item.subtotal);
  const refundedAmount = Math.round(item.returnedQty * effectiveUnitSellPrice);
  const netRevenue = Math.max(0, grossSubtotal - refundedAmount);
  const activeHpp = Math.round(activeQty * item.unitCostPrice);
  const grossProfit = netRevenue - activeHpp;

  return {
    activeQty,
    effectiveUnitSellPrice,
    grossSubtotal,
    refundedAmount,
    netRevenue,
    activeHpp,
    grossProfit,
  };
}

export interface TransactionFinancials {
  grossRevenue: number;
  totalRefunded: number;
  netRevenue: number;
  totalHpp: number;
  grossProfit: number;
}

export function calculateTransactionFinancials(trx: Transaction): TransactionFinancials {
  let grossRevenue = 0;
  let totalRefunded = 0;
  let totalHpp = 0;

  for (const item of trx.items) {
    const f = calculateItemFinancials(item);
    grossRevenue += f.grossSubtotal;
    totalRefunded += f.refundedAmount;
    totalHpp += f.activeHpp;
  }

  const netRevenue = Math.max(0, grossRevenue - totalRefunded);
  const grossProfit = netRevenue - totalHpp;

  return {
    grossRevenue,
    totalRefunded,
    netRevenue,
    totalHpp,
    grossProfit,
  };
}

export function isSameDay(isoDate: string, reference: Date = new Date()): boolean {
  const d = new Date(isoDate);
  return (
    d.getFullYear() === reference.getFullYear() &&
    d.getMonth() === reference.getMonth() &&
    d.getDate() === reference.getDate()
  );
}

export interface TransactionDebtInfo {
  isKasbon: boolean;
  netBill: number;
  paidAmount: number;
  remainingDebt: number;
  isPaidOff: boolean;
  isOverdue: boolean;
}

export function getTransactionDebtInfo(trx: Transaction): TransactionDebtInfo {
  const netBill = Math.max(0, trx.totalAmount - trx.totalRefunded);
  if (trx.paymentMethod !== 'Kasbon / Tempo') {
    return {
      isKasbon: false,
      netBill,
      paidAmount: netBill,
      remainingDebt: 0,
      isPaidOff: true,
      isOverdue: false,
    };
  }

  const rawPaid = trx.paidAmount ?? trx.cashReceived ?? 0;
  const paidAmount = Math.min(netBill, Math.max(0, Math.round(rawPaid)));
  const remainingDebt = Math.max(0, netBill - paidAmount);
  const isPaidOff = remainingDebt <= 0;

  let isOverdue = false;
  if (!isPaidOff && trx.dueDate) {
    const todayStr = new Date().toISOString().slice(0, 10);
    isOverdue = trx.dueDate < todayStr;
  }

  return {
    isKasbon: true,
    netBill,
    paidAmount,
    remainingDebt,
    isPaidOff,
    isOverdue,
  };
}

export interface ShiftCashMetrics {
  expectedCashSales: number;
  expectedCashDebtPayments: number;
  expectedCashRefunds: number;
  expectedNonCashTotal: number;
  expectedClosingCash: number;
  cashTransactionCount: number;
}

export function calculateShiftCashMetrics(
  openedAtIso: string,
  openingCash: number,
  transactions: Transaction[],
  closedAtIso?: string
): ShiftCashMetrics {
  const startMs = new Date(openedAtIso).getTime();
  const endMs = closedAtIso ? new Date(closedAtIso).getTime() : Date.now();

  let expectedCashSales = 0;
  let expectedCashDebtPayments = 0;
  let expectedCashRefunds = 0;
  let expectedNonCashTotal = 0;
  let cashTransactionCount = 0;

  for (const trx of transactions) {
    const trxMs = new Date(trx.date).getTime();
    if (trxMs >= startMs && trxMs <= endMs) {
      if (trx.paymentMethod === 'Tunai') {
        expectedCashSales += trx.totalAmount;
        cashTransactionCount += 1;
      } else if (trx.paymentMethod === 'Transfer Bank' || trx.paymentMethod === 'QRIS') {
        expectedNonCashTotal += trx.totalAmount;
      } else if (trx.paymentMethod === 'Kasbon / Tempo') {
        const dpPaid = Math.max(0, trx.cashReceived || 0);
        if (dpPaid > 0) {
          if (!trx.downPaymentMethod || trx.downPaymentMethod === 'Tunai') {
            expectedCashSales += dpPaid;
            cashTransactionCount += 1;
          } else {
            expectedNonCashTotal += dpPaid;
          }
        }
      }
    }

    if (Array.isArray(trx.debtPayments)) {
      for (const dp of trx.debtPayments) {
        const dpMs = new Date(dp.date).getTime();
        if (dpMs >= startMs && dpMs <= endMs) {
          if (dp.method === 'Tunai') {
            expectedCashDebtPayments += dp.amount;
          } else {
            expectedNonCashTotal += dp.amount;
          }
        }
      }
    }

    if (Array.isArray(trx.returns) && trx.paymentMethod === 'Tunai') {
      for (const ret of trx.returns) {
        const retMs = new Date(ret.date).getTime();
        if (retMs >= startMs && retMs <= endMs) {
          expectedCashRefunds += ret.totalRefund;
        }
      }
    }
  }

  const expectedClosingCash = Math.max(
    0,
    Math.round(
      openingCash + expectedCashSales + expectedCashDebtPayments - expectedCashRefunds
    )
  );

  return {
    expectedCashSales: Math.round(expectedCashSales),
    expectedCashDebtPayments: Math.round(expectedCashDebtPayments),
    expectedCashRefunds: Math.round(expectedCashRefunds),
    expectedNonCashTotal: Math.round(expectedNonCashTotal),
    expectedClosingCash,
    cashTransactionCount,
  };
}
