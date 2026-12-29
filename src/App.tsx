import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  LogOut,
  Plus,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  ActiveTab,
  BakeryEntry,
  BakeryProfile,
  CategoryKey,
  EntryFormPayload,
  PeriodFilter,
} from './types';
import { CATEGORIES, HERO_BAKERY_IMAGE } from './data/categories';
import {
  buildSampleEntries,
  DEFAULT_BAKERY_NAME,
  DEFAULT_EXPENSE_BUDGET,
  DEFAULT_INCOME_TARGET,
} from './data/sampleEntries';
import { filterByPeriod, formatINR, formatINRCompact } from './utils/formatters';
import {
  addBakeryEntry,
  deleteBakeryEntry,
  loadOrCreateBakeryProfile,
  saveBakeryProfile,
  seedSampleEntriesBatch,
  subscribeEntries,
  updateBakeryEntry,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider, useAuth } from './components/FirebaseProvider';
import { CategoryArt } from './components/CategoryArt';
import { OverviewCharts } from './components/OverviewCharts';
import { LedgerTable } from './components/LedgerTable';
import { EntryDrawer } from './components/EntryDrawer';
import { ReportView } from './components/ReportView';
import { SettingsModal } from './components/SettingsModal';

const PERIOD_OPTIONS: Array<{ key: PeriodFilter; label: string }> = [
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'quarter', label: '90 Days' },
  { key: 'all', label: 'All Time' },
];

const NAV_ITEMS: Array<{ key: ActiveTab; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'ledger', label: 'Ledger' },
  { key: 'categories', label: 'Categories' },
  { key: 'report', label: 'P&L Report' },
];

