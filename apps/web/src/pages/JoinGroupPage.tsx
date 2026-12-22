import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Users } from "lucide-react";
import { HisabSetuLogo } from "../components/HisabSetuLogo.js";
import { apiRequest } from "../lib/api.js";

interface InvitationDetails {
  id: string;
  email: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";
  expiresAt: string;
  group: { id: string; name: string; description?: string | null };
  invitedBy: { name: string };
}

export function JoinGroupPage({ isAuthenticated }: { isAuthenticated: boolean }) {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [inv, setInv] = useState<InvitationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    apiRequest<InvitationDetails>(`/groups/invitations/${token}`)
      .then(setInv)
      .catch((err) => setError(err instanceof Error ? err.message : "Invalid invitation"))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleAccept() {
    if (!token) return;
    setAccepting(true);
    setError(null);
    try {
      const res = await apiRequest<{ groupId: string }>("/groups/invitations/accept", {
        method: "POST",
        body: JSON.stringify({ token }),
      });
      navigate(`/app/groups/${res.groupId}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to accept invitation");
    } finally {
      setAccepting(false);
    }
  }

  const redirectParam = encodeURIComponent(`/join/${token ?? ""}`);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F6F2] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#DED8D0] bg-[#FFFFFF] p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/">
            <HisabSetuLogo height={40} />
          </Link>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading invitation...</p>
        ) : error ? (
          <div className="space-y-4 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
            <h2 className="text-lg font-bold text-slate-900">Invitation Unavailable</h2>
            <p className="text-sm text-slate-600">{error}</p>
            <Link
              to="/"
              className="inline-block rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Go to HisabSetu Home
            </Link>
          </div>
        ) : (
          inv && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669]">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#059669]">
                  Group Invitation
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">{inv.group.name}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  <strong>{inv.invitedBy.name}</strong> invited you to split expenses on HisabSetu.
                </p>
              </div>

              {inv.status !== "PENDING" ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  This invitation is <strong>{inv.status.toLowerCase()}</strong>.
                </div>
              ) : isAuthenticated ? (
                <button
                  type="button"
                  disabled={accepting}
                  onClick={() => void handleAccept()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#800020] py-3 text-sm font-semibold text-white hover:bg-[#600018] disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {accepting ? "Joining Group..." : "Accept & Join Group"}
                </button>
              ) : (
                <div className="space-y-2.5 pt-2">
                  <Link
                    to={`/login?redirect=${redirectParam}`}
                    className="block w-full rounded-xl bg-[#800020] py-2.5 text-sm font-semibold text-white hover:bg-[#600018]"
                  >
                    Sign In to Join
                  </Link>
                  <Link
                    to={`/signup?redirect=${redirectParam}`}
                    className="block w-full rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Create Account to Join
                  </Link>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
