import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Copy, Plus, Share2, Trash2, UserPlus, X } from "lucide-react";
import { apiRequest, formatPaise } from "../lib/api.js";

interface MemberBalance {
  userId: string;
  name: string;
  email: string;
  role: string;
  netBalance: number;
}

interface GroupDetailData {
  group: { id: string; name: string; description?: string | null; currency: string };
  myRole: string;
  totalSpending: number;
  expenseCount: number;
  memberCount: number;
  myNetBalance: number;
  members: MemberBalance[];
  suggestedSettlements: Array<{ fromUserId: string; toUserId: string; amount: number }>;
  expenses: Array<{
    id: string;
    title: string;
    totalAmount: number;
    splitType: string;
    occurredAt: string;
    payments: Array<{ userId: string; amountPaid: number; user: { name: string } }>;
    splits: Array<{ userId: string; amountOwed: number; user: { name: string } }>;
  }>;
  settlements: Array<{
    id: string;
    amount: number;
    status: string;
    createdAt: string;
    fromUser: { id: string; name: string };
    toUser: { id: string; name: string };
  }>;
  invitations: Array<{
    id: string;
    email: string;
    token: string;
    status: string;
    emailStatus?: string;
    emailError?: string | null;
  }>;
  activity: Array<{
    id: string;
    action: string;
    createdAt: string;
    user?: { name: string } | null;
  }>;
}

type TabId = "overview" | "expenses" | "members" | "balances" | "settlements" | "activity";

