import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { HisabSetuLogo } from "./HisabSetuLogo.js";
import { apiRequest, setAccessToken } from "../lib/api.js";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  defaultCurrency: string;
}

interface AuthScreenProps {
  initialMode?: "login" | "register";
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthScreen({ initialMode = "login", onAuthenticated }: AuthScreenProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/app/dashboard";
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (mode === "register" && password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const res = await apiRequest<{ accessToken: string; user: AuthUser }>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setAccessToken(res.accessToken);
        onAuthenticated(res.user);
        navigate(redirectTo, { replace: true });
      } else {
        const res = await apiRequest<{ message: string }>("/auth/register", {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        });
        setSuccessMsg(res.message);
        setMode("login");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#F7F3ED] lg:grid-cols-12">
      {/* Left Royal Burgundy Brand Panel */}
      <div className="hidden flex-col justify-between bg-[#421321] p-12 text-white lg:col-span-5 lg:flex">
        <Link to="/">
          <HisabSetuLogo height={42} variant="light" />
        </Link>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9C18B]">
            Royal Indian Fintech
          </p>
          <h2 className="font-editorial mt-3 text-4xl font-bold leading-tight">
            Every Rupee.
            <br />
            Accounted For.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
            Track your personal wallet, control monthly budgets, and settle shared group bills with
            precision.
          </p>
        </div>
        <p className="text-xs text-[#D9C18B]/80">Your Money. Your Hisab. Your Control.</p>
      </div>

      {/* Right Authentication Form */}
      <div className="flex items-center justify-center px-4 py-12 lg:col-span-7">
        <div className="w-full max-w-md rounded-2xl border border-[#E9E2D8] bg-[#FFFFFF] p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="flex items-center">
            <HisabSetuLogo height={42} />
          </Link>
          <Link to="/" className="text-xs font-medium text-slate-500 hover:text-[#059669]">
            &larr; Home
          </Link>
        </div>

        <div className="mb-6 flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              mode === "login" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              mode === "register" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
            />
            {mode === "register" && (
              <p className="mt-1 text-[11px] text-slate-500">
                Min 8 characters with uppercase, lowercase, number, and special character.
              </p>
            )}
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#059669] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg border border-[#B89452]/40 bg-[#681D32] py-2.5 text-sm font-semibold text-white transition hover:bg-[#421321] disabled:opacity-50"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
