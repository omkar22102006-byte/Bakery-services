import { useMemo, useState } from 'react';
import { Pencil, Search, Trash2, X } from 'lucide-react';
import { BakeryEntry, CategoryKey, EntryType, PAYMENT_LABELS, PaymentMethod } from '../types';
import { getCategoryMeta } from '../data/categories';
import { formatDisplayDate, formatINR } from '../utils/formatters';
import { CategoryArt } from './CategoryArt';

interface LedgerTableProps {
  entries: BakeryEntry[];
  loading: boolean;
  selectedCategory: CategoryKey | 'all';
  onClearCategory: () => void;
  onEdit: (entry: BakeryEntry) => void;
  onDelete: (entryId: string) => Promise<void>;
  onAddNew: () => void;
  showLoadSamplesButton?: boolean;
  loadingSamples?: boolean;
  onLoadSamples?: () => Promise<void>;
  compact?: boolean;
}

export function LedgerTable({
  entries,
  loading,
  selectedCategory,
  onClearCategory,
  onEdit,
  onDelete,
  onAddNew,
  showLoadSamplesButton = false,
  loadingSamples = false,
  onLoadSamples,
  compact = false,
}: LedgerTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | EntryType>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (typeFilter !== 'all' && entry.type !== typeFilter) return false;
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) return false;
      if (paymentFilter !== 'all' && entry.paymentMethod !== paymentFilter) return false;
      if (q) {
        const catLabel = getCategoryMeta(entry.category).label.toLowerCase();
        const matchTitle = entry.title.toLowerCase().includes(q);
        const matchNote = entry.note.toLowerCase().includes(q);
        const matchCat = catLabel.includes(q);
        if (!matchTitle && !matchNote && !matchCat) return false;
      }
      return true;
    });
  }, [entries, searchQuery, typeFilter, selectedCategory, paymentFilter]);

  const displayed = compact ? filtered.slice(0, 6) : filtered;

  const filteredNet = useMemo(() => {
    return filtered.reduce((sum, e) => sum + (e.type === 'income' ? e.amount : -e.amount), 0);
  }, [filtered]);

  const handleDeleteClick = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="bg-white border border-[#E6E9F0] rounded-2xl overflow-hidden">
      {/* Toolbar */}
      <div className="p-5 border-b border-[#ECEEF3] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-semibold text-[#221F24]">
            {compact ? 'Recent Entries' : 'Bakery Ledger'}
          </h2>
          <span className="text-xs text-[#5C5866] font-mono-tabular">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'} · Net {formatINR(filteredNet)}
          </span>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={onClearCategory}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#524380] bg-[#F3EFFA] px-2.5 py-1 rounded-md hover:bg-[#E7E0F6] transition-colors cursor-pointer"
            >
              {getCategoryMeta(selectedCategory).label}
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Type segmented control */}
          <div className="flex items-center gap-1 p-1 bg-[#F4F5F8] rounded-lg">
            {(['all', 'income', 'expense'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  typeFilter === tab
                    ? 'bg-white text-[#221F24] shadow-xs'
                    : 'text-[#5C5866] hover:text-[#221F24]'
                }`}
              >
                {tab === 'all' ? 'All' : tab === 'income' ? 'Income' : 'Expenses'}
              </button>
            ))}
          </div>

          {!compact && (
            <>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentMethod)}
                aria-label="Filter by payment mode"
                className="px-3 py-2 text-xs bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg text-[#221F24] focus:outline-none focus:ring-2 focus:ring-[#524380]/30"
              >
                <option value="all">All Payments</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#5C5866] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search entries..."
                  className="pl-8 pr-3 py-2 text-xs bg-[#FAFBFD] border border-[#E6E9F0] rounded-lg text-[#221F24] placeholder:text-[#8E8A98] w-48 focus:outline-none focus:ring-2 focus:ring-[#524380]/30"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {loading ? (
        <div className="divide-y divide-[#ECEEF3]">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
              <div className="flex items-center gap-3.5 flex-1">
                <div className="w-11 h-11 rounded-xl bg-[#F2F3F7]" />
                <div className="space-y-2 flex-1 max-w-xs">
                  <div className="h-3.5 bg-[#F2F3F7] rounded w-3/4" />
                  <div className="h-2.5 bg-[#F2F3F7] rounded w-1/2" />
                </div>
              </div>
              <div className="h-4 bg-[#F2F3F7] rounded w-20" />
            </div>
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <p className="font-display text-lg font-semibold text-[#221F24] mb-1.5">
            {entries.length === 0 ? 'Your bakery ledger is empty' : 'No matching entries found'}
          </p>
          <p className="text-sm text-[#5C5866] max-w-md mx-auto mb-6">
            {entries.length === 0
              ? 'Log your first cake sale or ingredient purchase in rupees, or load 10 realistic sample entries to explore the charts.'
              : 'Try clearing your search or category filter to view more entries.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onAddNew}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#524380] hover:bg-[#43366B] rounded-lg transition-colors cursor-pointer"
            >
              Log First Entry
            </button>
            {showLoadSamplesButton && onLoadSamples && entries.length === 0 && (
              <button
                type="button"
                disabled={loadingSamples}
                onClick={() => void onLoadSamples()}
                className="px-5 py-2.5 text-xs font-semibold text-[#1B6B4C] bg-[#EDF7F2] border border-[#CDE8D9] hover:bg-[#E1F2E9] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {loadingSamples ? 'Loading samples...' : 'Load Sample Entries'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-[#ECEEF3]">
          {displayed.map((entry) => {
            const cat = getCategoryMeta(entry.category);
            const isIncome = entry.type === 'income';
            const isConfirming = confirmDeleteId === entry.id;

            return (
              <div
                key={entry.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFBFD] transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <CategoryArt category={cat} className="w-11 h-11 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#221F24] truncate">{entry.title}</p>
                    <p className="text-xs text-[#5C5866] mt-0.5 truncate">
                      {cat.label} · {PAYMENT_LABELS[entry.paymentMethod]} · {formatDisplayDate(entry.date)}
                      {entry.note ? ` · ${entry.note}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-[58px] sm:pl-0">
                  <div className="text-right">
                    <p
                      className={`font-mono-tabular text-sm font-semibold ${
                        isIncome ? 'text-[#1B6B4C]' : 'text-[#A83354]'
                      }`}
                    >
                      {isIncome ? '+' : '−'}
                      {formatINR(entry.amount)}
                    </p>
                    <p className="text-[11px] text-[#5C5866]">
                      {isIncome ? 'Income' : 'Expense'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(entry)}
                      aria-label={`Edit ${entry.title}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C5866] hover:text-[#221F24] hover:bg-[#ECEEF3] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingId === entry.id}
                          onClick={() => void handleDeleteClick(entry.id)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#A83354] hover:bg-[#8E2A46] rounded-md whitespace-nowrap cursor-pointer"
                        >
                          {deletingId === entry.id ? '...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 text-[11px] font-medium text-[#5C5866] hover:bg-[#ECEEF3] rounded-md cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        aria-label={`Delete ${entry.title}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C5866] hover:text-[#A83354] hover:bg-[#FDF0F3] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
