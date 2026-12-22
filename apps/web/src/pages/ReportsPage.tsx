import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Printer } from "lucide-react";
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
import { apiRequest, formatPaise, getAccessToken } from "../lib/api.js";

interface ReportData {
  period: string;
  startDate: string;
  endDate: string;
  totalIncome: number;
  totalExpenditure: number;
  netSavings: number;
  transactionCount: number;
  averageDailySpending: number;
  averageTransactionAmount: number;
  highestSpendingDay: { date: string; amount: number } | null;
  topSpendingCategory: { name: string; amount: number; percentage: number } | null;
  categorySpending: Array<{ name: string; color: string; amount: number; percentage: number }>;
  previousExpenditure: number;
  percentageChange: number | null;
  timeline: Array<{ label: string; income: number; expense: number }>;
}

export function ReportsPage({ refreshKey }: { refreshKey: number }) {
  const [period, setPeriod] = useState<"weekly" | "monthly" | "yearly" | "custom">("monthly");
  const [refDate, setRefDate] = useState(() => new Date());
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ period, date: refDate.toISOString() });
      if (period === "custom") {
        params.set("startDate", new Date(`${startDate}T00:00:00.000Z`).toISOString());
        params.set("endDate", new Date(`${endDate}T23:59:59.999Z`).toISOString());
      }
      const data = await apiRequest<ReportData>(`/wallet/reports?${params.toString()}`);
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load report");
    } finally {
      setLoading(false);
    }
  }, [period, refDate, startDate, endDate]);

  useEffect(() => {
    void loadReport();
  }, [loadReport, refreshKey]);

  function shiftPeriod(dir: -1 | 1) {
    const next = new Date(refDate);
    if (period === "weekly") next.setUTCDate(next.getUTCDate() + dir * 7);
    else if (period === "monthly") next.setUTCMonth(next.getUTCMonth() + dir);
    else if (period === "yearly") next.setUTCFullYear(next.getUTCFullYear() + dir);
    setRefDate(next);
  }

  async function handleExportCsv() {
    if (!report) return;
    const params = new URLSearchParams({
      startDate: report.startDate,
      endDate: report.endDate,
    });
    const token = getAccessToken();
    const res = await fetch(`/api/v1/wallet/export/csv?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hisabsetu-report-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const timelineData = (report?.timeline ?? []).map((t) => ({
    label: t.label.slice(5),
    Income: t.income / 100,
    Expense: t.expense / 100,
  }));

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs print:hidden">
        <div className="flex flex-wrap gap-2">
          {(["weekly", "monthly", "yearly", "custom"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                period === p
                  ? "bg-[#059669] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {period !== "custom" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-slate-700">
              {report
                ? `${new Date(report.startDate).toLocaleDateString("en-IN")} — ${new Date(
                    report.endDate
                  ).toLocaleDateString("en-IN")}`
                : "..."}
            </span>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
            />
            <span className="text-xs text-slate-500">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
            />
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#059669]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / A4 PDF
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : (
        report && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Total Income</p>
                <p className="mt-2 text-2xl font-bold text-[#059669]">
                  {formatPaise(report.totalIncome)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Total Expenditure</p>
                <p className="mt-2 text-2xl font-bold text-rose-600">
                  {formatPaise(report.totalExpenditure)}
                </p>
                {report.percentageChange !== null && (
                  <p className="mt-1 text-xs text-slate-500">
                    {report.percentageChange >= 0 ? "+" : ""}
                    {report.percentageChange}% vs previous period
                  </p>
                )}
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Avg Daily Spending</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {formatPaise(report.averageDailySpending)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {report.transactionCount} transactions
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Top Category</p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {report.topSpendingCategory?.name ?? "None"}
                </p>
                {report.topSpendingCategory && (
                  <p className="mt-1 text-xs text-slate-500">
                    {formatPaise(report.topSpendingCategory.amount)} (
                    {report.topSpendingCategory.percentage}%)
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
                <h3 className="mb-4 text-sm font-bold text-slate-900">Period Timeline</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timelineData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="Income" fill="#059669" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Expense" fill="#E11D48" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="mb-4 text-sm font-bold text-slate-900">Category Distribution</h3>
                {report.categorySpending.length === 0 ? (
                  <p className="py-12 text-center text-xs text-slate-500">No expenses in period.</p>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={report.categorySpending.map((c) => ({
                            name: c.name,
                            value: c.amount / 100,
                            color: c.color,
                          }))}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={45}
                          outerRadius={75}
                        >
                          {report.categorySpending.map((c) => (
                            <Cell key={c.name} fill={c.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
