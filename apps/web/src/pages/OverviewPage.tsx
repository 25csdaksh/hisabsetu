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
      <div className="space-y-6">
        <div className="h-32 animate-pulse rounded-2xl bg-[#E8E5DE]" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-2xl bg-[#E8E5DE] lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-2xl bg-[#E8E5DE]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[#9B3048]/30 bg-[#F3E6EA] p-6 text-sm text-[#9B3048]">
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
    <div className="space-y-8">
      {/* Typography-Led Financial Summary */}
      <section className="rounded-2xl border border-[#E8E5DE] bg-[#FFFFFF] p-6 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="border-b border-[#E8E5DE] pb-6 lg:col-span-5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B69A62]">
              Current Balance
            </p>
            <p className="tabular-nums mt-2 text-4xl font-bold tracking-tight text-[#263A32]">
              {formatPaise(summary?.currentBalance ?? 0)}
            </p>
            <p className="tabular-nums mt-2 text-xs text-[#242522]/60">
              Net Savings: {formatPaise(savings)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-7">
            <div>
              <p className="text-xs text-[#242522]/55">Total Income</p>
              <p className="tabular-nums mt-1 text-lg font-bold text-[#263A32]">
                {formatPaise(summary?.totalIncome ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#242522]/55">Total Expenses</p>
              <p className="tabular-nums mt-1 text-lg font-bold text-[#9B3048]">
                {formatPaise(summary?.totalExpenses ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#242522]/55">Monthly Spending</p>
              <p className="tabular-nums mt-1 text-lg font-bold text-[#242522]">
                {formatPaise(summary?.monthlySpending ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#242522]/55">Remaining Budget</p>
              <p className="tabular-nums mt-1 text-lg font-bold text-[#242522]">
                {analytics && analytics.monthlyBudget > 0 ? formatPaise(remainingBudget) : "Not Set"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E8E5DE] bg-[#FFFFFF] p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#242522]">7-Day Cashflow</h2>
            <span className="text-xs text-[#242522]/50">Income vs. Expense (₹)</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E5DE" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#242522" }} />
                <YAxis tick={{ fontSize: 12, fill: "#242522" }} />
                <Tooltip />
                <Bar dataKey="Income" fill="#263A32" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expense" fill="#9B3048" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8E5DE] bg-[#FFFFFF] p-6">
          <h2 className="mb-4 text-sm font-bold text-[#242522]">Spending by Category</h2>
          {pieData.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#242522]/55">No expense data yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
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

      {/* Minimal Recent Transactions */}
      <section className="rounded-2xl border border-[#E8E5DE] bg-[#FFFFFF] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#242522]">Recent Ledger Entries</h2>
          <Link
            to="/app/transactions"
            className="text-xs font-semibold text-[#9B3048] hover:underline"
          >
            View All &rarr;
          </Link>
        </div>
        {(summary?.recentTransactions.length ?? 0) === 0 ? (
          <p className="py-6 text-center text-sm text-[#242522]/55">No recent transactions.</p>
        ) : (
          <div className="divide-y divide-[#E8E5DE]">
            {summary?.recentTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-3.5">
                <div>
                  <p className="text-sm font-medium text-[#242522]">
                    {tx.description || tx.source || "Transaction"}
                  </p>
                  <p className="text-xs text-[#242522]/55">
                    {tx.category?.name ?? "Uncategorized"} &middot; {tx.paymentMethod} &middot;{" "}
                    {new Date(tx.occurredAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <span
                  className={`tabular-nums text-sm font-semibold ${
                    tx.type === "INCOME" ? "text-[#263A32]" : "text-[#9B3048]"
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
