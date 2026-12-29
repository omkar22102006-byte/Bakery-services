import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BakeryEntry, EntryType } from '../types';
import { getCategoryMeta } from '../data/categories';
import { formatINR, formatINRCompact, formatShortDate } from '../utils/formatters';

interface OverviewChartsProps {
  entries: BakeryEntry[];
}

export function OverviewCharts({ entries }: OverviewChartsProps) {
  const [mixType, setMixType] = useState<EntryType>('income');

  const dailyData = useMemo(() => {
    const map = new Map<string, { date: string; label: string; income: number; expense: number }>();
    entries.forEach((entry) => {
      const existing = map.get(entry.date) ?? {
        date: entry.date,
        label: formatShortDate(entry.date),
        income: 0,
        expense: 0,
      };
      if (entry.type === 'income') {
        existing.income += entry.amount;
      } else {
        existing.expense += entry.amount;
      }
      map.set(entry.date, existing);
    });
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10);
  }, [entries]);

  const mixData = useMemo(() => {
    const totals = new Map<string, { key: string; name: string; value: number; color: string }>();
    entries
      .filter((e) => e.type === mixType)
      .forEach((e) => {
        const meta = getCategoryMeta(e.category);
        const current = totals.get(meta.key) ?? {
          key: meta.key,
          name: meta.label,
          value: 0,
          color: meta.chartColor,
        };
        current.value += e.amount;
        totals.set(meta.key, current);
      });
    return Array.from(totals.values()).sort((a, b) => b.value - a.value);
  }, [entries, mixType]);

  const mixTotal = useMemo(() => mixData.reduce((sum, item) => sum + item.value, 0), [mixData]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Daily Cashflow Bar Chart */}
      <div className="lg:col-span-7 bg-white border border-[#E6E9F0] rounded-2xl p-6 flex flex-col">
        <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#221F24]">
              Daily Cashflow
            </h2>
            <p className="text-xs text-[#5C5866] mt-1">
              Income versus expenses across active days in rupees
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#5C5866]">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="w-3 h-3 rounded-sm bg-[#7CC9A6]" aria-hidden="true" />
              Income
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="w-3 h-3 rounded-sm bg-[#E999AD]" aria-hidden="true" />
              Expenses
            </span>
          </div>
        </div>

        <div className="h-[270px] w-full">
          {dailyData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-[#5C5866] bg-[#FAFBFD] rounded-xl">
              Add entries to chart daily rupee cashflow.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} barGap={6} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF3" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5C5866', fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5C5866', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickFormatter={(val) => formatINRCompact(Number(val))}
                  width={56}
                />
                <Tooltip
                  cursor={{ fill: '#F6F7FA' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    return (
                      <div className="bg-white border border-[#E6E9F0] rounded-xl px-3.5 py-2.5 shadow-sm text-xs">
                        <p className="font-semibold text-[#221F24] mb-1.5">{label}</p>
                        {payload.map((item) => (
                          <div key={String(item.dataKey)} className="flex items-center justify-between gap-5 py-0.5">
                            <span className="text-[#5C5866] capitalize">{String(item.name)}</span>
                            <span className="font-mono-tabular font-medium text-[#221F24]">
                              {formatINR(Number(item.value))}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Bar dataKey="income" name="Income" fill="#7CC9A6" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="expense" name="Expenses" fill="#E999AD" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Category Share Donut */}
      <div className="lg:col-span-5 bg-white border border-[#E6E9F0] rounded-2xl p-6 flex flex-col">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#221F24]">
              Category Mix
            </h2>
            <p className="text-xs text-[#5C5866] mt-1">
              Share of total {mixType === 'income' ? 'sales' : 'costs'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F4F5F8] rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setMixType('income')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mixType === 'income'
                  ? 'bg-white text-[#1B6B4C] shadow-xs'
                  : 'text-[#5C5866] hover:text-[#221F24]'
              }`}
            >
              Income
            </button>
            <button
              type="button"
              onClick={() => setMixType('expense')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mixType === 'expense'
                  ? 'bg-white text-[#A83354] shadow-xs'
                  : 'text-[#5C5866] hover:text-[#221F24]'
              }`}
            >
              Expenses
            </button>
          </div>
        </div>

        {mixData.length === 0 ? (
          <div className="flex-1 min-h-[240px] flex items-center justify-center text-sm text-[#5C5866] bg-[#FAFBFD] rounded-xl">
            No {mixType} entries in this period yet.
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="relative h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mixData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={2.5}
                    strokeWidth={0}
                  >
                    {mixData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown) => formatINR(Number(value))}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E6E9F0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[11px] text-[#5C5866]">Total</span>
                <span className="font-mono-tabular text-base font-semibold text-[#221F24]">
                  {formatINRCompact(mixTotal)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#ECEEF3]">
              {mixData.map((item) => {
                const pct = mixTotal > 0 ? Math.round((item.value / mixTotal) * 100) : 0;
                return (
                  <div key={item.key} className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="text-[#221F24] truncate">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono-tabular">
                      <span className="text-[#5C5866]">{pct}%</span>
                      <span className="font-medium text-[#221F24] w-20 text-right">
                        {formatINR(item.value)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
