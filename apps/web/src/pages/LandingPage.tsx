import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  FileSpreadsheet,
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
    a: "Yes. Record how much each person paid on a bill and HisabSetu automatically calculates net balances and minimum settlement transfers.",
  },
  {
    q: "Can I track my personal expenses separately?",
    a: "Yes. Your personal wallet and daily income/expense ledger are completely separate from shared group expenses.",
  },
  {
    q: "Can I download financial reports?",
    a: "Yes. Export filtered transactions to CSV or print A4 PDF reports for weekly, monthly, yearly, or custom date ranges.",
  },
];

export function LandingPage({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div id="overview" className="min-h-screen scroll-smooth bg-[#F7F3ED] text-[#24211F]">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E9E2D8] bg-[#F7F3ED]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center">
            <HisabSetuLogo height={38} />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#77716B] md:flex">
            <a href="#overview" className="transition hover:text-[#24211F]">
              Overview
            </a>
            <a href="#features" className="transition hover:text-[#24211F]">
              Features
            </a>
            <a href="#group-splits" className="transition hover:text-[#24211F]">
              Group Splits
            </a>
            <a href="#security" className="transition hover:text-[#24211F]">
              Security
            </a>
            <a href="#faq" className="transition hover:text-[#24211F]">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <Link
                to="/app/dashboard"
                className="rounded-lg border border-[#B89452]/50 bg-[#681D32] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#421321]"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-2 text-sm font-medium text-[#24211F] transition hover:text-[#681D32]"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="rounded-lg border border-[#B89452]/40 bg-[#681D32] px-4 py-2 text-sm font-semibold text-white transition hover:border-[#D9C18B] hover:bg-[#421321]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg p-2 text-[#24211F] md:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E9E2D8] bg-[#FFFFFF] px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3 text-sm font-medium">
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
                <Link
                  to="/login"
                  className="flex-1 rounded-lg border border-[#E9E2D8] py-2 text-center font-medium"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="flex-1 rounded-lg bg-[#681D32] py-2 text-center font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B89452]">
              PERSONAL FINANCE, REFINED.
            </p>
            <h1 className="font-editorial mt-4 text-4xl font-bold leading-[1.08] text-[#24211F] sm:text-5xl lg:text-[56px]">
              Every Rupee.
              <br />
              Accounted For.
              <br />
              Every Moment.
              <br />
              In Control.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#77716B]">
              Your personal finances and shared expenses, brought together in one beautifully
              organised place.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-lg border border-[#B89452]/40 bg-[#681D32] px-6 py-3 text-sm font-semibold text-white transition hover:border-[#D9C18B] hover:bg-[#421321]"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4 text-[#D9C18B]" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E9E2D8] bg-[#FFFFFF] px-6 py-3 text-sm font-semibold text-[#24211F] transition hover:border-[#B89452]"
              >
                Explore HisabSetu
              </a>
            </div>
          </div>

          {/* Royal Burgundy Panel + Realistic Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-[#421321] p-4 shadow-xl sm:p-6">
              <div className="rounded-xl border border-[#B89452]/30 bg-[#FFFFFF] p-5">
                <div className="flex items-center justify-between border-b border-[#E9E2D8] pb-3.5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B89452]">
                      Illustrative Preview
                    </p>
                    <p className="tabular-nums mt-0.5 text-2xl font-bold text-[#24211F]">
                      ₹14,250.00
                    </p>
                  </div>
                  <span className="rounded border border-[#E9E2D8] bg-[#F7F3ED] px-2.5 py-1 text-[11px] font-semibold text-[#681D32]">
                    Available Balance
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-[#E9E2D8] bg-[#F7F3ED]/60 p-3">
                    <p className="text-[#77716B]">Total Income</p>
                    <p className="tabular-nums mt-1 font-bold text-[#166534]">₹20,000</p>
                  </div>
                  <div className="rounded-lg border border-[#E9E2D8] bg-[#F7F3ED]/60 p-3">
                    <p className="text-[#77716B]">Total Expenses</p>
                    <p className="tabular-nums mt-1 font-bold text-[#681D32]">₹5,750</p>
                  </div>
                  <div className="rounded-lg border border-[#E9E2D8] bg-[#F7F3ED]/60 p-3">
                    <p className="text-[#77716B]">Monthly Savings</p>
                    <p className="tabular-nums mt-1 font-bold text-[#24211F]">₹14,250</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#E9E2D8] p-3 text-xs">
                    <p className="mb-2 font-semibold text-[#24211F]">Recent Transactions</p>
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#77716B]">Pocket Money</span>
                        <span className="tabular-nums font-semibold text-[#166534]">+₹10,000</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#77716B]">Dinner Split</span>
                        <span className="tabular-nums font-semibold text-[#681D32]">-₹300</span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E9E2D8] p-3 text-xs">
                    <p className="mb-2 font-semibold text-[#24211F]">Group Balances</p>
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#77716B]">Goa Trip</span>
                        <span className="tabular-nums font-semibold text-[#166534]">+₹100</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#77716B]">Flatmates</span>
                        <span className="tabular-nums font-semibold text-[#77716B]">Settled</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section id="features" className="border-y border-[#E9E2D8] bg-[#FFFFFF] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B89452]">
              Capabilities
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-bold text-[#24211F] sm:text-4xl">
              Financial clarity, without the complexity.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-12">
            <div className="rounded-2xl border border-[#E9E2D8] bg-[#F7F3ED]/60 p-7 md:col-span-7">
              <Wallet className="h-5 w-5 text-[#681D32]" />
              <h3 className="mt-4 text-lg font-bold text-[#24211F]">
                Personal Wallet, Daily Expenses &amp; Monthly Budgets
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#77716B]">
                Track pocket money, part-time income, and daily UPI or cash spending with
                integer-paise precision and clear monthly budget limits.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E9E2D8] bg-[#F7F3ED]/60 p-7 md:col-span-5">
              <PiggyBank className="h-5 w-5 text-[#B89452]" />
              <h3 className="mt-4 text-lg font-bold text-[#24211F]">Budget Discipline</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#77716B]">
                Monitor remaining monthly budget and category-wise spending in real time.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E9E2D8] bg-[#F7F3ED]/60 p-7 md:col-span-5">
              <Users className="h-5 w-5 text-[#681D32]" />
              <h3 className="mt-4 text-lg font-bold text-[#24211F]">
                Shared Groups &amp; Multiple Payers
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#77716B]">
                Invite friends via email or WhatsApp and split bills equally, by exact amounts,
                percentages, or shares.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E9E2D8] bg-[#F7F3ED]/60 p-7 md:col-span-7">
              <div className="flex items-center gap-3">
                <BarChart3 className="h-5 w-5 text-[#681D32]" />
                <FileSpreadsheet className="h-5 w-5 text-[#B89452]" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#24211F]">
                Automatic Settlements &amp; A4 PDF Reports
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#77716B]">
                Know exactly who owes whom, confirm settlements, and export weekly, monthly, or
                yearly CSV and A4 PDF statements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Group Splitting Showcase */}
      <section id="group-splits" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E9E2D8] bg-[#FFFFFF] p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E9E2D8] pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B89452]">
                Group Splitting Showcase
              </p>
              <h2 className="font-editorial mt-1 text-3xl font-bold text-[#24211F]">
                Goa Trip — ₹300
              </h2>
            </div>
            <span className="rounded-lg border border-[#E9E2D8] bg-[#F7F3ED] px-3.5 py-1.5 text-xs font-semibold text-[#681D32]">
              Equal Share: ₹100 each
            </span>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E9E2D8] bg-[#F7F3ED]/60 p-5">
              <p className="text-sm font-bold text-[#24211F]">Daksh</p>
              <p className="tabular-nums mt-1 text-xs text-[#77716B]">Paid ₹200</p>
              <p className="tabular-nums mt-3 text-sm font-bold text-[#166534]">Receives ₹100</p>
            </div>
            <div className="rounded-xl border border-[#E9E2D8] bg-[#F7F3ED]/60 p-5">
              <p className="text-sm font-bold text-[#24211F]">Rahul</p>
              <p className="tabular-nums mt-1 text-xs text-[#77716B]">Paid ₹100</p>
              <p className="tabular-nums mt-3 text-sm font-bold text-[#77716B]">Owes ₹0</p>
            </div>
            <div className="rounded-xl border border-[#E9E2D8] bg-[#F7F3ED]/60 p-5">
              <p className="text-sm font-bold text-[#24211F]">Meet</p>
              <p className="tabular-nums mt-1 text-xs text-[#77716B]">Paid ₹0</p>
              <p className="tabular-nums mt-3 text-sm font-bold text-[#681D32]">Owes ₹100</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3 rounded-xl border border-[#B89452]/40 bg-[#421321] px-5 py-3.5 text-sm font-semibold text-white">
            <span>Meet</span>
            <ArrowRight className="h-4 w-4 text-[#D9C18B]" />
            <span className="tabular-nums rounded bg-white/10 px-2.5 py-0.5 text-[#D9C18B]">
              ₹100
            </span>
            <ArrowRight className="h-4 w-4 text-[#D9C18B]" />
            <span>Daksh</span>
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="border-y border-[#E9E2D8] bg-[#FFFFFF] py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-[#681D32]" />
            <div>
              <h3 className="text-base font-bold text-[#24211F]">
                Private financial records, protected by design
              </h3>
              <p className="text-xs text-[#77716B]">
                Argon2id password hashing, HttpOnly refresh sessions, and strict user-level data
                isolation.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#681D32]">
            <Lock className="h-4 w-4 text-[#B89452]" />
            User &amp; Group Access Control
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h2 className="font-editorial text-center text-3xl font-bold text-[#24211F]">
          Frequently Asked Questions
        </h2>
        <div className="mt-8 divide-y divide-[#E9E2D8] border-y border-[#E9E2D8]">
          {FAQS.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-[#24211F]"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#77716B] transition ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open && <p className="pb-4 text-sm text-[#77716B]">{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#B89452]/30 bg-[#421321] px-6 py-14 text-center text-white sm:px-12">
          <h2 className="font-editorial text-3xl font-bold sm:text-4xl">
            Bring every rupee into focus.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-[#D9C18B]">
            Your Money. Your Hisab. Your Control.
          </p>
          <Link
            to="/signup"
            className="mt-7 inline-flex items-center gap-2 rounded-lg border border-[#D9C18B]/50 bg-[#681D32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#521627]"
          >
            Start Your HisabSetu Journey
            <ArrowRight className="h-4 w-4 text-[#D9C18B]" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E9E2D8] bg-[#FFFFFF] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-xs text-[#77716B] sm:flex-row sm:px-6 lg:px-8">
          <HisabSetuLogo height={28} />
          <div className="flex flex-wrap justify-center gap-6 font-medium">
            <a href="#features" className="hover:text-[#24211F]">
              Features
            </a>
            <a href="#security" className="hover:text-[#24211F]">
              Security
            </a>
            <a href="#faq" className="hover:text-[#24211F]">
              FAQ
            </a>
          </div>
          <p>&copy; {new Date().getFullYear()} HisabSetu. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
