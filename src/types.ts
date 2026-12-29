export type EntryType = 'income' | 'expense';

export type CategoryKey =
  | 'cakes'
  | 'breads'
  | 'cookies_cafe'
  | 'catering'
  | 'ingredients'
  | 'packaging'
  | 'utilities'
  | 'staff';

export type PaymentMethod = 'upi' | 'cash' | 'card' | 'bank_transfer';

export type PeriodFilter = 'week' | 'month' | 'quarter' | 'all';

export type ActiveTab = 'overview' | 'ledger' | 'categories' | 'report';

export interface BakeryEntry {
  id: string;
  ownerId: string;
  type: EntryType;
  category: CategoryKey;
  title: string;
  amount: number;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BakeryProfile {
  ownerId: string;
  bakeryName: string;
  monthlyIncomeTarget: number;
  monthlyExpenseBudget: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EntryFormPayload {
  type: EntryType;
  category: CategoryKey;
  title: string;
  amount: number;
  paymentMethod: PaymentMethod;
  date: string;
  note: string;
}

// Validation constants mirrored verbatim from firebase-blueprint.json
export const MAX_OWNER_ID_LENGTH = 128;
export const MAX_BAKERY_NAME_LENGTH = 80;
export const MAX_TITLE_LENGTH = 120;
export const MAX_NOTE_LENGTH = 300;
export const MAX_AMOUNT = 10000000;
export const MAX_TARGET_AMOUNT = 50000000;

export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  upi: 'UPI',
  cash: 'Cash',
  card: 'Card',
  bank_transfer: 'Bank Transfer',
};
