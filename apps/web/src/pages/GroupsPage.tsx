import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Plus, Search, Users, X } from "lucide-react";
import { apiRequest, formatPaise } from "../lib/api.js";

interface GroupSummaryItem {
  id: string;
  name: string;
  description?: string | null;
  currency: string;
  role: string;
  memberCount: number;
  expenseCount: number;
  totalSpending: number;
  myNetBalance: number;
  lastActivityAt: string;
}

interface GroupsResponse {
  summary: {
    totalGroups: number;
    totalGroupExpenses: number;
    youOwe: number;
    youAreOwed: number;
  };
  groups: GroupSummaryItem[];
  pendingInvitations: Array<{
    id: string;
    token: string;
    group: { id: string; name: string };
    invitedBy: { name: string; email: string };
  }>;
}

export function GroupsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "spending" | "name">("recent");

  // Create group modal
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<GroupsResponse>("/groups");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load groups");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const created = await apiRequest<{ id: string }>("/groups", {
        method: "POST",
        body: JSON.stringify({ name, description: description || undefined, currency: "INR" }),
      });
      setShowCreate(false);
      setName("");
      setDescription("");
      navigate(`/app/groups/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create group");
    } finally {
      setCreating(false);
    }
  }

  async function handleAcceptInvite(token: string) {
    try {
      const res = await apiRequest<{ groupId: string }>("/groups/invitations/accept", {
        method: "POST",
        body: JSON.stringify({ token }),
      });
      navigate(`/app/groups/${res.groupId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to accept invitation");
    }
  }

  const filtered = (data?.groups ?? [])
    .filter((g) => g.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "spending") return b.totalSpending - a.totalSpending;
      return new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime();
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Groups</h2>
          <p className="text-sm text-slate-500">Manage shared expenses with friends.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#800020] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#600018]"
        >
          <Plus className="h-4 w-4" />
          Create Group
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Groups</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {data?.summary.totalGroups ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Group Expenses</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatPaise(data?.summary.totalGroupExpenses ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">You Owe</p>
          <p className="mt-2 text-2xl font-bold text-rose-600">
            {formatPaise(data?.summary.youOwe ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">You Are Owed</p>
          <p className="mt-2 text-2xl font-bold text-[#059669]">
            {formatPaise(data?.summary.youAreOwed ?? 0)}
          </p>
        </div>
      </section>

      {/* Pending Invitations */}
      {(data?.pendingInvitations.length ?? 0) > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <h3 className="text-sm font-bold text-[#064E3B]">Pending Group Invitations</h3>
          <div className="mt-3 space-y-2">
            {data?.pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm shadow-xs"
              >
                <div>
                  <span className="font-semibold text-slate-900">{inv.group.name}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    invited by {inv.invitedBy.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleAcceptInvite(inv.token)}
                  className="rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#064E3B]"
                >
                  Accept
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search groups..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm focus:border-[#059669] focus:outline-none"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "recent" | "spending" | "name")}
          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="recent">Sort: Recent Activity</option>
          <option value="spending">Sort: Total Spending</option>
          <option value="name">Sort: Name</option>
        </select>
      </div>

      {/* Groups Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669]">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-slate-900">No groups yet</h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Create a group to split bills with friends, roommates, or travel companions.
          </p>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="mt-4 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white"
          >
            Create Your First Group
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((g) => (
            <div
              key={g.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#800020] text-sm font-bold text-white">
                      {g.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{g.name}</h3>
                      <p className="text-xs text-slate-500">
                        {g.memberCount} {g.memberCount === 1 ? "member" : "members"}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {g.role}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total spending</span>
                    <span className="font-semibold text-slate-900">
                      {formatPaise(g.totalSpending)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Your net balance</span>
                    <span
                      className={`font-semibold ${
                        g.myNetBalance > 0
                          ? "text-[#059669]"
                          : g.myNetBalance < 0
                            ? "text-rose-600"
                            : "text-slate-600"
                      }`}
                    >
                      {g.myNetBalance > 0
                        ? `Owed ${formatPaise(g.myNetBalance)}`
                        : g.myNetBalance < 0
                          ? `Owe ${formatPaise(Math.abs(g.myNetBalance))}`
                          : "Settled"}
                    </span>
                  </div>
                </div>
              </div>

              <Link
                to={`/app/groups/${g.id}`}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#059669] hover:text-[#059669]"
              >
                Open Group
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Create Group Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreateGroup}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Create Group</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Group Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Goa Trip, Flatmates"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Description (Optional)
              </label>
              <input
                type="text"
                placeholder="Shared expenses for..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-[#800020] px-4 py-2 text-sm font-semibold text-white hover:bg-[#600018] disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create Group"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
