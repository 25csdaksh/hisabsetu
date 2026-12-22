import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
} from "recharts";
import { PiggyBank, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { apiRequest, formatPaise } from "../lib/api.js";

interface WalletSummary {
  currentBalance: number;
  openingBalance: number;
  totalIncome: number;
  totalExpenses: number;
  monthlySpending: number;
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    paymentMethod: string;
    description?: string | null;
    source?: string | null;
    occurredAt: string;
    category?: { name: string } | null;
  }>;
}

interface AnalyticsData {
  monthlyBudget: number;
  monthlyExpenses: number;
  categoryBreakdown: Array<{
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

export function OverviewPage({ refreshKey }: { refreshKey: number }) {
  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, a] = await Promise.all([
        apiRequest<WalletSummary>("/wallet/summary"),
        apiRequest<AnalyticsData>("/wallet/analytics"),
      ]);
      setSummary(s);
      setAnalytics(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const savings = (summary?.totalIncome ?? 0) - (summary?.totalExpenses ?? 0);
  const remainingBudget = Math.max(
    0,
    (analytics?.monthlyBudget ?? 0) - (analytics?.monthlyExpenses ?? 0)
  );

  const trendData = (analytics?.dailyTrend ?? []).map((d) => ({
    date: d.date.slice(5),
    Income: d.income / 100,
    Expense: d.expense / 100,
  }));

  const pieData = (analytics?.categoryBreakdown ?? []).map((c) => ({
    name: c.categoryName,
    value: c.totalAmount / 100,
    color: c.categoryColor,
  }));

  return (
    <div className="space-y-6">
      {/* 6 Financial KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl bg-[#800020] p-6 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#F3E6EA]">
              Current Balance
            </span>
            <Wallet className="h-5 w-5 text-[#F3E6EA]" />
          </div>
          <p className="tabular-nums mt-3 text-3xl font-bold">
            {formatPaise(summary?.currentBalance ?? 0)}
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
            {formatPaise(summary?.totalIncome ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Expenses
            </span>
            <TrendingDown className="h-5 w-5 text-rose-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            {formatPaise(summary?.totalExpenses ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Monthly Spending
          </span>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatPaise(summary?.monthlySpending ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Remaining Budget
            </span>
            <PiggyBank className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {analytics && analytics.monthlyBudget > 0 ? formatPaise(remainingBudget) : "Not Set"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Net Savings
          </span>
          <p className={`mt-3 text-2xl font-bold ${savings >= 0 ? "text-[#059669]" : "text-rose-600"}`}>
            {formatPaise(savings)}
          </p>
        </div>
      </section>

      {/* Recharts Visualizations */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <h2 className="mb-4 text-base font-bold text-slate-900">7-Day Income vs Expense</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="Income" fill="#166534" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expense" fill="#800020" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-slate-900">Category Breakdown</h2>
          {pieData.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-500">No expense data yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Transactions</h2>
          <Link to="/app/transactions" className="text-xs font-semibold text-[#800020] hover:underline">
            View All &rarr;
          </Link>
        </div>
        {(summary?.recentTransactions.length ?? 0) === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No recent transactions.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {summary?.recentTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {tx.description || tx.source || "Transaction"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {tx.category?.name ?? "Uncategorized"} &middot; {tx.paymentMethod} &middot;{" "}
                    {new Date(tx.occurredAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    tx.type === "INCOME" ? "text-[#059669]" : "text-rose-600"
                  }`}
                >
                  {tx.type === "INCOME" ? "+" : "-"}
                  {formatPaise(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
