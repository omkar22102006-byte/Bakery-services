import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  BakeryEntry,
  CategoryKey,
  EntryFormPayload,
  EntryType,
  MAX_AMOUNT,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  PAYMENT_LABELS,
  PaymentMethod,
} from '../types';
import { getCategoriesForType } from '../data/categories';
import { getTodayISO } from '../utils/formatters';
import { CategoryArt } from './CategoryArt';

interface EntryDrawerProps {
  open: boolean;
  editingEntry: BakeryEntry | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: EntryFormPayload, editId?: string) => Promise<void>;
}

const PAYMENT_OPTIONS: PaymentMethod[] = ['upi', 'cash', 'card', 'bank_transfer'];
const QUICK_AMOUNTS = [500, 1000, 2500, 5000];

export function EntryDrawer({ open, editingEntry, saving, onClose, onSubmit }: EntryDrawerProps) {
  const [type, setType] = useState<EntryType>('income');
  const [category, setCategory] = useState<CategoryKey>('cakes');
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEntry) {
      setType(editingEntry.type);
      setCategory(editingEntry.category);
      setTitle(editingEntry.title);
      setAmountText(String(editingEntry.amount));
      setPaymentMethod(editingEntry.paymentMethod);
      setDate(editingEntry.date);
      setNote(editingEntry.note);
    } else {
      setType('income');
      setCategory('cakes');
      setTitle('');
      setAmountText('');
      setPaymentMethod('upi');
      setDate(getTodayISO());
      setNote('');
    }
  }, [open, editingEntry]);

  if (!open) return null;

  const availableCategories = getCategoriesForType(type);

  const handleTypeChange = (nextType: EntryType) => {
    setType(nextType);
    const nextCats = getCategoriesForType(nextType);
    if (!nextCats.some((c) => c.key === category)) {
      setCategory(nextCats[0].key);
    }
  };

  const handleQuickAdd = (delta: number) => {
    const current = Number(amountText) || 0;
    const next = Math.min(MAX_AMOUNT, current + delta);
    setAmountText(String(next));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const numericAmount = Number(amountText);

    if (!trimmedTitle) {
      setError('Please enter a short description for this entry.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > MAX_AMOUNT) {
      setError(`Enter a rupee amount between ₹1 and ₹${MAX_AMOUNT.toLocaleString('en-IN')}.`);
      return;
    }
    if (!date) {
      setError('Please select a transaction date.');
      return;
    }

    try {
      await onSubmit(
        {
          type,
          category,
          title: trimmedTitle.slice(0, MAX_TITLE_LENGTH),
          amount: Math.round(numericAmount * 100) / 100,
          paymentMethod,
          date,
          note: note.trim().slice(0, MAX_NOTE_LENGTH),
        },
        editingEntry?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#221F24]/30 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white h-full overflow-y-auto border-l border-[#E6E9F0] flex flex-col">
        <div className="px-6 py-5 border-b border-[#ECEEF3] flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <div>
            <h2 id="entry-drawer-title" className="font-display text-2xl font-semibold text-[#221F24]">
              {editingEntry ? 'Edit Entry' : 'Log Bakery Entry'}
            </h2>
            <p className="text-xs text-[#5C5866] mt-0.5">
              All figures are recorded in Indian Rupees (₹)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#5C5866] hover:bg-[#F4F5F8] hover:text-[#221F24] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-6 space-y-6 flex-1 flex flex-col">
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4F5F8] rounded-xl">
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-[#EDF7F2] text-[#1B6B4C] border border-[#CDE8D9]'
                  : 'text-[#5C5866] hover:text-[#221F24]'
              }`}
            >
              Income
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-[#FDF0F3] text-[#A83354] border border-[#F3CDD6]'
                  : 'text-[#5C5866] hover:text-[#221F24]'
              }`}
            >
              Expense
            </button>
          </div>

          {/* Visual Category Picker */}
          <div>
            <label className="block text-xs font-semibold text-[#221F24] mb-2.5">
              Category
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {availableCategories.map((cat) => {
                const selected = category === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setCategory(cat.key)}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? `${cat.bgClass} ${cat.borderClass}`
                        : 'bg-white border-[#E6E9F0] hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <CategoryArt category={cat} className="w-11 h-11 rounded-lg" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#221F24] truncate">{cat.shortLabel}</p>
                      <p className="text-[11px] text-[#5C5866] truncate">{cat.label}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="entry-title" className="block text-xs font-semibold text-[#221F24] mb-1.5">
              Description
            </label>
            <input
              id="entry-title"
              type="text"
              value={title}
              maxLength={MAX_TITLE_LENGTH}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'income'
                  ? 'e.g. Truffle Cake & Counter Sales'
                  : 'e.g. Amul Butter & Maida Restock'
              }
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg text-[#221F24] placeholder:text-[#8E8A98] focus:outline-none focus:ring-2 focus:ring-[#524380]/30 focus:border-[#524380]"
            />
          </div>

          {/* Amount in INR */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="entry-amount" className="text-xs font-semibold text-[#221F24]">
                Amount (₹ INR)
              </label>
              <div className="flex items-center gap-1.5">
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickAdd(amt)}
                    className="text-[11px] font-mono-tabular text-[#5C5866] hover:text-[#221F24] px-1.5 py-0.5 rounded bg-[#F4F5F8] hover:bg-[#ECEEF3] transition-colors cursor-pointer"
                  >
                    +₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-tabular text-base font-medium text-[#5C5866]">
                ₹
              </span>
              <input
                id="entry-amount"
                type="number"
                min="1"
                step="0.01"
                max={MAX_AMOUNT}
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                placeholder="0"
                className="w-full pl-8 pr-4 py-2.5 text-base font-mono-tabular font-medium bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg text-[#221F24] placeholder:text-[#8E8A98] focus:outline-none focus:ring-2 focus:ring-[#524380]/30 focus:border-[#524380]"
              />
            </div>
          </div>

          {/* Date & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="entry-date" className="block text-xs font-semibold text-[#221F24] mb-1.5">
                Date
              </label>
              <input
                id="entry-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg text-[#221F24] focus:outline-none focus:ring-2 focus:ring-[#524380]/30 focus:border-[#524380]"
              />
            </div>
            <div>
              <label htmlFor="entry-payment" className="block text-xs font-semibold text-[#221F24] mb-1.5">
                Payment Mode
              </label>
              <select
                id="entry-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg text-[#221F24] focus:outline-none focus:ring-2 focus:ring-[#524380]/30 focus:border-[#524380]"
              >
                {PAYMENT_OPTIONS.map((mode) => (
                  <option key={mode} value={mode}>
                    {PAYMENT_LABELS[mode]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="entry-note" className="text-xs font-semibold text-[#221F24]">
                Notes (optional)
              </label>
              <span className="text-[11px] font-mono-tabular text-[#5C5866]">
                {note.length}/{MAX_NOTE_LENGTH}
              </span>
            </div>
            <textarea
              id="entry-note"
              rows={3}
              maxLength={MAX_NOTE_LENGTH}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Customer name, invoice number, or supplier batch note"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg text-[#221F24] placeholder:text-[#8E8A98] focus:outline-none focus:ring-2 focus:ring-[#524380]/30 focus:border-[#524380] resize-none"
            />
          </div>

          {error && (
            <div className="text-xs text-[#A83354] bg-[#FDF0F3] border border-[#F3CDD6] rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="mt-auto pt-4 border-t border-[#ECEEF3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#5C5866] hover:text-[#221F24] hover:bg-[#F4F5F8] rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#524380] hover:bg-[#43366B] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : editingEntry ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