function BakeryWorkspace() {
  const { user, authReady, signingIn, authError, signIn, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [period, setPeriod] = useState<PeriodFilter>('month');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey | 'all'>('all');

  const [previewEntries, setPreviewEntries] = useState<BakeryEntry[]>(() => buildSampleEntries('preview'));
  const [cloudEntries, setCloudEntries] = useState<BakeryEntry[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const [profile, setProfile] = useState<BakeryProfile>({
    ownerId: 'preview',
    bakeryName: DEFAULT_BAKERY_NAME,
    monthlyIncomeTarget: DEFAULT_INCOME_TARGET,
    monthlyExpenseBudget: DEFAULT_EXPENSE_BUDGET,
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<BakeryEntry | null>(null);
  const [savingEntry, setSavingEntry] = useState(false);
  const [loadingSamples, setLoadingSamples] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [heroFailed, setHeroFailed] = useState(false);

  const isCloudMode = Boolean(authReady && user);
  const entries = isCloudMode ? cloudEntries : previewEntries;

  // Load profile and subscribe to real-time Firestore ledger when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setCloudEntries([]);
      setLoadingCloud(false);
      setDbError(null);
      setProfile({
        ownerId: 'preview',
        bakeryName: DEFAULT_BAKERY_NAME,
        monthlyIncomeTarget: DEFAULT_INCOME_TARGET,
        monthlyExpenseBudget: DEFAULT_EXPENSE_BUDGET,
      });
      return;
    }

    let active = true;
    setLoadingCloud(true);
    setDbError(null);

    loadOrCreateBakeryProfile(user.uid)
      .then((loaded) => {
        if (active) setProfile(loaded);
      })
      .catch((err) => {
        if (active) setDbError(err instanceof Error ? err.message : 'Could not load bakery profile.');
      });

    const unsubscribe = subscribeEntries(
      user.uid,
      (rows) => {
        if (!active) return;
        setCloudEntries(rows);
        setLoadingCloud(false);
      },
      (err) => {
        if (!active) return;
        setDbError(err.message);
        setLoadingCloud(false);
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authReady, user?.uid]);

  const periodEntries = useMemo(() => filterByPeriod(entries, period), [entries, period]);
  const periodLabel = PERIOD_OPTIONS.find((p) => p.key === period)?.label ?? 'This Month';

  const stats = useMemo(() => {
    const income = periodEntries.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
    const expense = periodEntries.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    const net = income - expense;
    const margin = income > 0 ? (net / income) * 100 : 0;
    const incomeCount = periodEntries.filter((e) => e.type === 'income').length;
    const expenseCount = periodEntries.filter((e) => e.type === 'expense').length;
    return { income, expense, net, margin, incomeCount, expenseCount };
  }, [periodEntries]);

  const categoryTotals = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const matching = periodEntries.filter((e) => e.category === cat.key);
      const total = matching.reduce((s, e) => s + e.amount, 0);
      return { meta: cat, count: matching.length, total };
    });
  }, [periodEntries]);

  const handleOpenAdd = () => {
    setEditingEntry(null);
    setDrawerOpen(true);
  };

  const handleOpenEdit = (entry: BakeryEntry) => {
    setEditingEntry(entry);
    setDrawerOpen(true);
  };

  const handleSaveEntry = async (payload: EntryFormPayload, editId?: string) => {
    setSavingEntry(true);
    try {
      if (isCloudMode && user) {
        if (editId) {
          await updateBakeryEntry(user.uid, editId, payload);
        } else {
          await addBakeryEntry(user.uid, payload);
        }
      } else {
        if (editId) {
          setPreviewEntries((prev) =>
            prev.map((item) => (item.id === editId ? { ...item, ...payload } : item)),
          );
        } else {
          const nextEntry: BakeryEntry = {
            id: `local-${Date.now()}`,
            ownerId: 'preview',
            ...payload,
          };
          setPreviewEntries((prev) => [nextEntry, ...prev]);
        }
      }
    } finally {
      setSavingEntry(false);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (isCloudMode && user) {
      await deleteBakeryEntry(user.uid, entryId);
    } else {
      setPreviewEntries((prev) => prev.filter((item) => item.id !== entryId));
    }
  };

  const handleLoadSamples = async () => {
    if (!isCloudMode || !user) return;
    setLoadingSamples(true);
    try {
      await seedSampleEntriesBatch(user.uid);
    } finally {
      setLoadingSamples(false);
    }
  };

  const handleSaveSettings = async (values: {
    bakeryName: string;
    monthlyIncomeTarget: number;
    monthlyExpenseBudget: number;
  }) => {
    setSavingSettings(true);
    try {
      if (isCloudMode && user) {
        await saveBakeryProfile(user.uid, values);
      }
      setProfile((prev) => ({ ...prev, ...values }));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCategoryCardClick = (catKey: CategoryKey) => {
    setSelectedCategory((prev) => (prev === catKey ? 'all' : catKey));
    setActiveTab('ledger');
  };

  const targetProgress =
    profile.monthlyIncomeTarget > 0
      ? Math.min(100, Math.round((stats.income / profile.monthlyIncomeTarget) * 100))
      : 0;

  return (
    <div className="min-h-screen bg-[#FAFBFD] text-[#221F24] flex flex-col">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E6E9F0]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-xl font-semibold tracking-tight text-[#221F24] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {profile.bakeryName}
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5866]">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#524380] text-[#221F24]'
                      : 'border-transparent hover:text-[#221F24]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#524380] hover:bg-[#43366B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Log Entry
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav className="md:hidden border-t border-[#ECEEF3] px-4 flex items-center gap-4 overflow-x-auto text-xs font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`py-3 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'border-[#524380] text-[#221F24]' : 'border-transparent text-[#5C5866]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="print-container flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8">
        {/* Workspace Control Bar (Period switcher + Account Sync) */}
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#F1F2F6] rounded-xl w-fit overflow-x-auto max-w-full">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPeriod(opt.key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  period === opt.key
                    ? 'bg-white text-[#221F24] shadow-xs'
                    : 'text-[#5C5866] hover:text-[#221F24]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[#5C5866] hover:text-[#221F24] hover:bg-[#F1F2F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Targets
            </button>

            {isCloudMode && user ? (
              <div className="flex items-center gap-3 pl-3 border-l border-[#E6E9F0]">
                <span className="text-[#5C5866] truncate max-w-[180px]">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E6E9F0] text-[#221F24] hover:bg-[#FAFBFD] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 pl-3 border-l border-[#E6E9F0]">
                <span className="text-[#5C5866] whitespace-nowrap">Preview mode</span>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void signIn()}
                  className="px-3.5 py-1.5 rounded-lg bg-white border border-[#DDD3F0] text-[#524380] font-semibold hover:bg-[#F3EFFA] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {signingIn ? 'Connecting...' : 'Sign in to save'}
                </button>
              </div>
            )}
          </div>
        </div>

        {(authError || dbError) && (
          <div className="no-print bg-[#FDF0F3] border border-[#F3CDD6] text-[#A83354] text-xs px-4 py-3 rounded-xl">
            {authError || 'Could not sync with database right now. Please try signing in again or refreshing.'}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <>
            {/* Editorial Pastel Hero Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 bg-[#F3EFFA] border border-[#DDD3F0] rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs font-medium text-[#524380]">
                    Bakery Accounts · {periodLabel} · Indian Rupees (₹)
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#221F24] leading-[1.12] mt-3 [text-wrap:balance]">
                    Sweet margins, calmly balanced.
                  </h1>
                  <p className="text-sm text-[#5C5866] mt-3 leading-relaxed max-w-[38ch]">
                    Track every cake order, sourdough bake, butter restock, and pastel box purchase in one uncluttered rupee ledger.
                  </p>
                </div>

                <div className="pt-5 border-t border-[#DDD3F0] space-y-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs font-medium text-[#524380]">Net Operating Profit</span>
                    <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#221F24]">
                      {formatINR(stats.net)}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#5C5866]">
                      <span>Revenue goal progress</span>
                      <span className="font-mono-tabular font-medium text-[#221F24]">
                        {targetProgress}% of {formatINRCompact(profile.monthlyIncomeTarget)}
                      </span>
                    </div>
                    <div className="h-2 bg-white/80 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#7CC9A6] rounded-full transition-all"
                        style={{ width: `${targetProgress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 relative min-h-[280px] lg:min-h-[340px] rounded-3xl overflow-hidden border border-[#E6E9F0] bg-[#EDF7F2]">
                {!heroFailed ? (
                  <img
                    src={HERO_BAKERY_IMAGE}
                    alt="Artisan pastel patisserie display with strawberry cake, pistachio macarons, croissants, and sourdough loaf"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroFailed(true)}
                    className="w-full h-full object-cover lg:absolute lg:inset-0"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#EDF7F2] via-[#FDF0F3] to-[#F3EFFA] p-8 text-center">
                    <p className="font-display text-2xl text-[#524380]">{profile.bakeryName}</p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#221F24]/75 via-[#221F24]/30 to-transparent p-6 sm:p-7 flex flex-wrap items-end justify-between gap-4">
                  <div className="text-white">
                    <p className="text-xs text-white/85">Active Snapshot · {periodLabel}</p>
                    <p className="font-display text-xl font-semibold mt-0.5">
                      {stats.incomeCount} sales · {stats.expenseCount} expense entries
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('report')}
                    className="px-4 py-2 text-xs font-semibold text-[#221F24] bg-white/95 hover:bg-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open P&amp;L Report
                  </button>
                </div>
              </div>
            </section>

            {/* 4-Column Flat KPI Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#EDF7F2] border border-[#CDE8D9] rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#1B6B4C]">
                  <span>Total Income</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <p className="font-mono-tabular text-2xl font-semibold text-[#1B6B4C] mt-3">
                  {formatINR(stats.income)}
                </p>
                <p className="text-xs text-[#2B6E54]/80 mt-1.5">
                  {stats.incomeCount} {stats.incomeCount === 1 ? 'sale' : 'sales'} recorded
                </p>
              </div>

              <div className="bg-[#FDF0F3] border border-[#F3CDD6] rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#A83354]">
                  <span>Total Expenses</span>
                  <ArrowDownRight className="w-4 h-4" />
                </div>
                <p className="font-mono-tabular text-2xl font-semibold text-[#A83354] mt-3">
                  {formatINR(stats.expense)}
                </p>
                <p className="text-xs text-[#9B3150]/80 mt-1.5">
                  {stats.expenseCount} {stats.expenseCount === 1 ? 'bill' : 'bills'} paid
                </p>
              </div>

              <div className="bg-white border border-[#E6E9F0] rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#5C5866]">
                  <span>Net Profit</span>
                  <TrendingUp className="w-4 h-4 text-[#524380]" />
                </div>
                <p className="font-mono-tabular text-2xl font-semibold text-[#221F24] mt-3">
                  {formatINR(stats.net)}
                </p>
                <p className="text-xs text-[#5C5866] mt-1.5">
                  {stats.net >= 0 ? 'Operating surplus' : 'Operating deficit'}
                </p>
              </div>

              <div className="bg-[#FEF8EB] border border-[#F2E1B8] rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#875813]">
                  <span>Profit Margin</span>
                  <span className="font-mono-tabular">INR</span>
                </div>
                <p className="font-mono-tabular text-2xl font-semibold text-[#875813] mt-3">
                  {stats.margin.toFixed(1)}%
                </p>
                <p className="text-xs text-[#875813]/80 mt-1.5">
                  Target budget {formatINRCompact(profile.monthlyExpenseBudget)}
                </p>
              </div>
            </section>

            {/* Charts */}
            <OverviewCharts entries={periodEntries} />

            {/* Iconic Category Gallery Strip */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#221F24]">
                    Iconic Categories
                  </h2>
                  <p className="text-xs text-[#5C5866] mt-0.5">
                    Select any bakery category to inspect its rupee transactions
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('categories')}
                  className="text-xs font-semibold text-[#524380] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View all 8
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {categoryTotals
                  .filter((c) => Boolean(c.meta.image))
                  .map(({ meta, count, total }) => (
                    <button
                      key={meta.key}
                      type="button"
                      onClick={() => handleCategoryCardClick(meta.key)}
                      className={`group text-left rounded-2xl border overflow-hidden transition-transform hover:-translate-y-0.5 cursor-pointer bg-white ${meta.borderClass}`}
                    >
                      <div className="aspect-square w-full overflow-hidden">
                        <CategoryArt category={meta} className="w-full h-full rounded-none" />
                      </div>
                      <div className="p-3.5">
                        <p className="text-xs font-semibold text-[#221F24] truncate">{meta.label}</p>
                        <p className="text-[11px] text-[#5C5866] mt-0.5">
                          {meta.defaultType === 'income' ? 'Income' : 'Expense'} · {count}{' '}
                          {count === 1 ? 'entry' : 'entries'}
                        </p>
                        <p className={`font-mono-tabular text-sm font-semibold mt-1.5 ${meta.inkClass}`}>
                          {formatINR(total)}
                        </p>
                      </div>
                    </button>
                  ))}
              </div>
            </section>

            {/* Recent Entries Ledger */}
            <section className="space-y-3">
              <LedgerTable
                entries={periodEntries}
                loading={loadingCloud}
                selectedCategory={selectedCategory}
                onClearCategory={() => setSelectedCategory('all')}
                onEdit={handleOpenEdit}
                onDelete={handleDeleteEntry}
                onAddNew={handleOpenAdd}
                showLoadSamplesButton={isCloudMode}
                loadingSamples={loadingSamples}
                onLoadSamples={handleLoadSamples}
                compact
              />
              {periodEntries.length > 6 && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => setActiveTab('ledger')}
                    className="text-xs font-semibold text-[#524380] hover:underline cursor-pointer"
                  >
                    View all {periodEntries.length} entries →
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {/* LEDGER TAB */}
        {activeTab === 'ledger' && (
          <LedgerTable
            entries={periodEntries}
            loading={loadingCloud}
            selectedCategory={selectedCategory}
            onClearCategory={() => setSelectedCategory('all')}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteEntry}
            onAddNew={handleOpenAdd}
            showLoadSamplesButton={isCloudMode}
            loadingSamples={loadingSamples}
            onLoadSamples={handleLoadSamples}
          />
        )}

        {/* CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-3xl font-semibold text-[#221F24]">
                Bakery Categories
              </h1>
              <p className="text-sm text-[#5C5866] mt-1">
                Visual income streams and operating cost buckets for {periodLabel.toLowerCase()}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {categoryTotals.map(({ meta, count, total }) => (
                <button
                  key={meta.key}
                  type="button"
                  onClick={() => handleCategoryCardClick(meta.key)}
                  className={`text-left rounded-2xl border overflow-hidden bg-white transition-transform hover:-translate-y-0.5 cursor-pointer ${meta.borderClass}`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    <CategoryArt category={meta} className="w-full h-full rounded-none" />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[#5C5866]">
                      {meta.defaultType === 'income' ? 'Income Stream' : 'Cost Bucket'} · {count}{' '}
                      {count === 1 ? 'entry' : 'entries'}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#221F24] mt-1">
                      {meta.label}
                    </h3>
                    <p className="text-xs text-[#5C5866] mt-1 leading-relaxed">
                      {meta.description}
                    </p>
                    <p className={`font-mono-tabular text-lg font-semibold mt-3 ${meta.inkClass}`}>
                      {formatINR(total)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* P&L REPORT TAB */}
        {activeTab === 'report' && (
          <ReportView
            entries={periodEntries}
            bakeryName={profile.bakeryName}
            periodLabel={periodLabel}
            monthlyIncomeTarget={profile.monthlyIncomeTarget}
            monthlyExpenseBudget={profile.monthlyExpenseBudget}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}
      </main>

      <footer className="no-print border-t border-[#ECEEF3] mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5C5866]">
          <span className="font-display text-sm text-[#221F24]">{profile.bakeryName}</span>
          <span>All figures recorded in Indian Rupees (₹ INR)</span>
        </div>
      </footer>

      <EntryDrawer
        open={drawerOpen}
        editingEntry={editingEntry}
        saving={savingEntry}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleSaveEntry}
      />

      <SettingsModal
        open={settingsOpen}
        bakeryName={profile.bakeryName}
        monthlyIncomeTarget={profile.monthlyIncomeTarget}
        monthlyExpenseBudget={profile.monthlyExpenseBudget}
        saving={savingSettings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <BakeryWorkspace />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
