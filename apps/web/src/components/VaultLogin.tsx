import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { apiRequest, setAccessToken } from "../lib/api.js";
import type { AuthUser } from "./AuthScreen.js";
import { HisabSetuLogo } from "./HisabSetuLogo.js";

type VaultStage = "locked" | "authenticating" | "wheel" | "bolts" | "opening";

export function VaultLogin({ onAuthenticated }: { onAuthenticated: (user: AuthUser) => void }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/app/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [stage, setStage] = useState<VaultStage>("locked");
  const [error, setError] = useState<string | null>(null);

  const isBusy = stage !== "locked";
  const wheelRotated = stage === "wheel" || stage === "bolts" || stage === "opening";
  const boltsRetracted = stage === "bolts" || stage === "opening";
  const doorOpen = stage === "opening";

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

      // Real backend authentication succeeded -> play 3D Tijori unlock sequence
      setAccessToken(res.accessToken);
      setStage("wheel");

      setTimeout(() => setStage("bolts"), 550);
      setTimeout(() => setStage("opening"), 950);
      setTimeout(() => {
        onAuthenticated(res.user);
        navigate(redirectTo, { replace: true });
      }, 1900);
    } catch (err) {
      setStage("locked");
      setError(err instanceof Error ? err.message : "Invalid credentials");
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-[#1D0910] px-4 py-10 text-[#F5EBDD]">
      {/* Top Bar */}
      <div className="mb-6 flex w-full max-w-xl items-center justify-between text-xs text-[#CDBBA5]">
        <Link to="/" className="hover:text-[#D4AF65]">
          &larr; Back to HisabSetu
        </Link>
        <Link to="/signup" className="font-semibold text-[#D4AF65] hover:underline">
          New to HisabSetu? Create Account
        </Link>
      </div>

      {/* 3D Vault Outer Frame */}
      <div
        className="relative w-full max-w-[520px] rounded-3xl border-4 border-[#D4AF65]/70 bg-[#270B15] p-3 shadow-[0_30px_80px_rgba(0,0,0,0.75)] sm:p-5"
        style={{ perspective: "1500px" }}
      >
        {/* Vault Interior (visible with warm golden light when door opens) */}
        <div className="absolute inset-3 flex flex-col items-center justify-center rounded-2xl border border-[#D4AF65]/40 bg-gradient-to-br from-[#4A2F10] via-[#2A1808] to-[#1A0D05] p-8 text-center sm:inset-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#D4AF65] bg-[#D4AF65]/20 text-[#D4AF65] shadow-[0_0_40px_rgba(212,175,101,0.45)]">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <p className="font-editorial mt-4 text-2xl font-bold text-[#F5EBDD]">Vault Unlocked</p>
          <p className="mt-1 text-xs text-[#D4AF65]">Entering your HisabSetu locker...</p>
        </div>

        {/* 3D Hinged Vault Door */}
        <div
          className="relative z-10 rounded-2xl border-2 border-[#D4AF65] bg-gradient-to-b from-[#7B2038] via-[#531526] to-[#35101D] p-5 shadow-2xl transition-transform duration-1000 ease-in-out sm:p-7"
          style={{
            transformOrigin: "left center",
            transformStyle: "preserve-3d",
            transform: doorOpen ? "rotateY(-108deg)" : "rotateY(0deg)",
          }}
        >
          {/* Left Side Hinges */}
          <div className="absolute -left-3.5 top-14 h-12 w-3 rounded-l-md border border-[#D4AF65] bg-gradient-to-r from-[#8D6F36] to-[#D4AF65]" />
          <div className="absolute -left-3.5 bottom-14 h-12 w-3 rounded-l-md border border-[#D4AF65] bg-gradient-to-r from-[#8D6F36] to-[#D4AF65]" />

          {/* Right Side Locking Bolts (Retract on unlock) */}
          {[20, 40, 60, 80].map((topPct) => (
            <div
              key={topPct}
              style={{
                top: `${topPct}%`,
                transform: boltsRetracted ? "translateX(-16px)" : "translateX(4px)",
              }}
              className="absolute -right-2.5 h-4 w-5 rounded-r-sm border border-[#D4AF65] bg-gradient-to-b from-[#F5EBDD] to-[#B89452] transition-transform duration-300"
            />
          ))}

          {/* Vault Door Header + Mechanical Combination Wheel */}
          <div className="flex items-center justify-between border-b border-[#D4AF65]/30 pb-4">
            <HisabSetuLogo height={34} variant="light" />

            {/* Rotating Mechanical Wheel */}
            <div
              className="relative flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#D4AF65] bg-[#270B15] shadow-inner transition-transform duration-700 ease-out"
              style={{ transform: wheelRotated ? "rotate(360deg)" : "rotate(0deg)" }}
            >
              <div className="h-1 w-10 rounded-full bg-[#D4AF65]" />
              <div className="absolute h-10 w-1 rounded-full bg-[#D4AF65]" />
              <div className="z-10 h-4 w-4 rounded-full border border-[#F5EBDD] bg-[#7B2038]" />
            </div>
          </div>

          {/* Embedded Digital Control Panel (Login Form) */}
          <div className="mt-5 rounded-xl border border-[#D4AF65]/35 bg-[#220912]/90 p-5 shadow-inner">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h1 className="font-editorial text-2xl font-bold text-[#F5EBDD]">Welcome Back</h1>
                <p className="text-xs text-[#CDBBA5]">Enter credentials to unlock your locker</p>
              </div>
              <Lock className="h-4 w-4 text-[#D4AF65]" />
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-400/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleUnlock} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#CDBBA5]">Email Address</label>
                <input
                  type="email"
                  required
                  disabled={isBusy}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="mt-1 w-full rounded-lg border border-[#D4AF65]/30 bg-[#35101D] px-3.5 py-2.5 text-sm text-[#F5EBDD] placeholder-[#CDBBA5]/40 focus:border-[#D4AF65] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CDBBA5]">Password</label>
                <div className="relative mt-1">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    disabled={isBusy}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#D4AF65]/30 bg-[#35101D] py-2.5 pl-3.5 pr-10 text-sm text-[#F5EBDD] placeholder-[#CDBBA5]/40 focus:border-[#D4AF65] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-[#CDBBA5] hover:text-[#D4AF65]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#CDBBA5]">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-[#D4AF65]"
                  />
                  Remember me
                </label>
                <Link to="/signup" className="text-[#D4AF65] hover:underline">
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#D4AF65] bg-gradient-to-r from-[#B89452] to-[#D4AF65] py-2.5 text-sm font-bold text-[#24211F] shadow-md transition hover:brightness-105 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                {stage === "authenticating"
                  ? "Verifying Credentials..."
                  : stage === "wheel" || stage === "bolts" || stage === "opening"
                    ? "Unlocking Vault..."
                    : "Unlock Locker"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
