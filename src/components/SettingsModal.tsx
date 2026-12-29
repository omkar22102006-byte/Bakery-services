import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { MAX_BAKERY_NAME_LENGTH, MAX_TARGET_AMOUNT } from '../types';

interface SettingsModalProps {
  open: boolean;
  bakeryName: string;
  monthlyIncomeTarget: number;
  monthlyExpenseBudget: number;
  saving: boolean;
  onClose: () => void;
  onSave: (values: {
    bakeryName: string;
    monthlyIncomeTarget: number;
    monthlyExpenseBudget: number;
  }) => Promise<void>;
}

export function SettingsModal({
  open,
  bakeryName,
  monthlyIncomeTarget,
  monthlyExpenseBudget,
  saving,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [name, setName] = useState(bakeryName);
  const [incomeTarget, setIncomeTarget] = useState(String(monthlyIncomeTarget));
  const [expenseBudget, setExpenseBudget] = useState(String(monthlyExpenseBudget));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(bakeryName);
    setIncomeTarget(String(monthlyIncomeTarget));
    setExpenseBudget(String(monthlyExpenseBudget));
    setError(null);
  }, [open, bakeryName, monthlyIncomeTarget, monthlyExpenseBudget]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Bakery name cannot be empty.');
      return;
    }
    try {
      await onSave({
        bakeryName: cleanName.slice(0, MAX_BAKERY_NAME_LENGTH),
        monthlyIncomeTarget: Math.max(0, Math.min(MAX_TARGET_AMOUNT, Number(incomeTarget) || 0)),
        monthlyExpenseBudget: Math.max(0, Math.min(MAX_TARGET_AMOUNT, Number(expenseBudget) || 0)),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update targets.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#221F24]/30 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E6E9F0] rounded-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ECEEF3] flex items-center justify-between">
          <h2 id="settings-title" className="font-display text-xl font-semibold text-[#221F24]">
            Bakery Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5C5866] hover:bg-[#F4F5F8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="bakery-name" className="block text-xs font-semibold text-[#221F24] mb-1.5">
              Bakery Name
            </label>
            <input
              id="bakery-name"
              type="text"
              value={name}
              maxLength={MAX_BAKERY_NAME_LENGTH}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#524380]/30 focus:border-[#524380]"
            />
          </div>

          <div>
            <label htmlFor="income-target" className="block text-xs font-semibold text-[#221F24] mb-1.5">
              Monthly Income Target (₹)
            </label>
            <input
              id="income-target"
              type="number"
              min="0"
              max={MAX_TARGET_AMOUNT}
              value={incomeTarget}
              onChange={(e) => setIncomeTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#524380]/30 focus:border-[#524380]"
            />
          </div>

          <div>
            <label htmlFor="expense-budget" className="block text-xs font-semibold text-[#221F24] mb-1.5">
              Monthly Expense Budget (₹)
            </label>
            <input
              id="expense-budget"
              type="number"
              min="0"
              max={MAX_TARGET_AMOUNT}
              value={expenseBudget}
              onChange={(e) => setExpenseBudget(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#524380]/30 focus:border-[#524380]"
            />
          </div>

          {error && (
            <p className="text-xs text-[#A83354] bg-[#FDF0F3] border border-[#F3CDD6] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#5C5866] hover:bg-[#F4F5F8] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#524380] hover:bg-[#43366B] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
