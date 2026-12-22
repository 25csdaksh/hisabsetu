import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Handshake } from "lucide-react";
import { apiRequest, formatPaise } from "../lib/api.js";

interface SettlementItem {
  id: string;
  groupId: string;
  amount: number;
  status: string;
  createdAt: string;
  group: { id: string; name: string };
  fromUser: { id: string; name: string };
  toUser: { id: string; name: string };
}

export function SettlementsPage() {
  const [items, setItems] = useState<SettlementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<SettlementItem[]>("/settlements");
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settlements");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleConfirm(groupId: string, settlementId: string) {
    try {
      await apiRequest(`/groups/${groupId}/settlements/${settlementId}/confirm`, {
        method: "POST",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to confirm settlement");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Settlements</h2>
        <p className="text-sm text-slate-500">Track and confirm group debt settlements.</p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">Loading settlements...</p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669]">
              <Handshake className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No settlements yet</h3>
            <p className="mt-1 text-xs text-slate-500">
              Record a settlement inside any group to see it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {s.fromUser.name} paid {s.toUser.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {s.group.name} &middot; {new Date(s.createdAt).toLocaleDateString("en-IN")}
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
                      onClick={() => void handleConfirm(s.groupId, s.id)}
                      className="rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#064E3B]"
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
    </div>
  );
}
