import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Handshake,
  Lock,
  Menu,
  PiggyBank,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { HisabSetuLogo } from "../components/HisabSetuLogo.js";

const FAQS = [
  {
    q: "Is HisabSetu free to use?",
    a: "Yes. You can create an account, manage your personal wallet, track daily expenses, and split group bills with friends for free.",
  },
  {
    q: "How does group expense splitting work?",
    a: "Create a group, invite friends via email or WhatsApp, and log shared expenses. HisabSetu supports equal, exact, percentage, and share-based splits.",
  },
  {
    q: "Can multiple people pay for one group expense?",
    a: "Yes. When more than one person contributes to a bill, record each payer's amount and HisabSetu automatically calculates net balances.",
  },
  {
    q: "Can I track my personal expenses separately?",
    a: "Yes. Your personal wallet and daily income/expense ledger are completely separate from your shared group expenses.",
  },
  {
    q: "Can I see who owes whom?",
    a: "Yes. The settlement engine computes minimal transfers so you always know exactly who owes whom and how much.",
  },
  {
    q: "Can I download financial reports?",
    a: "Yes. You can export filtered transactions to CSV and print or save A4 PDF reports for weekly, monthly, yearly, or custom date ranges.",
  },
];

export function LandingPage({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div id="overview" className="min-h-screen scroll-smooth bg-[#F8F7F3] text-[#20201E]">
      {/* 3. STICKY NAVIGATION BAR */}
      <header className="sticky top-0 z-40 border-b border-[#E8E5DF] bg-[#F8F7F3]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center">
            <HisabSetuLogo height={36} />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#686963] md:flex">
            <a href="#overview" className="transition hover:text-[#20201E]">
              Overview
            </a>
            <a href="#features" className="transition hover:text-[#20201E]">
              Features
            </a>
            <a href="#group-splits" className="transition hover:text-[#20201E]">
              Group Splits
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
                Dashboard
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
            className="rounded-lg p-2 text-[#20201E] hover:bg-[#E8E5DF]/50 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E8E5DF] bg-[#FFFFFF] px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3 text-sm font-medium text-[#20201E]">
              <a href="#overview" onClick={() => setMobileMenuOpen(false)}>
                Overview
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                Features
              </a>
              <a href="#group-splits" onClick={() => setMobileMenuOpen(false)}>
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
                    className="flex-1 rounded-lg bg-[#8F233F] py-2 text-center font-semibold text-white"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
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
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 4. HERO SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C6A15B]">
              SMART PERSONAL FINANCE MANAGEMENT
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-[1.12] tracking-tight text-[#20201E] sm:text-5xl">
              Take Control of Your Money.
              <br />
              Make Every Rupee Count.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#686963]">
              Manage your personal finances, track everyday spending, and split shared expenses
              with friends — all from one simple platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-lg bg-[#8F233F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#731c33]"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E8E5DF] bg-[#FFFFFF] px-6 py-3 text-sm font-semibold text-[#20201E] transition hover:bg-[#E8E5DF]/40"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-[#686963]">
              {[
                "Personal finance tracking",
                "Smart group splitting",
                "Clear settlement tracking",
              ].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#8F233F]" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Realistic Product Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#E8E5DF] bg-[#FFFFFF] shadow-sm">
              <div className="flex items-center justify-between border-b border-[#E8E5DF] bg-[#F8F7F3]/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E8E5DF]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E8E5DF]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E8E5DF]" />
                  <span className="ml-2 text-xs font-semibold text-[#20201E]">
                    HisabSetu Workspace
                  </span>
                </div>
                <span className="rounded bg-[#E8F1EA] px-2 py-0.5 text-[10px] font-semibold text-[#20201E]">
                  Illustrative Sample Data
                </span>
              </div>

              <div className="space-y-5 p-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-[#E8E5DF] bg-[#F8F7F3] p-3">
                    <p className="text-[11px] text-[#686963]">Total Balance</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-[#20201E]">
                      ₹14,250
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E8E5DF] bg-[#E8F1EA]/60 p-3">
                    <p className="text-[11px] text-[#686963]">Monthly Income</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-[#166534]">
                      ₹20,000
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E8E5DF] bg-[#FFFFFF] p-3">
                    <p className="text-[11px] text-[#686963]">Monthly Expenses</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-[#8F233F]">
                      ₹5,750
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E8E5DF] bg-[#FFFFFF] p-3">
                    <p className="text-[11px] text-[#686963]">Savings</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-[#20201E]">
                      ₹14,250
                    </p>
                  </div>
                </div>

                {/* Mini Cashflow Visualization */}
                <div className="rounded-xl border border-[#E8E5DF] p-4">
                  <div className="mb-3 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#20201E]">Weekly Cashflow</span>
                    <span className="text-[#686963]">Mon – Sun</span>
                  </div>
                  <div className="flex h-20 items-end gap-2">
                    {[40, 65, 30, 85, 50, 70, 45].map((h, i) => (
                      <div key={i} className="flex flex-1 flex-col items-center gap-1">
                        <div
                          style={{ height: `${h}%` }}
                          className={`w-full rounded-t ${
                            i === 3 ? "bg-[#8F233F]" : "bg-[#E8E5DF]"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E8E5DF] p-3.5 text-xs">
                    <p className="mb-2 font-semibold text-[#20201E]">Recent Transactions</p>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-[#686963]">Pocket Money (UPI)</span>
                        <span className="tabular-nums font-semibold text-[#166534]">+₹10,000</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#686963]">Metro &amp; Food</span>
                        <span className="tabular-nums font-semibold text-[#8F233F]">-₹420</span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E8E5DF] p-3.5 text-xs">
                    <p className="mb-2 font-semibold text-[#20201E]">Group Summary</p>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-[#686963]">Goa Trip (3 members)</span>
                        <span className="tabular-nums font-semibold text-[#166534]">+₹100</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#686963]">Flatmates</span>
                        <span className="tabular-nums font-semibold text-[#686963]">Settled</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TRUST / VALUE PROPOSITION */}
      <section className="border-y border-[#E8E5DF] bg-[#FFFFFF] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-[#20201E] sm:text-3xl">
            Everything you need to manage money better.
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Wallet,
                title: "Personal Finance",
                desc: "Track income, expenses and monthly budgets in one place.",
              },
              {
                icon: Users,
                title: "Shared Expenses",
                desc: "Create groups, split bills and track every member's contribution.",
              },
              {
                icon: Handshake,
                title: "Clear Settlements",
                desc: "Know exactly who owes whom and how much needs to be paid.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E8E5DF] bg-[#F8F7F3]/60 p-6 transition hover:border-[#C6A15B]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#8F233F] shadow-2xs">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#20201E]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#686963]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. HOW GROUP SPLITTING WORKS */}
      <section id="group-splits" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8F233F]">
              Multi-Payer Split Engine
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#20201E] sm:text-3xl">
              Built for real-world group bills.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#686963]">
              When two friends split the payment at dinner, manual math gets messy. HisabSetu
              tracks every payer, computes equal or custom shares, and resolves the exact settlement
              in one step.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#E8E5DF] bg-[#FFFFFF] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E5DF] pb-4">
                <div>
                  <span className="text-xs font-medium text-[#686963]">Group: Goa Trip</span>
                  <h3 className="text-base font-bold text-[#20201E]">Dinner Bill — ₹300</h3>
                </div>
                <span className="rounded-lg bg-[#F8F7F3] px-3 py-1 text-xs font-semibold text-[#20201E]">
                  Equal Share: ₹100 / person
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E8E5DF] bg-[#F8F7F3] p-4">
                  <p className="text-sm font-bold text-[#20201E]">Daksh</p>
                  <p className="tabular-nums mt-1 text-xs text-[#686963]">Paid ₹200</p>
                  <p className="tabular-nums mt-2 text-xs font-semibold text-[#166534]">
                    Receives ₹100
                  </p>
                </div>
                <div className="rounded-xl border border-[#E8E5DF] bg-[#F8F7F3] p-4">
                  <p className="text-sm font-bold text-[#20201E]">Rahul</p>
                  <p className="tabular-nums mt-1 text-xs text-[#686963]">Paid ₹100</p>
                  <p className="tabular-nums mt-2 text-xs font-semibold text-[#686963]">Settled</p>
                </div>
                <div className="rounded-xl border border-[#E8E5DF] bg-[#F8F7F3] p-4">
                  <p className="text-sm font-bold text-[#20201E]">Meet</p>
                  <p className="tabular-nums mt-1 text-xs text-[#686963]">Paid ₹0</p>
                  <p className="tabular-nums mt-2 text-xs font-semibold text-[#8F233F]">Owes ₹100</p>
                </div>
              </div>

              {/* Transaction Flow */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-[#E8E5DF] bg-[#E8F1EA]/50 px-4 py-3 text-sm font-semibold text-[#20201E]">
                <span>Meet</span>
                <ArrowRight className="h-4 w-4 text-[#8F233F]" />
                <span className="tabular-nums rounded-md bg-[#FFFFFF] px-2.5 py-0.5 text-xs text-[#8F233F]">
                  Pays ₹100
                </span>
                <ArrowRight className="h-4 w-4 text-[#8F233F]" />
                <span>Daksh</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. PERSONAL FINANCE FEATURE SHOWCASE */}
      <section id="features" className="border-y border-[#E8E5DF] bg-[#FFFFFF] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-[#20201E] sm:text-3xl">
              Personal finance tools that stay out of your way.
            </h2>
            <p className="mt-2 text-sm text-[#686963]">
              Every feature is backed by integer-paise precision and real-time ledger updates.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Wallet,
                title: "Income & Pocket Money",
                desc: "Log pocket money, part-time income, and gifts with source tracking.",
              },
              {
                icon: FileSpreadsheet,
                title: "Daily Expense & History",
                desc: "Filter by UPI, cash, card, category, or date range with instant search.",
              },
              {
                icon: PiggyBank,
                title: "Budget Management",
                desc: "Set monthly spending limits and get clear utilization progress.",
              },
              {
                icon: BarChart3,
                title: "Weekly & Monthly Analytics",
                desc: "Inspect category breakdowns and period-over-period comparisons.",
              },
              {
                icon: Users,
                title: "WhatsApp & Email Invites",
                desc: "Invite friends to groups in one click via WhatsApp or email.",
              },
              {
                icon: FileSpreadsheet,
                title: "CSV & A4 PDF Reports",
                desc: "Export UTF-8 CSVs and print-ready A4 PDF financial summaries.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-[#E8E5DF] bg-[#F8F7F3]/50 p-6"
                >
                  <Icon className="h-5 w-5 text-[#8F233F]" />
                  <h3 className="mt-3 text-base font-bold text-[#20201E]">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-[#686963]">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. SECURITY SECTION */}
      <section id="security" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E8E5DF] bg-[#FFFFFF] p-8">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-lg">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8F233F]">
                <ShieldCheck className="h-4 w-4" />
                Security &amp; Privacy
              </div>
              <h2 className="mt-2 text-2xl font-bold text-[#20201E]">
                Your financial data deserves protection.
              </h2>
              <p className="mt-2 text-sm text-[#686963]">
                Built with Argon2id password hashing, HttpOnly refresh sessions, and strict
                user-level access control.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                "Secure authentication",
                "Private financial records",
                "Protected group access",
                "Reliable transaction records",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 rounded-xl border border-[#E8E5DF] bg-[#F8F7F3] px-4 py-3 text-xs font-semibold text-[#20201E]"
                >
                  <Lock className="h-4 w-4 text-[#8F233F]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ SECTION */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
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

      {/* 10. FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#20201E] px-6 py-14 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Your money deserves better management.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-white/75">
            Start tracking. Start understanding. Start taking control.
          </p>
          <Link
            to="/signup"
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#8F233F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#731c33]"
          >
            Start Using HisabSetu
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 11. FOOTER */}
      <footer className="border-t border-[#E8E5DF] bg-[#FFFFFF] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-xs text-[#686963] sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <HisabSetuLogo height={28} />
            <p className="mt-1">Your Money. Your Hisab. Your Control.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-6 font-medium">
            <a href="#features" className="hover:text-[#20201E]">
              Features
            </a>
            <a href="#security" className="hover:text-[#20201E]">
              Security
            </a>
            <a href="#faq" className="hover:text-[#20201E]">
              FAQ
            </a>
            <a href="#security" className="hover:text-[#20201E]">
              Privacy Policy
            </a>
            <a href="#overview" className="hover:text-[#20201E]">
              Terms of Service
            </a>
          </div>
          <p>&copy; {new Date().getFullYear()} HisabSetu. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
