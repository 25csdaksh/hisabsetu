import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { X } from "lucide-react";
import { Layout } from "./components/Layout.js";
import type { AuthUser } from "./components/AuthScreen.js";
import { apiRequest, setAccessToken, setOnUnauthorized, tryRefreshToken } from "./lib/api.js";

const AuthScreen = lazy(() => import("./components/AuthScreen.js").then((m) => ({ default: m.AuthScreen })));
const VaultLogin = lazy(() => import("./components/VaultLogin.js").then((m) => ({ default: m.VaultLogin })));

const BudgetsPage = lazy(() => import("./pages/BudgetsPage.js").then((m) => ({ default: m.BudgetsPage })));
const GroupDetailPage = lazy(() => import("./pages/GroupDetailPage.js").then((m) => ({ default: m.GroupDetailPage })));
const GroupsPage = lazy(() => import("./pages/GroupsPage.js").then((m) => ({ default: m.GroupsPage })));
const JoinGroupPage = lazy(() => import("./pages/JoinGroupPage.js").then((m) => ({ default: m.JoinGroupPage })));
const LandingPage = lazy(() => import("./pages/LandingPage.js").then((m) => ({ default: m.LandingPage })));
const OverviewPage = lazy(() => import("./pages/OverviewPage.js").then((m) => ({ default: m.OverviewPage })));
const ReportsPage = lazy(() => import("./pages/ReportsPage.js").then((m) => ({ default: m.ReportsPage })));
const SettingsPage = lazy(() => import("./pages/SettingsPage.js").then((m) => ({ default: m.SettingsPage })));
const SettlementsPage = lazy(() => import("./pages/SettlementsPage.js").then((m) => ({ default: m.SettlementsPage })));
const TransactionsPage = lazy(() => import("./pages/TransactionsPage.js").then((m) => ({ default: m.TransactionsPage })));

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
}

function ModuleNotice({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<
    "INITIALIZING" | "AUTHENTICATED" | "UNAUTHENTICATED"
  >("INITIALIZING");
  const [refreshKey, setRefreshKey] = useState(0);
  const [modal, setModal] = useState<"income" | "expense" | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  // Modal form state
  const [amountRupees, setAmountRupees] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("Pocket money from home");
  const [categoryId, setCategoryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [occurredDate, setOccurredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    setOnUnauthorized(() => {
      setUser(null);
      setAuthStatus("UNAUTHENTICATED");
    });
    return () => setOnUnauthorized(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      const ok = await tryRefreshToken();
      if (!ok) {
        if (!cancelled) setAuthStatus("UNAUTHENTICATED");
        return;
      }
      try {
        const me = await apiRequest<AuthUser>("/users/me");
        if (!cancelled) {
          setUser(me);
          setAuthStatus("AUTHENTICATED");
        }
      } catch {
        setAccessToken(null);
        if (!cancelled) setAuthStatus("UNAUTHENTICATED");
      }
    }
    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    void apiRequest<Category[]>("/categories")
      .then(setCategories)
      .catch(() => {});
  }, [user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const paise = Math.round(Number(amountRupees) * 100);
    if (!Number.isFinite(paise) || paise <= 0) {
      setModalError("Enter a valid positive amount");
      return;
    }
    setSubmitting(true);
    setModalError(null);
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
      } else {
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
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to save transaction");
    } finally {
      setSubmitting(false);
    }
  }

  if (authStatus === "INITIALIZING") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F6F2] text-stone-700">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#800020] border-t-transparent" />
          <p className="mt-3 text-sm font-medium">Restoring your HisabSetu session...</p>
        </div>
      </div>
    );
  }

  const handleAuthenticated = (u: AuthUser) => {
    setUser(u);
    setAuthStatus("AUTHENTICATED");
  };

  return (
    <>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#F7F3ED]">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#681D32] border-t-transparent" />
          </div>
        }
      >
        <Routes>
        <Route path="/" element={<LandingPage isAuthenticated={Boolean(user)} />} />
        <Route path="/join/:token" element={<JoinGroupPage isAuthenticated={Boolean(user)} />} />
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/app/dashboard" replace />
            ) : (
              <VaultLogin onAuthenticated={handleAuthenticated} />
            )
          }
        />
        <Route
          path="/signup"
          element={
            user ? (
              <Navigate to="/app/dashboard" replace />
            ) : (
              <AuthScreen initialMode="register" onAuthenticated={handleAuthenticated} />
            )
          }
        />
        <Route
          path="/app/*"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <Routes>
                <Route
                  path="dashboard"
                  element={
                    <Layout
                      user={user}
                      title="Overview"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <OverviewPage refreshKey={refreshKey} />
                    </Layout>
                  }
                />
                <Route
                  path="wallet"
                  element={
                    <Layout
                      user={user}
                      title="My Wallet"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <TransactionsPage refreshKey={refreshKey} onOpenModal={setModal} />
                    </Layout>
                  }
                />
                <Route
                  path="transactions"
                  element={
                    <Layout
                      user={user}
                      title="Transactions"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <TransactionsPage refreshKey={refreshKey} onOpenModal={setModal} />
                    </Layout>
                  }
                />
                <Route
                  path="income"
                  element={
                    <Layout
                      user={user}
                      title="Income"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <TransactionsPage
                        fixedType="INCOME"
                        refreshKey={refreshKey}
                        onOpenModal={setModal}
                      />
                    </Layout>
                  }
                />
                <Route
                  path="expenses"
                  element={
                    <Layout
                      user={user}
                      title="Expenses"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <TransactionsPage
                        fixedType="EXPENSE"
                        refreshKey={refreshKey}
                        onOpenModal={setModal}
                      />
                    </Layout>
                  }
                />
                <Route
                  path="budgets"
                  element={
                    <Layout
                      user={user}
                      title="Budgets"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <BudgetsPage refreshKey={refreshKey} />
                    </Layout>
                  }
                />
                <Route
                  path="analytics"
                  element={
                    <Layout
                      user={user}
                      title="Analytics"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <ReportsPage refreshKey={refreshKey} />
                    </Layout>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <Layout
                      user={user}
                      title="Financial Reports"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <ReportsPage refreshKey={refreshKey} />
                    </Layout>
                  }
                />
                <Route
                  path="groups"
                  element={
                    <Layout
                      user={user}
                      title="Groups"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <GroupsPage />
                    </Layout>
                  }
                />
                <Route
                  path="groups/:groupId"
                  element={
                    <Layout
                      user={user}
                      title="Group Details"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <GroupDetailPage />
                    </Layout>
                  }
                />
                <Route
                  path="settlements"
                  element={
                    <Layout
                      user={user}
                      title="Settlements"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <SettlementsPage />
                    </Layout>
                  }
                />
                <Route
                  path="notifications"
                  element={
                    <Layout
                      user={user}
                      title="Notifications"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <ModuleNotice
                        title="Notifications"
                        description="You have no unread notifications."
                      />
                    </Layout>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <Layout
                      user={user}
                      title="Settings"
                      onLogout={() => setUser(null)}
                      onOpenModal={setModal}
                    >
                      <SettingsPage user={user} />
                    </Layout>
                  }
                />
                <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
              </Routes>
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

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
            {modalError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {modalError}
              </div>
            )}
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
                className="rounded-xl bg-[#800020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#600018] disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