export function GroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const [data, setData] = useState<GroupDetailData | null>(null);
  const [tab, setTab] = useState<TabId>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Invite modal
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Add Expense modal
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expTitle, setExpTitle] = useState("");
  const [expAmountRupees, setExpAmountRupees] = useState("");
  const [splitType, setSplitType] = useState<"EQUAL" | "EXACT" | "PERCENTAGE" | "SHARES">("EQUAL");
  const [payerAmounts, setPayerAmounts] = useState<Record<string, string>>({});
  const [splitValues, setSplitValues] = useState<Record<string, string>>({});
  const [savingExp, setSavingExp] = useState(false);

  const load = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<GroupDetailData>(`/groups/${groupId}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load group");
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!groupId) return;
    setInviting(true);
    setError(null);
    try {
      await apiRequest(`/groups/${groupId}/invitations`, {
        method: "POST",
        body: JSON.stringify({ email: inviteEmail }),
      });
      setInviteEmail("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to invite member");
    } finally {
      setInviting(false);
    }
  }

  async function handleResendInvite(invitationId: string) {
    if (!groupId) return;
    try {
      await apiRequest(`/groups/${groupId}/invitations/${invitationId}/resend`, { method: "POST" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend invitation");
    }
  }

  async function handleRevokeInvite(invitationId: string) {
    if (!groupId) return;
    try {
      await apiRequest(`/groups/${groupId}/invitations/${invitationId}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke invitation");
    }
  }

  function getInviteUrl(token: string) {
    return `${window.location.origin}/join/${token}`;
  }

  async function handleCopyInvite(token: string) {
    await navigator.clipboard.writeText(getInviteUrl(token));
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  }

  function handleShareWhatsApp(token: string) {
    if (!data) return;
    const inviterName = data.members.find((m) => m.role === "ADMIN")?.name ?? "A friend";
    const inviteUrl = getInviteUrl(token);
    const message = `Hi! ${inviterName} invited you to join "${data.group.name}" on HisabSetu — Your Money. Your Hisab. Your Control. Join here: ${inviteUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  }

  async function handleRemoveMember(userId: string) {
    if (!groupId) return;
    try {
      await apiRequest(`/groups/${groupId}/members/${userId}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove member");
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!groupId || !data) return;
    const totalPaise = Math.round(Number(expAmountRupees) * 100);
    if (!Number.isFinite(totalPaise) || totalPaise <= 0) {
      setError("Enter a valid positive amount");
      return;
    }

    const payments = data.members.map((m) => ({
      userId: m.userId,
      amountPaid: Math.round(Number(payerAmounts[m.userId] || "0") * 100),
    }));

    const splits = data.members.map((m) => {
      const val = Number(splitValues[m.userId] || "0");
      if (splitType === "EXACT") return { userId: m.userId, amountOwed: Math.round(val * 100) };
      if (splitType === "PERCENTAGE") return { userId: m.userId, percentage: Math.round(val * 100) };
      if (splitType === "SHARES") return { userId: m.userId, shares: Math.max(1, Math.round(val || 1)) };
      return { userId: m.userId };
    });

    setSavingExp(true);
    setError(null);
    try {
      await apiRequest(`/groups/${groupId}/expenses`, {
        method: "POST",
        body: JSON.stringify({
          title: expTitle,
          totalAmount: totalPaise,
          splitType,
          payments,
          splits,
        }),
      });
      setShowExpenseModal(false);
      setExpTitle("");
      setExpAmountRupees("");
      setPayerAmounts({});
      setSplitValues({});
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add group expense");
    } finally {
      setSavingExp(false);
    }
  }

  async function handleRecordSettlement(fromUserId: string, toUserId: string, amount: number) {
    if (!groupId) return;
    try {
      await apiRequest(`/groups/${groupId}/settlements`, {
        method: "POST",
        body: JSON.stringify({ fromUserId, toUserId, amount }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record settlement");
    }
  }

  async function handleConfirmSettlement(settlementId: string) {
    if (!groupId) return;
    try {
      await apiRequest(`/groups/${groupId}/settlements/${settlementId}/confirm`, {
        method: "POST",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to confirm settlement");
    }
  }

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />;
  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error ?? "Group not found"}
      </div>
    );
  }

  const memberMap = new Map(data.members.map((m) => [m.userId, m.name]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/app/groups"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{data.group.name}</h2>
            {data.group.description && (
              <p className="text-xs text-slate-500">{data.group.description}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowExpenseModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
        >
          <Plus className="h-4 w-4" />
          Add Group Expense
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(["overview", "expenses", "members", "balances", "settlements", "activity"] as const).map(
          (t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                tab === t
                  ? "bg-[#059669] text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t}
            </button>
          )
        )}
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-[#064E3B] p-5 text-white">
            <p className="text-xs text-emerald-200">Total Group Spending</p>
            <p className="mt-2 text-2xl font-bold">{formatPaise(data.totalSpending)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Your Net Balance</p>
            <p
              className={`mt-2 text-2xl font-bold ${
                data.myNetBalance >= 0 ? "text-[#059669]" : "text-rose-600"
              }`}
            >
              {formatPaise(data.myNetBalance)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Expenses</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{data.expenseCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Members</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{data.memberCount}</p>
          </div>
        </div>
      )}

      {tab === "expenses" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          {data.expenses.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No group expenses yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.expenses.map((exp) => (
                <div key={exp.id} className="py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{exp.title}</p>
                      <p className="text-xs text-slate-500">
                        {exp.splitType} split &middot;{" "}
                        {new Date(exp.occurredAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    <span className="text-base font-bold text-slate-900">
                      {formatPaise(exp.totalAmount)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Paid by:{" "}
                    {exp.payments
                      .filter((p) => p.amountPaid > 0)
                      .map((p) => `${p.user.name} (${formatPaise(p.amountPaid)})`)
                      .join(", ")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "members" && (
        <div className="space-y-6">
          {data.myRole === "ADMIN" && (
            <form
              onSubmit={handleInvite}
              className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <input
                type="email"
                required
                placeholder="Invite friend by email..."
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={inviting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B]"
              >
                <UserPlus className="h-4 w-4" />
                {inviting ? "Inviting..." : "Send Invite"}
              </button>
            </form>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Group Members</h3>
            <div className="divide-y divide-slate-100">
              {data.members.map((m) => (
                <div key={m.userId} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{m.name}</p>
                    <p className="text-xs text-slate-500">{m.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {m.role}
                    </span>
                    {data.myRole === "ADMIN" && m.role !== "ADMIN" && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveMember(m.userId)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {data.invitations.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Pending Invitations</h3>
              <div className="divide-y divide-slate-100">
                {data.invitations.map((inv) => (
                  <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{inv.email}</p>
                      <p className="text-xs text-slate-500">
                        Status: {inv.status} &middot; Email: {inv.emailStatus ?? "NOT_SENT"}
                      </p>
                      {inv.emailError && (
                        <p className="mt-0.5 text-[11px] text-rose-600">{inv.emailError}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {data.myRole === "ADMIN" && inv.emailStatus !== "DELIVERED" && (
                        <button
                          type="button"
                          onClick={() => void handleResendInvite(inv.id)}
                          className="rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-[#059669] hover:bg-emerald-50"
                        >
                          Resend Email
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopyInvite(inv.token)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copiedToken === inv.token ? "Copied" : "Copy Link"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShareWhatsApp(inv.token)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#064E3B]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        WhatsApp
                      </button>
                      {data.myRole === "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeInvite(inv.id)}
                          className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "balances" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Member Net Balances</h3>
            <div className="space-y-3">
              {data.members.map((m) => (
                <div key={m.userId} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{m.name}</span>
                  <span
                    className={`font-bold ${
                      m.netBalance > 0
                        ? "text-[#059669]"
                        : m.netBalance < 0
                          ? "text-rose-600"
                          : "text-slate-500"
                    }`}
                  >
                    {m.netBalance > 0
                      ? `Gets back ${formatPaise(m.netBalance)}`
                      : m.netBalance < 0
                        ? `Owes ${formatPaise(Math.abs(m.netBalance))}`
                        : "Settled"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Suggested Settlements</h3>
            {data.suggestedSettlements.length === 0 ? (
              <p className="text-sm text-slate-500">All balances are settled.</p>
            ) : (
              <div className="space-y-3">
                {data.suggestedSettlements.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm"
                  >
                    <span>
                      <strong>{memberMap.get(s.fromUserId) ?? "Member"}</strong> owes{" "}
                      <strong>{memberMap.get(s.toUserId) ?? "Member"}</strong>{" "}
                      <span className="font-bold text-[#059669]">{formatPaise(s.amount)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleRecordSettlement(s.fromUserId, s.toUserId, s.amount)}
                      className="rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#064E3B]"
                    >
                      Settle
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "settlements" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          {data.settlements.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No settlements recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.settlements.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {s.fromUser.name} paid {s.toUser.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(s.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-[#059669]">{formatPaise(s.amount)}</span>
                    {s.status === "CONFIRMED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#059669]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleConfirmSettlement(s.id)}
                        className="rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Confirm
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "activity" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="divide-y divide-slate-100">
            {data.activity.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-3 text-sm">
                <span className="font-medium text-slate-800">
                  {a.action.replace(/_/g, " ")} {a.user ? `by ${a.user.name}` : ""}
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(a.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Group Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleAddExpense}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add Group Expense</h3>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Title</label>
                <input
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Total Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={expAmountRupees}
                  onChange={(e) => setExpAmountRupees(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Split Type</label>
              <select
                value={splitType}
                onChange={(e) =>
                  setSplitType(e.target.value as "EQUAL" | "EXACT" | "PERCENTAGE" | "SHARES")
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="EQUAL">Equal Split</option>
                <option value="EXACT">Exact Amount (₹)</option>
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="SHARES">Shares</option>
              </select>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">Paid By (₹)</p>
              <div className="space-y-2">
                {data.members.map((m) => (
                  <div key={m.userId} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-700">{m.name}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={payerAmounts[m.userId] ?? ""}
                      onChange={(e) =>
                        setPayerAmounts((prev) => ({ ...prev, [m.userId]: e.target.value }))
                      }
                      className="w-28 rounded-lg border border-slate-300 px-2.5 py-1 text-right text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            {splitType !== "EQUAL" && (
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700">
                  Split ({splitType === "EXACT" ? "₹" : splitType === "PERCENTAGE" ? "%" : "Shares"})
                </p>
                <div className="space-y-2">
                  {data.members.map((m) => (
                    <div key={m.userId} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-slate-700">{m.name}</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0"
                        value={splitValues[m.userId] ?? ""}
                        onChange={(e) =>
                          setSplitValues((prev) => ({ ...prev, [m.userId]: e.target.value }))
                        }
                        className="w-28 rounded-lg border border-slate-300 px-2.5 py-1 text-right text-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingExp}
                className="rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E3B] disabled:opacity-50"
              >
                {savingExp ? "Saving..." : "Save Expense"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
