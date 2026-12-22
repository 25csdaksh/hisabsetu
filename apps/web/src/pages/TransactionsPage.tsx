import { useCallback, useEffect, useState } from "react";
import { Download, Search, Trash2, Wallet } from "lucide-react";
import { apiRequest, formatPaise, getAccessToken } from "../lib/api.js";

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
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

interface TransactionsPageProps {
  fixedType?: "INCOME" | "EXPENSE";
  refreshKey: number;
  onOpenModal: (type: "income" | "expense") => void;
}

export function TransactionsPage({ fixedType, refreshKey, onOpenModal }: TransactionsPageProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"" | "INCOME" | "EXPENSE">(fixedType ?? "");
  const [filterMethod, setFilterMethod] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setFilterType(fixedType ?? "");
    setPage(1);
  }, [fixedType]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15" });
      if (search) params.set("search", search);
      if (filterType) params.set("type", filterType);
      if (filterMethod) params.set("paymentMethod", filterMethod);
      if (filterCategory) params.set("categoryId", filterCategory);

      const [txData, catData] = await Promise.all([
        apiRequest<Transaction[]>(`/wallet/transactions?${params.toString()}`),
        apiRequest<Category[]>("/categories"),
      ]);
      setTransactions(txData);
      setCategories(catData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }, [page, search, filterType, filterMethod, filterCategory]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  async function handleDelete(id: string) {
    try {
      await apiRequest(`/wallet/transactions/${id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete transaction");
    }
  }

  async function handleExportCsv() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (filterType) params.set("type", filterType);
    if (filterMethod) params.set("paymentMethod", filterMethod);
    if (filterCategory) params.set("categoryId", filterCategory);

    const token = getAccessToken();
    const res = await fetch(`/api/v1/wallet/export/csv?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!res.ok) {
      setError("Failed to export CSV");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hisabsetu-transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search description or source..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-300 py-1.5 pl-9 pr-3 text-sm focus:border-[#059669] focus:outline-none"
              />
            </div>

            {!fixedType && (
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
            )}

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

          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading transactions...</p>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669]">
              <Wallet className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No transactions found</h3>
            <p className="mt-1 text-xs text-slate-500">
              Try adjusting your filters or add a new transaction.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => onOpenModal("income")}
                className="rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white"
              >
                + Add Income
              </button>
              <button
                type="button"
                onClick={() => onOpenModal("expense")}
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
                  disabled={transactions.length < 15}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
