import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, PiggyBank } from "lucide-react";
import { apiRequest, formatPaise } from "../lib/api.js";

interface AnalyticsData {
  monthlyBudget: number;
  monthlyExpenses: number;
  categoryBreakdown: Array<{
    categoryName: string;
    categoryColor: string;
    totalAmount: number;
  }>;
}

export function BudgetsPage({ refreshKey }: { refreshKey: number }) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [budgetRupees, setBudgetRupees] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiRequest<AnalyticsData>("/wallet/analytics");
      setAnalytics(data);
      setBudgetRupees(data.monthlyBudget > 0 ? String(data.monthlyBudget / 100) : "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load budget");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function handleSaveBudget(e: React.FormEvent) {
    e.preventDefault();
    const paise = Math.round(Number(budgetRupees) * 100);
    if (!Number.isFinite(paise) || paise < 0) {
      setError("Enter a valid non-negative budget");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest("/users/me", {
        method: "PATCH",
        body: JSON.stringify({ monthlyBudget: paise }),
      });
      setMessage("Monthly budget updated");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update budget");
    } finally {
      setSaving(false);
    }
  }

  const budget = analytics?.monthlyBudget ?? 0;
  const spent = analytics?.monthlyExpenses ?? 0;
  const remaining = Math.max(0, budget - spent);
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const overspent = budget > 0 && spent > budget;

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
              <PiggyBank className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Budget</h2>
              <p className="text-xs text-slate-500">Set your target monthly spending limit</p>
            </div>
          </div>

          <form onSubmit={handleSaveBudget} className="mt-5 flex gap-3">
            <input
              type="number"
              min="0"
              step="1"
              placeholder="e.g. 15000"
              value={budgetRupees}
              onChange={(e) => setBudgetRupees(e.target.value)}
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#059669] focus:outline-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#8F233F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#731c33] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Budget"}
            </button>
          </form>

          {budget > 0 && (
            <div className="mt-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Spent: {formatPaise(spent)}</span>
                <span className="font-semibold text-slate-900">
                  Remaining: {formatPaise(remaining)}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${overspent ? "bg-rose-600" : "bg-[#8F233F]"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">{pct}% of monthly budget utilized</p>

              {overspent && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  You have exceeded your monthly budget by {formatPaise(spent - budget)}.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Category-wise Spending</h2>
          {(analytics?.categoryBreakdown.length ?? 0) === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No expenses recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {analytics?.categoryBreakdown.map((cat) => (
                <div key={cat.categoryName} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.categoryColor }}
                    />
                    {cat.categoryName}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatPaise(cat.totalAmount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
