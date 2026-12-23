import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { apiRequest, setAccessToken } from "../lib/api.js";
import type { AuthUser } from "./AuthScreen.js";
import { HisabSetuLogo } from "./HisabSetuLogo.js";

type VaultStage = "locked" | "authenticating" | "wheel" | "bolts" | "opening";

function playMechanicalUnlockSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // 3 mechanical tumbler clicks
    [0, 0.18, 0.36].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220 + idx * 70, now + offset);
      gain.gain.setValueAtTime(0.08, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    });
  } catch {
    // Ignore audio errors if blocked by browser policy
  }
}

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

      setAccessToken(res.accessToken);
      playMechanicalUnlockSound();
      setStage("wheel");

      setTimeout(() => setStage("bolts"), 600);
      setTimeout(() => setStage("opening"), 1000);
      setTimeout(() => {
        onAuthenticated(res.user);
        navigate(redirectTo, { replace: true });
      }, 2050);
    } catch (err) {
      setStage("locked");
      setError(err instanceof Error ? err.message : "Invalid credentials");
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-[#421321] px-4 py-10 text-[#F5EBDD]">
      {/* Top Bar */}
      <div className="mb-6 flex w-full max-w-[560px] items-center justify-between text-xs text-[#CDBBA5]">
        <Link to="/" className="hover:text-[#D4AF65]">
          &larr; Back to HisabSetu
        </Link>
        <Link to="/signup" className="font-semibold text-[#D4AF65] hover:underline">
          New to HisabSetu? Create Account
        </Link>
      </div>

      {/* 3D Vault Heavy Casing */}
      <div
        className="relative w-full max-w-[560px] rounded-[28px] border-[5px] border-[#B89452] bg-gradient-to-b from-[#2A0B15] to-[#1A050C] p-4 shadow-[0_35px_90px_rgba(0,0,0,0.85),inset_0_4px_20px_rgba(0,0,0,0.8)] sm:p-6"
        style={{ perspective: "1600px" }}
      >
        {/* Metallic Corner Rivets */}
        {[
          "left-2.5 top-2.5",
          "right-2.5 top-2.5",
          "left-2.5 bottom-2.5",
          "right-2.5 bottom-2.5",
        ].map((pos) => (
          <div
            key={pos}
            className={`absolute ${pos} h-2.5 w-2.5 rounded-full border border-[#F5EBDD]/60 bg-gradient-to-br from-[#F5EBDD] to-[#8D6F36] shadow-sm`}
          />
        ))}

        {/* Vault Interior (Golden Glow + Zoom on Open) */}
        <div
          className={`absolute inset-4 flex flex-col items-center justify-center rounded-2xl border-2 border-[#D4AF65]/50 bg-gradient-to-br from-[#5B3B14] via-[#2B1907] to-[#140A03] p-8 text-center shadow-[inset_0_0_60px_rgba(212,175,101,0.35)] transition-transform duration-1000 sm:inset-6 ${
            doorOpen ? "scale-[1.03]" : "scale-100"
          }`}
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#D4AF65] bg-[#D4AF65]/20 text-[#D4AF65] shadow-[0_0_45px_rgba(212,175,101,0.6)]">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <p className="font-editorial mt-4 text-3xl font-bold text-[#F5EBDD]">Vault Unlocked</p>
          <p className="mt-1 text-xs tracking-wide text-[#D4AF65]">
            Entering your HisabSetu locker...
          </p>
        </div>

        {/* 3D Hinged Light-Cream Vault Door */}
        <div
          className="relative z-10 rounded-2xl border-2 border-[#B89452] bg-gradient-to-br from-[#FCF9F4] via-[#F2E9DC] to-[#DFD3C1] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-4px_10px_rgba(141,111,54,0.25)] transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-7"
          style={{
            transformOrigin: "left center",
            transformStyle: "preserve-3d",
            transform: doorOpen ? "rotateY(-112deg)" : "rotateY(0deg)",
          }}
        >
          {/* Heavy Left Side Hinges */}
          <div className="absolute -left-4 top-14 h-14 w-3.5 rounded-l-md border border-[#8D6F36] bg-gradient-to-r from-[#8D6F36] via-[#E5C98B] to-[#B89452] shadow-md" />
          <div className="absolute -left-4 bottom-14 h-14 w-3.5 rounded-l-md border border-[#8D6F36] bg-gradient-to-r from-[#8D6F36] via-[#E5C98B] to-[#B89452] shadow-md" />

          {/* 4 Metallic Locking Bolts (Retract inward on unlock) */}
          {[18, 38, 60, 80].map((topPct) => (
            <div
              key={topPct}
              style={{
                top: `${topPct}%`,
                transform: boltsRetracted ? "translateX(-18px)" : "translateX(6px)",
              }}
              className="absolute -right-3 h-4 w-6 rounded-r-md border border-[#8D6F36] bg-gradient-to-b from-[#FFFDF9] via-[#D4AF65] to-[#8D6F36] shadow-md transition-transform duration-300"
            />
          ))}

          {/* Vault Door Header + 3D Combination Wheel */}
          <div className="flex items-center justify-between border-b border-[#B89452]/35 pb-4">
            <HisabSetuLogo height={34} variant="dark" />

            {/* 3-Spoke 3D Combination Wheel */}
            <div
              className="relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#B89452] bg-gradient-to-br from-[#F5EBDD] to-[#C8B28E] shadow-[0_6px_14px_rgba(0,0,0,0.25),inset_0_2px_6px_rgba(0,0,0,0.2)] transition-transform duration-700 ease-out"
              style={{ transform: wheelRotated ? "rotate(540deg)" : "rotate(0deg)" }}
            >
              <div className="h-1.5 w-11 rounded-full bg-[#681D32]" />
              <div className="absolute h-11 w-1.5 rounded-full bg-[#681D32]" />
              <div className="z-10 h-5 w-5 rounded-full border-2 border-[#D4AF65] bg-[#421321] shadow-sm" />
            </div>
          </div>

          {/* Embedded Digital Control Panel */}
          <div className="mt-5 rounded-xl border border-[#B89452]/40 bg-[#FFFFFF]/95 p-5 shadow-[inset_0_2px_8px_rgba(36,33,31,0.06)]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h1 className="font-editorial text-2xl font-bold text-[#24211F]">Welcome Back</h1>
                <p className="text-xs text-[#77716B]">Enter credentials to unlock your locker</p>
              </div>
              <Lock className="h-4 w-4 text-[#681D32]" />
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleUnlock} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#24211F]">Email Address</label>
                <input
                  type="email"
                  required
                  disabled={isBusy}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="mt-1 w-full rounded-lg border border-[#E9E2D8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#24211F] placeholder-[#77716B]/60 focus:border-[#681D32] focus:outline-none"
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
                    className="w-full rounded-lg border border-[#E9E2D8] bg-[#FAF7F2] py-2.5 pl-3.5 pr-10 text-sm text-[#24211F] placeholder-[#77716B]/60 focus:border-[#681D32] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-[#77716B] hover:text-[#681D32]"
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
                    className="accent-[#681D32]"
                  />
                  Remember me
                </label>
                <Link to="/signup" className="font-medium text-[#681D32] hover:underline">
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#B89452]/50 bg-[#681D32] py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#421321] disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4 text-[#D4AF65]" />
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
