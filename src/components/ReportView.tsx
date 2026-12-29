import { useMemo } from 'react';
import { Download, Printer, SlidersHorizontal } from 'lucide-react';
import { BakeryEntry, PAYMENT_LABELS, PaymentMethod } from '../types';
import { CATEGORIES } from '../data/categories';
import { exportEntriesToCSV, formatINR } from '../utils/formatters';
import { CategoryArt } from './CategoryArt';

interface ReportViewProps {
  entries: BakeryEntry[];
  bakeryName: string;
  periodLabel: string;
  monthlyIncomeTarget: number;
  monthlyExpenseBudget: number;
  onOpenSettings: () => void;
}

export function ReportView({
  entries,
  bakeryName,
  periodLabel,
  monthlyIncomeTarget,
  monthlyExpenseBudget,
  onOpenSettings,
}: ReportViewProps) {
  const summary = useMemo(() => {
    const totalIncome = entries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
    const totalExpense = entries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    const netProfit = totalIncome - totalExpense;
    const margin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    const byCategory = CATEGORIES.map((cat) => {
      const catEntries = entries.filter((e) => e.category === cat.key);
      const income = catEntries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
      const expense = catEntries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
      return {
        category: cat,
        count: catEntries.length,
        income,
        expense,
        net: income - expense,
      };
    });

    const incomeCats = byCategory.filter((r) => r.income > 0).sort((a, b) => b.income - a.income);
    const expenseCats = byCategory.filter((r) => r.expense > 0).sort((a, b) => b.expense - a.expense);

    const byPayment = (['upi', 'cash', 'card', 'bank_transfer'] as PaymentMethod[]).map((mode) => {
      const modeEntries = entries.filter((e) => e.paymentMethod === mode);
      const income = modeEntries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
      const expense = modeEntries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
      return { mode, label: PAYMENT_LABELS[mode], income, expense, count: modeEntries.length };
    });

    return { totalIncome, totalExpense, netProfit, margin, incomeCats, expenseCats, byPayment };
  }, [entries]);

  const incomeGoalPct =
    monthlyIncomeTarget > 0 ? Math.min(100, Math.round((summary.totalIncome / monthlyIncomeTarget) * 100)) : 0;
  const expenseBudgetPct =
    monthlyExpenseBudget > 0 ? Math.min(100, Math.round((summary.totalExpense / monthlyExpenseBudget) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Header Sheet */}
      <div className="bg-white border border-[#E6E9F0] rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
        <div>
          <p className="text-xs text-[#5C5866] mb-1">
            Profit &amp; Loss Statement · {periodLabel} · INR (₹)
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#221F24]">{bakeryName}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#221F24] bg-white border border-[#E6E9F0] hover:bg-[#FAFBFD] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Targets
          </button>
          <button
            type="button"
            onClick={() => exportEntriesToCSV(entries, bakeryName)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#221F24] bg-[#EDF7F2] border border-[#CDE8D9] hover:bg-[#E1F2E9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#524380] hover:bg-[#43366B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* Executive P&L Totals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#EDF7F2] border border-[#CDE8D9] rounded-2xl p-6">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs font-medium text-[#1B6B4C]">Total Income</span>
            <span className="text-xs font-mono-tabular text-[#1B6B4C]">
              {incomeGoalPct}% of {formatINR(monthlyIncomeTarget)} target
            </span>
          </div>
          <p className="font-mono-tabular text-3xl font-semibold text-[#1B6B4C] mt-2">
            {formatINR(summary.totalIncome, true)}
          </p>
          <div className="h-2 bg-white/80 rounded-full mt-4 overflow-hidden">
            <div
              className="h-full bg-[#7CC9A6] rounded-full transition-all"
              style={{ width: `${incomeGoalPct}%` }}
            />
          </div>
        </div>

        <div className="bg-[#FDF0F3] border border-[#F3CDD6] rounded-2xl p-6">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs font-medium text-[#A83354]">Total Expenses</span>
            <span className="text-xs font-mono-tabular text-[#A83354]">
              {expenseBudgetPct}% of {formatINR(monthlyExpenseBudget)} budget
            </span>
          </div>
          <p className="font-mono-tabular text-3xl font-semibold text-[#A83354] mt-2">
            {formatINR(summary.totalExpense, true)}
          </p>
          <div className="h-2 bg-white/80 rounded-full mt-4 overflow-hidden">
            <div
              className="h-full bg-[#E999AD] rounded-full transition-all"
              style={{ width: `${expenseBudgetPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Breakdown Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income Lines */}
        <div className="bg-white border border-[#E6E9F0] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#ECEEF3] flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#221F24]">Income by Category</h3>
            <span className="font-mono-tabular text-sm font-semibold text-[#1B6B4C]">
              {formatINR(summary.totalIncome)}
            </span>
          </div>
          {summary.incomeCats.length === 0 ? (
            <p className="p-6 text-sm text-[#5C5866]">No income recorded for this period.</p>
          ) : (
            <div className="divide-y divide-[#ECEEF3]">
              {summary.incomeCats.map(({ category, count, income }) => {
                const share = summary.totalIncome > 0 ? Math.round((income / summary.totalIncome) * 100) : 0;
                return (
                  <div key={category.key} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryArt category={category} className="w-10 h-10 rounded-lg" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#221F24] truncate">{category.label}</p>
                        <p className="text-xs text-[#5C5866]">
                          {count} {count === 1 ? 'entry' : 'entries'} · {share}% share
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-sm font-semibold text-[#1B6B4C] shrink-0">
                      {formatINR(income)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Expense Lines */}
        <div className="bg-white border border-[#E6E9F0] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#ECEEF3] flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#221F24]">Expenses by Category</h3>
            <span className="font-mono-tabular text-sm font-semibold text-[#A83354]">
              {formatINR(summary.totalExpense)}
            </span>
          </div>
          {summary.expenseCats.length === 0 ? (
            <p className="p-6 text-sm text-[#5C5866]">No expenses recorded for this period.</p>
          ) : (
            <div className="divide-y divide-[#ECEEF3]">
              {summary.expenseCats.map(({ category, count, expense }) => {
                const share = summary.totalExpense > 0 ? Math.round((expense / summary.totalExpense) * 100) : 0;
                return (
                  <div key={category.key} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryArt category={category} className="w-10 h-10 rounded-lg" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#221F24] truncate">{category.label}</p>
                        <p className="text-xs text-[#5C5866]">
                          {count} {count === 1 ? 'entry' : 'entries'} · {share}% share
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-sm font-semibold text-[#A83354] shrink-0">
                      {formatINR(expense)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Payment Mode Settlement Table */}
      <div className="bg-white border border-[#E6E9F0] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ECEEF3] flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#221F24]">Payment Mode Summary</h3>
          <span className="text-xs text-[#5C5866]">
            Net Profit Margin: <span className="font-mono-tabular font-semibold text-[#221F24]">{summary.margin.toFixed(1)}%</span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#FAFBFD] text-left text-xs text-[#5C5866] border-b border-[#ECEEF3]">
                <th className="py-3 px-6 font-medium">Payment Mode</th>
                <th className="py-3 px-6 font-medium text-right">Entries</th>
                <th className="py-3 px-6 font-medium text-right">Collected</th>
                <th className="py-3 px-6 font-medium text-right">Paid Out</th>
                <th className="py-3 px-6 font-medium text-right">Net Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEF3]">
              {summary.byPayment.map((row) => {
                const net = row.income - row.expense;
                return (
                  <tr key={row.mode} className="hover:bg-[#FAFBFD] transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#221F24]">{row.label}</td>
                    <td className="py-3.5 px-6 text-right font-mono-tabular text-[#5C5866]">{row.count}</td>
                    <td className="py-3.5 px-6 text-right font-mono-tabular text-[#1B6B4C]">
                      {formatINR(row.income)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono-tabular text-[#A83354]">
                      {formatINR(row.expense)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono-tabular font-semibold text-[#221F24]">
                      {formatINR(net)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Net Result Strip */}
      <div className="bg-[#F3EFFA] border border-[#DDD3F0] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#524380]">Net Operating Profit ({periodLabel})</p>
          <p className="text-xs text-[#5C5866] mt-0.5">
            {summary.netProfit >= 0 ? 'Healthy surplus for reinvestment & seasonal inventory' : 'Expenses currently exceed income for this period'}
          </p>
        </div>
        <p className="font-mono-tabular text-3xl font-semibold text-[#221F24]">
          {formatINR(summary.netProfit, true)}
        </p>
      </div>
    </div>
  );
}
