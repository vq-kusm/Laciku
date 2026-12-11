export type ProductCategory = 'Berat' | 'Panjang' | 'Satuan/Volume';

export interface SellingUnit {
  id: string;
  unitName: string;
  conversionToBase: number;
  costPrice: number;
  sellPrice: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  baseUnit: string;
  currentStockInBase: number;
  minStockAlertInBase: number;
  sellingUnits: SellingUnit[];
  updatedAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  address: string;
  notes: string;
}

export type PaymentMethod = 'Tunai' | 'Transfer Bank' | 'QRIS' | 'Kasbon / Tempo';
export type DebtPaymentMethod = 'Tunai' | 'Transfer Bank' | 'QRIS';
export type TransactionStatus =
  | 'Selesai'
  | 'Belum Lunas'
  | 'Retur Sebagian'
  | 'Retur Penuh';
export type DiscountType = 'nominal' | 'percent';

export interface TransactionItem {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  baseUnit: string;
  sellingUnitId: string;
  unitName: string;
  conversionToBase: number;
  qty: number;
  unitCostPrice: number;
  unitSellPrice: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  subtotal: number;
  returnedQty: number;
}

export interface ReturnItemLog {
  transactionItemId: string;
  productId: string;
  productName: string;
  unitName: string;
  conversionToBase: number;
  returnQty: number;
  refundAmount: number;
}

export interface ReturnRecord {
  id: string;
  date: string;
  reason: string;
  totalRefund: number;
  items: ReturnItemLog[];
}

export interface DebtPaymentRecord {
  id: string;
  date: string;
  amount: number;
  method: DebtPaymentMethod;
  note?: string;
  receivedBy: string;
}

export interface Transaction {
  id: string;
  invoiceNumber: string;
  date: string;
  customerName: string;
  customerPhone?: string;
  cashierName?: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  downPaymentMethod?: DebtPaymentMethod;
  cashReceived: number;
  changeAmount: number;
  paidAmount?: number;
  dueDate?: string;
  debtPayments?: DebtPaymentRecord[];
  items: TransactionItem[];
  grossTotal: number;
  totalDiscount: number;
  totalAmount: number;
  totalRefunded: number;
  status: TransactionStatus;
  returns: ReturnRecord[];
}

export interface CashShiftRecord {
  id: string;
  shiftCode: string;
  cashierId: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  expectedCashSales: number;
  expectedCashDebtPayments: number;
  expectedCashRefunds: number;
  expectedNonCashTotal: number;
  expectedClosingCash: number;
  actualClosingCash?: number;
  discrepancy?: number;
  notes: string;
  status: 'Terbuka' | 'Ditutup';
}

export interface StockInItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  sellingUnitId: string;
  unitName: string;
  conversionToBase: number;
  qty: number;
  totalBaseAdded: number;
  unitCostPrice: number;
  subtotalCost: number;
  updateProductCost: boolean;
}

export interface StockInRecord {
  id: string;
  invoiceNumber: string;
  date: string;
  supplierId: string;
  supplierName: string;
  notes: string;
  items: StockInItem[];
  totalCost: number;
}

export type NavSection =
  | 'dashboard'
  | 'pos'
  | 'receivables'
  | 'shift'
  | 'inventory'
  | 'stock-in'
  | 'transactions'
  | 'reports'
  | 'calculator';

export interface CartItem {
  cartItemId: string;
  productId: string;
  sellingUnitId: string;
  qty: number;
  discountType: DiscountType;
  discountValue: number;
}

export interface StoreProfile {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  receiptFooterNote: string;
}

export type UserRole = 'owner' | 'kasir';

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  pin: string;
}


