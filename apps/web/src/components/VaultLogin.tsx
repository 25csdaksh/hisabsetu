import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import { apiRequest, setAccessToken } from "../lib/api.js";
import type { AuthUser } from "./AuthScreen.js";
import { HisabSetuLogo } from "./HisabSetuLogo.js";
import { Vault3DCanvas, type Vault3DStage } from "./Vault3DCanvas.js";

export function VaultLogin({ onAuthenticated }: { onAuthenticated: (user: AuthUser) => void }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/app/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [stage, setStage] = useState<Vault3DStage>("locked");
  const [error, setError] = useState<string | null>(null);

  const isBusy = stage !== "locked";

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (isBusy) return;
    setError(null);
    setStage("authenticating");

    try {
      const res = await apiRequest<{ accessToken: string; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      setAccessToken(res.accessToken);
      setStage("wheel");
      setTimeout(() => setStage("bolts"), 650);
      setTimeout(() => setStage("handle"), 1150);
      setTimeout(() => setStage("opening"), 1550);
      setTimeout(() => {
        onAuthenticated(res.user);
        navigate(redirectTo, { replace: true });
      }, 2800);
    } catch (err) {
      setStage("locked");
      setError(err instanceof Error ? err.message : "Invalid credentials");
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-[#4A1020] px-4 py-8 text-[#F5F0E6]">
      <div className="mb-4 flex w-full max-w-5xl items-center justify-between text-xs text-[#E6C77A]">
        <Link to="/" className="hover:underline">
          &larr; Back to HisabSetu
        </Link>
        <Link to="/signup" className="font-semibold hover:underline">
          New to HisabSetu? Create Account
        </Link>
      </div>

      <div className="grid w-full max-w-5xl items-center gap-8 rounded-3xl border border-[#C5A15A]/40 bg-[#2E0913]/90 p-6 shadow-2xl lg:grid-cols-12 lg:p-10">
        {/* Real 3D Three.js Bank Vault */}
        <div className="flex flex-col items-center lg:col-span-6">
          <Vault3DCanvas stage={stage} />
          <p className="mt-2 text-xs font-medium tracking-wider text-[#E6C77A]">
            {stage === "locked" && "VAULT LOCKED — ENTER CREDENTIALS"}
            {stage === "authenticating" && "VERIFYING CREDENTIALS..."}
            {stage === "wheel" && "ROTATING COMBINATION WHEEL..."}
            {stage === "bolts" && "RETRACTING LOCKING BOLTS..."}
            {stage === "handle" && "RELEASING VAULT HANDLE..."}
            {stage === "opening" && "OPENING VAULT DOOR..."}
          </p>
        </div>

        {/* Integrated Vault Control Panel */}
        <div className="rounded-2xl border border-[#C5A15A]/40 bg-[#F5F0E6] p-6 text-[#24211F] shadow-xl lg:col-span-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between border-b border-[#C5A15A]/30 pb-4">
            <HisabSetuLogo height={34} variant="dark" />
            <Lock className="h-4 w-4 text-[#701B32]" />
          </div>

          <h1 className="font-editorial text-2xl font-bold text-[#4A1020]">Welcome Back</h1>
          <p className="mt-1 text-xs text-[#77716B]">Unlock your HisabSetu financial vault</p>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleUnlock} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#24211F]">Email Address</label>
              <input
                type="email"
                required
                disabled={isBusy}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="mt-1 w-full rounded-lg border border-[#C5A15A]/40 bg-white px-3.5 py-2.5 text-sm text-[#24211F] focus:border-[#701B32] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#24211F]">Password</label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  disabled={isBusy}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#C5A15A]/40 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#24211F] focus:border-[#701B32] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-[#77716B] hover:text-[#701B32]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#77716B]">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-[#701B32]"
                />
                Remember me
              </label>
              <Link to="/signup" className="font-medium text-[#701B32] hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#701B32] py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#4A1020] disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4 text-[#E6C77A]" />
              {isBusy ? "Unlocking Vault..." : "Unlock Vault"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
