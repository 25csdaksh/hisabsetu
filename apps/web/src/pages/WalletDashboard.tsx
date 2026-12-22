import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  Calendar,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  Plus,
  Search,
  Settings,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { AuthUser } from "../components/AuthScreen.js";
import { apiRequest, formatPaise, setAccessToken } from "../lib/api.js";

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  color?: string;
}

interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number;
  paymentMethod: string;
  source?: string | null;
  description?: string | null;
  notes?: string | null;
  occurredAt: string;
  category?: Category | null;
}

interface WalletSummary {
  currentBalance: number;
  openingBalance: number;
  totalIncome: number;
  totalExpenses: number;
  monthlySpending: number;
  recentTransactions: Transaction[];
}

interface AnalyticsData {
  dailyExpenses: number;
  weeklyExpenses: number;
  monthlyExpenses: number;
  monthlyBudget: number;
  categoryBreakdown: Array<{
    categoryId: string | null;
    categoryName: string;
    categoryColor: string;
    totalAmount: number;
  }>;
  dailyTrend: Array<{
    date: string;
    income: number;
    expense: number;
  }>;
}

type NavTab = "overview" | "wallet" | "transactions" | "income" | "expenses" | "analytics" | "groups" | "settings";

interface WalletDashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

export function WalletDashboard({ user, onLogout }: WalletDashboardProps) {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<"income" | "expense" | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"" | "INCOME" | "EXPENSE">("");
  const [filterMethod, setFilterMethod] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [page, setPage] = useState(1);

  // Form state
  const [amountRupees, setAmountRupees] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("Pocket money from home");
  const [categoryId, setCategoryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [occurredDate, setOccurredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (search) params.set("search", search);
      if (filterType) params.set("type", filterType);
      if (filterMethod) params.set("paymentMethod", filterMethod);
      if (filterCategory) params.set("categoryId", filterCategory);

      const [sumData, analyticsData, txData, catData] = await Promise.all([
        apiRequest<WalletSummary>("/wallet/summary"),
        apiRequest<AnalyticsData>("/wallet/analytics"),
        apiRequest<Transaction[]>(`/wallet/transactions?${params.toString()}`),
        apiRequest<Category[]>("/categories"),
      ]);
      setSummary(sumData);
      setAnalytics(analyticsData);
      setTransactions(txData);
      setCategories(catData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load wallet data");
    } finally {
      setLoading(false);
    }
  }, [page, search, filterType, filterMethod, filterCategory]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleLogout() {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ignore logout network errors
    }
    setAccessToken(null);
    onLogout();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const paise = Math.round(Number(amountRupees) * 100);
    if (!Number.isFinite(paise) || paise <= 0) {
      setError("Enter a valid positive amount");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const occurredAt = new Date(`${occurredDate}T12:00:00.000Z`).toISOString();
      if (modal === "income") {
        await apiRequest("/wallet/income", {
          method: "POST",
          body: JSON.stringify({
            amount: paise,
            source,
            description: description || undefined,
            categoryId: categoryId || undefined,
            paymentMethod,
            occurredAt,
            notes: notes || undefined,
          }),
        });
      } else if (modal === "expense") {
        await apiRequest("/wallet/expenses", {
          method: "POST",
          body: JSON.stringify({
            amount: paise,
            description: description || "Daily expense",
            categoryId: categoryId || undefined,
            paymentMethod,
            occurredAt,
            notes: notes || undefined,
          }),
        });
      }
      setModal(null);
      setAmountRupees("");
      setDescription("");
      setNotes("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save transaction");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiRequest(`/wallet/transactions/${id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete transaction");
    }
  }

  const navItems: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "wallet", label: "My Wallet", icon: Wallet },
    { id: "transactions", label: "Transactions", icon: CreditCard },
    { id: "income", label: "Income", icon: ArrowDownLeft },
    { id: "expenses", label: "Expenses", icon: ArrowUpRight },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "groups", label: "Groups", icon: Users },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const maxTrend = Math.max(
    1,
    ...(analytics?.dailyTrend.map((d) => Math.max(d.income, d.expense)) ?? [1])
  );

  const totalCatExpense =
    analytics?.categoryBreakdown.reduce((acc, c) => acc + c.totalAmount, 0) ?? 0;

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] font-bold text-white shadow-xs">
              P
            </div>
            <div>
              <span className="text-base font-bold text-[#064E3B]">PocketWise</span>
              <p className="text-[11px] font-medium text-amber-600">Personal Finance</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-slate-400 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === "income") setFilterType("INCOME");
                  else if (item.id === "expenses") setFilterType("EXPENSE");
                  else setFilterType("");
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-50 text-[#059669]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-3.5 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold capitalize text-slate-900">{activeTab}</h1>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date().toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setModal("income")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#064E3B] sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                Add Income
              </button>
              <button
                type="button"
                onClick={() => setModal("expense")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                <ArrowUpRight className="h-4 w-4 text-rose-600" />
                Add Expense
              </button>
              <button
                type="button"
                className="hidden rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 sm:inline-flex"
              >
                <Bell className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-8">
          {error && (
            <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="text-rose-500">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* A. Financial Overview */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl bg-[#064E3B] p-6 text-white shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                  Current Balance
                </span>
                <Wallet className="h-5 w-5 text-amber-300" />
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight">
                {summary ? formatPaise(summary.currentBalance) : "—"}
              </p>
              <p className="mt-2 text-xs text-emerald-200">
                Opening: {summary ? formatPaise(summary.openingBalance) : "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Income
                </span>
                <TrendingUp className="h-5 w-5 text-[#059669]" />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#059669]">
                {summary ? formatPaise(summary.totalIncome) : "—"}
              </p>
              <p className="mt-2 text-xs text-slate-500">All recorded wallet credits</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Expenses
                </span>
                <TrendingDown className="h-5 w-5 text-rose-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-rose-600">
                {summary ? formatPaise(summary.totalExpenses) : "—"}
              </p>
              <p className="mt-2 text-xs text-slate-500">All recorded wallet debits</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Monthly Spending
                </span>
                <PieChart className="h-5 w-5 text-amber-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {summary ? formatPaise(summary.monthlySpending) : "—"}
              </p>
              <p className="mt-2 text-xs text-slate-500">Current calendar month</p>
            </div>
          </section>

          {/* B. Financial Analytics & C. Budget Overview */}
          <section className="grid gap-6 lg:grid-cols-3">
            {/* 7-Day Income vs Expense Trend */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">7-Day Cashflow Trend</h2>
                  <p className="text-xs text-slate-500">Real-time income vs expense activity</p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" /> Income
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Expense
                  </span>
                </div>
              </div>

              <div className="flex h-44 items-end gap-3 pt-4">
                {(analytics?.dailyTrend ?? []).map((day) => {
                  const incH = Math.round((day.income / maxTrend) * 100);
                  const expH = Math.round((day.expense / maxTrend) * 100);
                  return (
                    <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                      <div className="flex h-32 w-full items-end justify-center gap-1">
                        <div
                          style={{ height: `${Math.max(incH, 4)}%` }}
                          className="w-3 rounded-t-md bg-[#059669] transition-all"
                          title={`Income: ${formatPaise(day.income)}`}
                        />
                        <div
                          style={{ height: `${Math.max(expH, 4)}%` }}
                          className="w-3 rounded-t-md bg-rose-500 transition-all"
                          title={`Expense: ${formatPaise(day.expense)}`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        {day.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Category Breakdown & Budget */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">Monthly Budget</h2>
                {analytics && analytics.monthlyBudget > 0 ? (
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-500">
                        Spent: {formatPaise(analytics.monthlyExpenses)}
                      </span>
                      <span className="text-slate-900">
                        Budget: {formatPaise(analytics.monthlyBudget)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#059669]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((analytics.monthlyExpenses / analytics.monthlyBudget) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    No monthly budget configured in your profile yet.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">Expense by Category</h2>
                {totalCatExpense === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">No expense data yet.</p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {analytics?.categoryBreakdown.map((cat) => (
                      <div key={cat.categoryName} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">{cat.categoryName}</span>
                          <span className="font-semibold text-slate-900">
                            {formatPaise(cat.totalAmount)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.round((cat.totalAmount / totalCatExpense) * 100)}%`,
                              backgroundColor: cat.categoryColor,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* D. Transaction History */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Transactions</h2>
                <p className="text-xs text-slate-500">Search, filter, and manage your ledger</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-xl border border-slate-300 py-1.5 pl-9 pr-3 text-sm focus:border-[#059669] focus:outline-none"
                  />
                </div>
                <select
                  value={filterType}
                  onChange={(e) => {
                    setFilterType(e.target.value as "" | "INCOME" | "EXPENSE");
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                >
                  <option value="">All Types</option>
                  <option value="INCOME">Income</option>
                  <option value="EXPENSE">Expense</option>
                </select>
                <select
                  value={filterCategory}
                  onChange={(e) => {
                    setFilterCategory(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={filterMethod}
                  onChange={(e) => {
                    setFilterMethod(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                >
                  <option value="">All Methods</option>
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CARD">Card</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            {loading ? (
              <p className="py-12 text-center text-sm text-slate-500">Loading transactions...</p>
            ) : transactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669]">
                  <Wallet className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">No transactions yet</h3>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Start tracking your personal finances by recording your first income or daily
                  expense.
                </p>
                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setModal("income")}
                    className="rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white"
                  >
                    + Add Income
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal("expense")}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    + Add Expense
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-semibold uppercase text-slate-500">
                        <th className="py-3 pr-4">Transaction</th>
                        <th className="py-3 pr-4">Category</th>
                        <th className="py-3 pr-4">Date</th>
                        <th className="py-3 pr-4">Method</th>
                        <th className="py-3 pr-4 text-right">Amount</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 pr-4 font-medium text-slate-900">
                            {tx.description || tx.source || "Transaction"}
                          </td>
                          <td className="py-3.5 pr-4 text-slate-600">
                            {tx.category?.name ?? "Uncategorized"}
                          </td>
                          <td className="py-3.5 pr-4 text-slate-500">
                            {new Date(tx.occurredAt).toLocaleDateString("en-IN")}
                          </td>
                          <td className="py-3.5 pr-4">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                              {tx.paymentMethod}
                            </span>
                          </td>
                          <td
                            className={`py-3.5 pr-4 text-right font-semibold ${
                              tx.type === "INCOME" ? "text-[#059669]" : "text-rose-600"
                            }`}
                          >
                            {tx.type === "INCOME" ? "+" : "-"}
                            {formatPaise(tx.amount)}
                          </td>
                          <td className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => void handleDelete(tx.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete transaction"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <span>Page {page}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={transactions.length < 10}
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </main>
      </div>

      {/* Add Income / Expense Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {modal === "income" ? "Add Income" : "Add Daily Expense"}
              </h3>
              <button type="button" onClick={() => setModal(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Date</label>
                <input
                  type="date"
                  required
                  value={occurredDate}
                  onChange={(e) => setOccurredDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {modal === "income" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">Source</label>
                <input
                  type="text"
                  required
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">Description</label>
              <input
                type="text"
                required={modal === "expense"}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select category</option>
                  {categories
                    .filter((c) => c.type === (modal === "income" ? "INCOME" : "EXPENSE"))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CARD">Card</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Notes (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B] disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
