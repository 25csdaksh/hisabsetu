import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  FileSpreadsheet,
  Lock,
  Menu,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { HisabSetuLogo } from "../components/HisabSetuLogo.js";

const PRESETS = [
  { label: "Dinner ₹300", daksh: 200, rahul: 100, meet: 0 },
  { label: "Cab ₹1,200", daksh: 1200, rahul: 0, meet: 0 },
  { label: "Villa ₹4,500", daksh: 3000, rahul: 1500, meet: 0 },
];

const FAQS = [
  {
    q: "Is HisabSetu free to use?",
    a: "Yes. Create an account, manage your personal wallet, track daily expenses, and split group bills with friends for free.",
  },
  {
    q: "How does multi-payer group splitting work?",
    a: "Record how much each person paid on a bill. HisabSetu computes each member's share, net balance, and the exact minimum transfers needed to settle.",
  },
  {
    q: "Can I track my personal expenses separately from groups?",
    a: "Yes. Your personal wallet and daily income/expense ledger are completely isolated from shared group expenses.",
  },
  {
    q: "Can I export financial reports?",
    a: "Yes. Export filtered transactions to CSV or print A4 PDF reports for weekly, monthly, yearly, or custom date ranges.",
  },
];

export function LandingPage({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [presetIdx, setPresetIdx] = useState(0);

  const active = PRESETS[presetIdx]!;
  const total = active.daksh + active.rahul + active.meet;
  const share = Math.round(total / 3);
  const dakshNet = active.daksh - share;
  const rahulNet = active.rahul - share;
  const meetNet = active.meet - share;

  return (
    <div id="overview" className="min-h-screen scroll-smooth bg-[#F8F7F3] text-[#20201E]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E8E5DF] bg-[#F8F7F3]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center">
            <HisabSetuLogo height={36} />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-[#686963] md:flex">
            <a href="#simulator" className="transition hover:text-[#20201E]">
              Live Split Demo
            </a>
            <a href="#bento" className="transition hover:text-[#20201E]">
              Platform
            </a>
            <a href="#security" className="transition hover:text-[#20201E]">
              Security
            </a>
            <a href="#faq" className="transition hover:text-[#20201E]">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <Link
                to="/app/dashboard"
                className="rounded-lg bg-[#8F233F] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#731c33]"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-2 text-sm font-medium text-[#20201E] transition hover:text-[#8F233F]"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="rounded-lg bg-[#8F233F] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#731c33]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg p-2 text-[#20201E] md:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E8E5DF] bg-[#FFFFFF] px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3 text-sm font-medium">
              <a href="#simulator" onClick={() => setMobileMenuOpen(false)}>
                Live Split Demo
              </a>
              <a href="#bento" onClick={() => setMobileMenuOpen(false)}>
                Platform
              </a>
              <a href="#security" onClick={() => setMobileMenuOpen(false)}>
                Security
              </a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)}>
                FAQ
              </a>
              <div className="flex gap-3 pt-2">
                <Link
                  to="/login"
                  className="flex-1 rounded-lg border border-[#E8E5DF] py-2 text-center font-medium"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="flex-1 rounded-lg bg-[#8F233F] py-2 text-center font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Dark Editorial Hero */}
      <section className="bg-[#161614] text-[#F8F7F3]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C6A15B]">
                <Sparkles className="h-3 w-3" />
                Your Money. Your Hisab. Your Control.
              </div>
              <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[54px]">
                The calmest way to track every rupee &amp; split every bill.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70">
                HisabSetu unifies your personal pocket-money ledger, monthly budgets, and
                multi-payer group settlements in one precision-engineered workspace.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#8F233F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#a82b4b]"
                >
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#simulator"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-6 py-3 text-sm font-medium text-white transition hover:bg-white/10"
                >
                  Try Live Split Demo
                </a>
              </div>
            </div>

            {/* Dark Workspace Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-white/10 bg-[#20201E] p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-white/50">
                      Illustrative Workspace
                    </p>
                    <p className="tabular-nums mt-1 text-3xl font-bold text-white">₹14,250.00</p>
                  </div>
                  <span className="rounded-md bg-[#8F233F]/20 px-2.5 py-1 text-xs font-semibold text-[#F3E6EA]">
                    INR Ledger
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl bg-white/5 p-3.5">
                    <p className="text-white/50">Income</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-emerald-400">
                      +₹20,000
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3.5">
                    <p className="text-white/50">Expenses</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-rose-400">-₹5,750</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3.5">
                    <p className="text-white/50">Group Owed</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-[#C6A15B]">+₹100</p>
                  </div>
                </div>
                <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs">
                  <div className="flex justify-between text-white/80">
                    <span>Pocket Money · Bank Transfer</span>
                    <span className="tabular-nums text-emerald-400">+₹10,000.00</span>
                  </div>
                  <div className="flex justify-between text-white/80">
                    <span>Goa Trip · 3-way multi-payer split</span>
                    <span className="tabular-nums text-rose-400">-₹300.00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Split Simulator */}
      <section id="simulator" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#E8E5DF] bg-[#FFFFFF] p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E5DF] pb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8F233F]">
                Interactive Demo
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#20201E]">
                See how HisabSetu settles multi-payer bills
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p, i) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setPresetIdx(i)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    presetIdx === i
                      ? "bg-[#8F233F] text-white"
                      : "bg-[#F8F7F3] text-[#20201E] hover:bg-[#E8E5DF]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
              {[
                { name: "Daksh", paid: active.daksh, net: dakshNet },
                { name: "Rahul", paid: active.rahul, net: rahulNet },
                { name: "Meet", paid: active.meet, net: meetNet },
              ].map((m) => (
                <div key={m.name} className="rounded-2xl border border-[#E8E5DF] bg-[#F8F7F3] p-5">
                  <p className="text-sm font-bold text-[#20201E]">{m.name}</p>
                  <p className="tabular-nums mt-1 text-xs text-[#686963]">Paid ₹{m.paid}</p>
                  <p className="tabular-nums text-xs text-[#686963]">Share ₹{share}</p>
                  <p
                    className={`tabular-nums mt-3 text-sm font-bold ${
                      m.net > 0 ? "text-[#166534]" : m.net < 0 ? "text-[#8F233F]" : "text-[#686963]"
                    }`}
                  >
                    {m.net > 0
                      ? `Receives ₹${m.net}`
                      : m.net < 0
                        ? `Owes ₹${Math.abs(m.net)}`
                        : "Settled"}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-[#E8F1EA] p-6 lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#20201E]/60">
                Minimal Settlement
              </p>
              <p className="tabular-nums mt-2 text-lg font-bold text-[#20201E]">
                Total Bill: ₹{total}
              </p>
              <p className="mt-2 text-sm text-[#20201E]/80">
                Meet pays <strong className="tabular-nums text-[#8F233F]">₹{Math.abs(meetNet)}</strong>{" "}
                to Daksh
                {rahulNet < 0 ? ` and ₹${Math.abs(rahulNet)} to Daksh` : ""}.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Bento Platform Grid */}
      <section id="bento" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E8E5DF] bg-[#FFFFFF] p-7 md:col-span-2">
            <Wallet className="h-6 w-6 text-[#8F233F]" />
            <h3 className="mt-4 text-xl font-bold text-[#20201E]">
              Personal Wallet &amp; Integer-Paise Precision
            </h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#686963]">
              Every rupee is stored as integer paise in MongoDB with idempotency protection,
              ensuring your pocket money, UPI expenses, and edits never suffer from floating-point
              drift.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8E5DF] bg-[#FFFFFF] p-7">
            <FileSpreadsheet className="h-6 w-6 text-[#C6A15B]" />
            <h3 className="mt-4 text-xl font-bold text-[#20201E]">CSV &amp; A4 PDF Reports</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#686963]">
              Weekly Monday–Sunday, monthly, yearly, and custom date range exports.
            </p>
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="border-y border-[#E8E5DF] bg-[#FFFFFF] py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-[#8F233F]" />
            <div>
              <h3 className="text-base font-bold text-[#20201E]">
                Your financial data deserves protection.
              </h3>
              <p className="text-xs text-[#686963]">
                Argon2id password hashing, HttpOnly refresh sessions, and strict user-level data
                isolation.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#20201E]">
            <Lock className="h-4 w-4 text-[#8F233F]" />
            Private by architecture
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold text-[#20201E]">Frequently Asked Questions</h2>
        <div className="mt-6 divide-y divide-[#E8E5DF] border-y border-[#E8E5DF]">
          {FAQS.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-[#20201E]"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#686963] transition ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open && <p className="pb-4 text-sm text-[#686963]">{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E8E5DF] bg-[#FFFFFF] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-xs text-[#686963] sm:flex-row sm:px-6 lg:px-8">
          <HisabSetuLogo height={28} />
          <div className="flex flex-wrap justify-center gap-6 font-medium">
            <a href="#simulator" className="hover:text-[#20201E]">
              Live Demo
            </a>
            <a href="#bento" className="hover:text-[#20201E]">
              Platform
            </a>
            <a href="#security" className="hover:text-[#20201E]">
              Security
            </a>
            <a href="#faq" className="hover:text-[#20201E]">
              FAQ
            </a>
          </div>
          <p>&copy; {new Date().getFullYear()} HisabSetu. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
