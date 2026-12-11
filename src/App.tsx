import { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { LoginView } from './components/LoginView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PosView } from './components/PosView';
import { ReceiptModal } from './components/ReceiptModal';
import { ReceivablesView } from './components/ReceivablesView';
import { ReportsView } from './components/ReportsView';
import { ShiftView } from './components/ShiftView';
import { Sidebar } from './components/Sidebar';
import { StockInView } from './components/StockInView';
import { StoreProfileModal } from './components/StoreProfileModal';
import { TransactionsView } from './components/TransactionsView';
import { UnitCalculatorView } from './components/UnitCalculatorView';
import {
  CashShiftRecord,
  DebtPaymentRecord,
  NavSection,
  Product,
  ReturnRecord,
  StockInRecord,
  StoreProfile,
  Supplier,
  Transaction,
  TransactionStatus,
  UserAccount,
} from './types/pos';
import { getTransactionDebtInfo } from './utils/calculations';
import { FullBackupData } from './utils/excel';
import {
  INITIAL_ACCOUNTS,
  INITIAL_PRODUCTS,
  INITIAL_SHIFTS,
  INITIAL_STOCK_INS,
  INITIAL_STORE_PROFILE,
  INITIAL_SUPPLIERS,
  INITIAL_TRANSACTIONS,
  loadFromStorage,
  saveToStorage,
  STORAGE_KEYS,
} from './utils/seedData';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS)
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>(() =>
    loadFromStorage<Supplier[]>(STORAGE_KEYS.SUPPLIERS, INITIAL_SUPPLIERS)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadFromStorage<Transaction[]>(
      STORAGE_KEYS.TRANSACTIONS,
      INITIAL_TRANSACTIONS
    )
  );
  const [stockIns, setStockIns] = useState<StockInRecord[]>(() =>
    loadFromStorage<StockInRecord[]>(STORAGE_KEYS.STOCK_INS, INITIAL_STOCK_INS)
  );
  const [shifts, setShifts] = useState<CashShiftRecord[]>(() =>
    loadFromStorage<CashShiftRecord[]>(STORAGE_KEYS.SHIFTS, INITIAL_SHIFTS)
  );
  const [storeProfile, setStoreProfile] = useState<StoreProfile>(() =>
    loadFromStorage<StoreProfile>(
      STORAGE_KEYS.STORE_PROFILE,
      INITIAL_STORE_PROFILE
    )
  );
  const [accounts, setAccounts] = useState<UserAccount[]>(() =>
    loadFromStorage<UserAccount[]>(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS)
  );
  const [sessionUserId, setSessionUserId] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.SESSION_USER_ID, '')
  );

  const [preselectedRestockProductId, setPreselectedRestockProductId] =
    useState<string | null>(null);
  const [receiptTransaction, setReceiptTransaction] = useState<Transaction | null>(
    null
  );
  const [storeSettingsOpen, setStoreSettingsOpen] = useState(false);

  // Automatic localStorage persistence
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
  }, [products]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SUPPLIERS, suppliers);
  }, [suppliers]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);
  }, [transactions]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.STOCK_INS, stockIns);
  }, [stockIns]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SHIFTS, shifts);
  }, [shifts]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.STORE_PROFILE, storeProfile);
    document.title = `${storeProfile.name} — Laciku POS & Retail`;
  }, [storeProfile]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.ACCOUNTS, accounts);
  }, [accounts]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SESSION_USER_ID, sessionUserId);
  }, [sessionUserId]);

  const currentUser = useMemo(
    () => accounts.find((a) => a.id === sessionUserId) || null,
    [accounts, sessionUserId]
  );

  const lowStockCount = useMemo(
    () =>
      products.filter((p) => p.currentStockInBase <= p.minStockAlertInBase)
        .length,
    [products]
  );

  const unpaidKasbonCount = useMemo(
    () =>
      transactions.filter((t) => {
        const info = getTransactionDebtInfo(t);
        return info.isKasbon && !info.isPaidOff;
      }).length,
    [transactions]
  );

  const handleRestockFromDashboard = (productId: string) => {
    setPreselectedRestockProductId(productId);
    setActiveSection('stock-in');
  };

  const handleCompleteSale = (
    newTransaction: Transaction,
    deductionsByProductId: Record<string, number>
  ) => {
    setProducts((prev) =>
      prev.map((p) => {
        const deduct = deductionsByProductId[p.id];
        if (!deduct) return p;
        return {
          ...p,
          currentStockInBase: Math.max(
            0,
            Math.round((p.currentStockInBase - deduct) * 100) / 100
          ),
          updatedAt: new Date().toISOString(),
        };
      })
    );
    setTransactions((prev) => [newTransaction, ...prev]);
  };

  const handleRecordDebtPayment = (
    transactionId: string,
    payment: DebtPaymentRecord
  ) => {
    setTransactions((prev) =>
      prev.map((trx) => {
        if (trx.id !== transactionId) return trx;
        const currentPaid = trx.paidAmount ?? trx.cashReceived ?? 0;
        const nextPaid = Math.round(currentPaid + payment.amount);
        const netBill = Math.max(0, trx.totalAmount - trx.totalRefunded);
        const nextRemaining = Math.max(0, netBill - nextPaid);
        const nextStatus: TransactionStatus =
          nextRemaining <= 0
            ? trx.returns.length > 0
              ? 'Retur Sebagian'
              : 'Selesai'
            : 'Belum Lunas';

        return {
          ...trx,
          paidAmount: Math.min(netBill, nextPaid),
          debtPayments: [...(trx.debtPayments || []), payment],
          status: nextStatus,
        };
      })
    );
  };

  const handleOpenShift = (newShift: CashShiftRecord) => {
    setShifts((prev) => [newShift, ...prev]);
  };

  const handleCloseShift = (closedShift: CashShiftRecord) => {
    setShifts((prev) =>
      prev.map((s) => (s.id === closedShift.id ? closedShift : s))
    );
  };

  const handleSaveProduct = (savedProduct: Product, isNew: boolean) => {
    setProducts((prev) =>
      isNew
        ? [savedProduct, ...prev]
        : prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
    );
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleRecordStockIn = (record: StockInRecord) => {
    setProducts((prev) =>
      prev.map((p) => {
        const matchingItems = record.items.filter((i) => i.productId === p.id);
        if (matchingItems.length === 0) return p;

        let addedBase = 0;
        let updatedUnits = p.sellingUnits;

        for (const item of matchingItems) {
          addedBase += item.totalBaseAdded;
          if (item.updateProductCost) {
            updatedUnits = updatedUnits.map((u) =>
              u.id === item.sellingUnitId
                ? { ...u, costPrice: item.unitCostPrice }
                : u
            );
          }
        }

        return {
          ...p,
          currentStockInBase:
            Math.round((p.currentStockInBase + addedBase) * 100) / 100,
          sellingUnits: updatedUnits,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    setStockIns((prev) => [record, ...prev]);
  };

  const handleSaveSupplier = (supplier: Supplier, isNew: boolean) => {
    setSuppliers((prev) =>
      isNew
        ? [supplier, ...prev]
        : prev.map((s) => (s.id === supplier.id ? supplier : s))
    );
  };

  const handleDeleteSupplier = (supplierId: string) => {
    setSuppliers((prev) => prev.filter((s) => s.id !== supplierId));
  };

  const handleProcessReturn = (
    transactionId: string,
    returnRecord: ReturnRecord,
    restockByProductId: Record<string, number>
  ) => {
    setProducts((prev) =>
      prev.map((p) => {
        const addBack = restockByProductId[p.id];
        if (!addBack) return p;
        return {
          ...p,
          currentStockInBase:
            Math.round((p.currentStockInBase + addBack) * 100) / 100,
          updatedAt: new Date().toISOString(),
        };
      })
    );

    setTransactions((prev) =>
      prev.map((trx) => {
        if (trx.id !== transactionId) return trx;

        const updatedItems = trx.items.map((item) => {
          const retLine = returnRecord.items.find(
            (r) => r.transactionItemId === item.id
          );
          if (!retLine) return item;
          return {
            ...item,
            returnedQty:
              Math.round((item.returnedQty + retLine.returnQty) * 100) / 100,
          };
        });

        const nextTotalRefunded = trx.totalRefunded + returnRecord.totalRefund;
        const nextNetBill = Math.max(0, trx.totalAmount - nextTotalRefunded);
        const currentPaid = trx.paidAmount ?? trx.cashReceived ?? 0;
        const stillOwes =
          trx.paymentMethod === 'Kasbon / Tempo' && currentPaid < nextNetBill;

        const allReturned = updatedItems.every(
          (i) => i.returnedQty >= i.qty - 0.0001
        );
        const anyReturned = updatedItems.some((i) => i.returnedQty > 0);
        const nextStatus: TransactionStatus = allReturned
          ? 'Retur Penuh'
          : stillOwes
          ? 'Belum Lunas'
          : anyReturned
          ? 'Retur Sebagian'
          : 'Selesai';

        return {
          ...trx,
          items: updatedItems,
          totalRefunded: nextTotalRefunded,
          status: nextStatus,
          returns: [...trx.returns, returnRecord],
        };
      })
    );
  };

  const handleRestoreBackup = (backup: FullBackupData) => {
    setProducts(backup.products);
    setSuppliers(backup.suppliers);
    setTransactions(backup.transactions);
    if (Array.isArray(backup.stockIns)) {
      setStockIns(backup.stockIns);
    }
    if (Array.isArray(backup.shifts)) {
      setShifts(backup.shifts);
    }
    if (backup.storeProfile && backup.storeProfile.name) {
      setStoreProfile(backup.storeProfile);
    }
    if (Array.isArray(backup.accounts) && backup.accounts.length > 0) {
      setAccounts(backup.accounts);
    }
  };

  if (!currentUser) {
    return (
      <>
        <LoginView
          storeProfile={storeProfile}
          accounts={accounts}
          onLoginSuccess={(acc) => {
            setSessionUserId(acc.id);
            setActiveSection(acc.role === 'owner' ? 'dashboard' : 'pos');
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  const isOwner = currentUser.role === 'owner';
  const effectiveSection: NavSection =
    !isOwner &&
    (activeSection === 'dashboard' ||
      activeSection === 'stock-in' ||
      activeSection === 'reports')
      ? 'pos'
      : activeSection;

  const handleLogout = () => {
    setSessionUserId('');
    setStoreSettingsOpen(false);
    setReceiptTransaction(null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={effectiveSection}
        onNavigate={setActiveSection}
        lowStockCount={lowStockCount}
        unpaidKasbonCount={unpaidKasbonCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        storeProfile={storeProfile}
        userRole={currentUser.role}
        userDisplayName={currentUser.displayName}
        onOpenStoreSettings={() => setStoreSettingsOpen(true)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Tablet/Mobile Top Header */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
          <div className="flex items-center gap-2 min-w-0 px-2">
            <img
              src="./pwa-192x192.png"
              alt="Laciku"
              className="h-6 w-6 shrink-0 rounded border border-slate-200 bg-white p-0.5 object-contain"
            />
            <span className="truncate text-sm font-bold text-slate-900">
              {storeProfile.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('pos')}
            className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white"
          >
            Kasir
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {effectiveSection === 'dashboard' && isOwner && (
            <DashboardView
              products={products}
              transactions={transactions}
              onNavigate={setActiveSection}
              onRestockProduct={handleRestockFromDashboard}
              onViewTransaction={setReceiptTransaction}
            />
          )}

          {effectiveSection === 'pos' && (
            <PosView
              products={products}
              cashierName={currentUser.displayName}
              onCompleteSale={handleCompleteSale}
              onShowReceipt={setReceiptTransaction}
            />
          )}

          {effectiveSection === 'receivables' && (
            <ReceivablesView
              transactions={transactions}
              storeProfile={storeProfile}
              cashierName={currentUser.displayName}
              onRecordDebtPayment={handleRecordDebtPayment}
              onShowReceipt={setReceiptTransaction}
            />
          )}

          {effectiveSection === 'shift' && (
            <ShiftView
              shifts={shifts}
              transactions={transactions}
              currentUser={currentUser}
              onOpenShift={handleOpenShift}
              onCloseShift={handleCloseShift}
            />
          )}

          {effectiveSection === 'inventory' && (
            <InventoryView
              products={products}
              suppliers={suppliers}
              transactions={transactions}
              stockIns={stockIns}
              shifts={shifts}
              storeProfile={storeProfile}
              accounts={accounts}
              userRole={currentUser.role}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onBulkUpdateProducts={setProducts}
              onRestoreBackup={handleRestoreBackup}
            />
          )}

          {effectiveSection === 'stock-in' && isOwner && (
            <StockInView
              products={products}
              suppliers={suppliers}
              stockIns={stockIns}
              preselectedProductId={preselectedRestockProductId}
              onClearPreselectedProduct={() =>
                setPreselectedRestockProductId(null)
              }
              onRecordStockIn={handleRecordStockIn}
              onSaveSupplier={handleSaveSupplier}
              onDeleteSupplier={handleDeleteSupplier}
            />
          )}

          {effectiveSection === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              userRole={currentUser.role}
              onShowReceipt={setReceiptTransaction}
              onProcessReturn={handleProcessReturn}
            />
          )}

          {effectiveSection === 'reports' && isOwner && (
            <ReportsView transactions={transactions} />
          )}

          {effectiveSection === 'calculator' && <UnitCalculatorView />}
        </main>
      </div>

      <ReceiptModal
        transaction={receiptTransaction}
        storeProfile={storeProfile}
        onClose={() => setReceiptTransaction(null)}
        onOpenStoreSettings={
          isOwner ? () => setStoreSettingsOpen(true) : undefined
        }
      />

      {isOwner && (
        <StoreProfileModal
          isOpen={storeSettingsOpen}
          storeProfile={storeProfile}
          accounts={accounts}
          currentUserId={currentUser.id}
          onClose={() => setStoreSettingsOpen(false)}
          onSaveProfile={setStoreProfile}
          onSaveAccounts={setAccounts}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
