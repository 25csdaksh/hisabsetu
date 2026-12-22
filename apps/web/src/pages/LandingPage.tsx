import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Menu, ShieldCheck, X } from "lucide-react";
import { HisabSetuLogo } from "../components/HisabSetuLogo.js";

const FAQS = [
  {
    q: "What is HisabSetu?",
    a: "HisabSetu is a personal finance and shared expense platform built for tracking pocket money, daily expenses, budgets, and group bill splits with clarity.",
  },
  {
    q: "Can multiple people pay for one group bill?",
    a: "Yes. Record multiple payers on any shared expense and let HisabSetu calculate net balances and minimal settlement transfers automatically.",
  },
  {
    q: "Can I export my financial reports?",
    a: "Yes. Export filtered transactions to CSV or print A4 PDF reports for weekly, monthly, yearly, or custom date ranges.",
  },
  {
    q: "Is my personal financial data private?",
    a: "Yes. Personal wallet records are strictly scoped to your authenticated account, and group expenses are visible only to authorized group members.",
  },
];

export function LandingPage({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div id="home" className="min-h-screen bg-[#F7F5F0] text-[#242522]">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E8E5DE] bg-[#F7F5F0]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center">
            <HisabSetuLogo height={38} />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-[#242522]/75 md:flex">
            <a href="#story" className="transition hover:text-[#242522]">
              Overview
            </a>
            <a href="#splits" className="transition hover:text-[#242522]">
              Group Splits
            </a>
            <a href="#security" className="transition hover:text-[#242522]">
              Security
            </a>
            <a href="#faq" className="transition hover:text-[#242522]">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <Link
                to="/app/dashboard"
                className="rounded-lg bg-[#263A32] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1b2b24]"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-2 text-sm font-medium text-[#242522] transition hover:text-[#9B3048]"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="rounded-lg bg-[#9B3048] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#7d2438]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg p-2 text-[#242522] md:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E8E5DE] bg-[#FFFFFF] px-5 py-4 md:hidden">
            <div className="flex flex-col space-y-3 text-sm font-medium">
              <a href="#story" onClick={() => setMobileMenuOpen(false)}>
                Overview
              </a>
              <a href="#splits" onClick={() => setMobileMenuOpen(false)}>
                Group Splits
              </a>
              <a href="#security" onClick={() => setMobileMenuOpen(false)}>
                Security
              </a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)}>
                FAQ
              </a>
              <div className="flex gap-3 pt-2">
                {isAuthenticated ? (
                  <Link
                    to="/app/dashboard"
                    className="flex-1 rounded-lg bg-[#263A32] py-2 text-center font-medium text-white"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="flex-1 rounded-lg border border-[#E8E5DE] py-2 text-center font-medium"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/signup"
                      className="flex-1 rounded-lg bg-[#9B3048] py-2 text-center font-medium text-white"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
        <div className="grid items-center gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B69A62]">
              Your Money. Your Hisab. Your Control.
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-[1.12] text-[#242522] sm:text-5xl">
              Personal finance and shared expenses, finally in one calm ledger.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#242522]/70">
              Track pocket money, record daily UPI and cash spending, set monthly budgets, and split
              multi-payer group bills without spreadsheets or awkward follow-ups.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-lg bg-[#9B3048] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#7d2438]"
              >
                Start Using HisabSetu
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#story"
                className="text-sm font-medium text-[#263A32] underline decoration-[#B69A62] underline-offset-4 hover:text-[#9B3048]"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* Ledger Preview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E8E5DE] bg-[#FFFFFF] p-6 shadow-[0_12px_32px_-12px_rgba(36,37,34,0.08)]">
              <div className="flex items-baseline justify-between border-b border-[#E8E5DE] pb-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#242522]/50">
                    Illustrative Ledger
                  </p>
                  <p className="tabular-nums mt-1 text-2xl font-bold text-[#263A32]">₹14,250.00</p>
                </div>
                <span className="text-xs font-medium text-[#B69A62]">INR</span>
              </div>
              <div className="divide-y divide-[#E8E5DE] text-xs">
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#242522]/80">Pocket Money · Bank Transfer</span>
                  <span className="tabular-nums font-semibold text-[#263A32]">+₹10,000.00</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#242522]/80">Goa Trip Dinner · 3-way split</span>
                  <span className="tabular-nums font-semibold text-[#9B3048]">-₹300.00</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#242522]/80">Metro &amp; Commute · UPI</span>
                  <span className="tabular-nums font-semibold text-[#9B3048]">-₹120.00</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 01 - 03 Editorial Story */}
      <section id="story" className="border-y border-[#E8E5DE] bg-[#FFFFFF] py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 md:grid-cols-3">
          {[
            {
              num: "01",
              title: "Personal Wallet",
              body: "Record pocket money, part-time income, and daily expenses across UPI, cash, and cards with integer-paise precision.",
            },
            {
              num: "02",
              title: "Multi-Payer Splits",
              body: "When more than one person pays for a bill, HisabSetu computes exact net balances and minimal settlement transfers.",
            },
            {
              num: "03",
              title: "Reports & Budgets",
              body: "Inspect weekly, monthly, and yearly cashflow, monitor monthly budget limits, and export CSV or A4 PDF statements.",
            },
          ].map((item) => (
            <div key={item.num} className="space-y-2">
              <span className="tabular-nums text-xs font-semibold text-[#B69A62]">{item.num}</span>
              <h2 className="text-lg font-bold text-[#242522]">{item.title}</h2>
              <p className="text-sm leading-relaxed text-[#242522]/70">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Group Split Showcase */}
      <section id="splits" className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9B3048]">
              Shared Expenses
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#242522] sm:text-3xl">
              Clear math for messy group bills.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#242522]/70">
              Suppose a ₹300 dinner is paid by two friends: Daksh pays ₹200, Rahul pays ₹100, and
              Meet pays ₹0. Split equally at ₹100 each, HisabSetu immediately resolves the ledger:
              Meet owes Daksh ₹100, and Rahul is settled.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8E5DE] bg-[#FFFFFF] p-6">
            <div className="grid grid-cols-3 gap-4 text-center text-xs">
              <div className="rounded-xl bg-[#F7F5F0] p-4">
                <p className="font-semibold text-[#242522]">Daksh</p>
                <p className="tabular-nums mt-1 text-[#242522]/60">Paid ₹200</p>
                <p className="tabular-nums mt-2 font-semibold text-[#263A32]">+₹100</p>
              </div>
              <div className="rounded-xl bg-[#F7F5F0] p-4">
                <p className="font-semibold text-[#242522]">Rahul</p>
                <p className="tabular-nums mt-1 text-[#242522]/60">Paid ₹100</p>
                <p className="tabular-nums mt-2 font-semibold text-[#242522]/60">₹0</p>
              </div>
              <div className="rounded-xl bg-[#F7F5F0] p-4">
                <p className="font-semibold text-[#242522]">Meet</p>
                <p className="tabular-nums mt-1 text-[#242522]/60">Paid ₹0</p>
                <p className="tabular-nums mt-2 font-semibold text-[#9B3048]">-₹100</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="border-y border-[#E8E5DE] bg-[#FFFFFF] py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-[#263A32]" />
            <div>
              <h3 className="text-base font-bold text-[#242522]">Private by architecture</h3>
              <p className="text-xs text-[#242522]/65">
                Argon2id password hashing, HttpOnly refresh sessions, and strict user-level data
                isolation.
              </p>
            </div>
          </div>
          <Link
            to="/signup"
            className="rounded-lg border border-[#E8E5DE] px-4 py-2 text-xs font-semibold text-[#242522] hover:bg-[#F7F5F0]"
          >
            Create Free Account
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-5 py-16">
        <h2 className="text-2xl font-bold text-[#242522]">Questions &amp; Answers</h2>
        <div className="mt-6 divide-y divide-[#E8E5DE] border-y border-[#E8E5DE]">
          {FAQS.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-[#242522]"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#242522]/50 transition ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open && <p className="pb-4 text-sm text-[#242522]/70">{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="rounded-2xl bg-[#263A32] px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">Your Money Deserves Better Hisab.</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-white/75">
            Start tracking your personal wallet, daily expenses, and shared group bills today.
          </p>
          <Link
            to="/signup"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#9B3048] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#7d2438]"
          >
            Get Started Free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E8E5DE] bg-[#FFFFFF] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-xs text-[#242522]/60 sm:flex-row">
          <HisabSetuLogo height={28} />
          <p>&copy; {new Date().getFullYear()} HisabSetu. Your Money. Your Hisab. Your Control.</p>
        </div>
      </footer>
    </div>
  );
}
