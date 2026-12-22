import { useState } from "react";
import { HisabSetuLogo } from "../components/HisabSetuLogo.js";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Handshake,
  Lock,
  Menu,
  PiggyBank,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";

const FEATURES = [
  {
    title: "Personal Wallet",
    icon: Wallet,
    points: ["Track pocket money", "Record income", "Monitor balance"],
  },
  {
    title: "Smart Expense Tracking",
    icon: CreditCard,
    points: ["Daily expense recording", "Categories & payment methods", "Transaction history"],
  },
  {
    title: "Group Expense Splitting",
    icon: Users,
    points: ["Create groups & add friends", "Split shared bills", "Multiple payer support"],
  },
  {
    title: "Smart Settlements",
    icon: Handshake,
    points: ["Automatically calculate balances", "Show who owes whom", "Track settlement history"],
  },
  {
    title: "Financial Analytics",
    icon: BarChart3,
    points: ["Weekly & monthly reports", "Yearly overview", "Spending charts"],
  },
  {
    title: "Budget Management",
    icon: PiggyBank,
    points: ["Monthly budgets", "Category budgets", "Spending progress"],
  },
];

const FAQS = [
  {
    q: "What is PocketWise?",
    a: "PocketWise is a personal finance and shared expense management platform that helps you track pocket money, daily expenses, budgets, and group bill splits in one place.",
  },
  {
    q: "Is PocketWise free?",
    a: "Yes. You can create an account, manage your personal wallet, track expenses, and split bills with friends for free.",
  },
  {
    q: "Can I track pocket money?",
    a: "Yes. You can record pocket money from home, part-time income, gifts, and other income sources directly into your personal wallet.",
  },
  {
    q: "Can I split expenses with friends?",
    a: "Yes. You can create groups, add friends, and split shared bills equally or by exact amounts, percentages, or shares.",
  },
  {
    q: "Can multiple people pay for one bill?",
    a: "Yes. PocketWise supports multiple payers on a single group expense and automatically computes who owes whom.",
  },
  {
    q: "Can I download financial reports?",
    a: "Yes. You can export filtered transactions to CSV and print or save A4 PDF financial reports for weekly, monthly, yearly, or custom date ranges.",
  },
  {
    q: "Is my financial information private?",
    a: "Yes. Personal wallet records are strictly scoped to your authenticated user account, and group data is accessible only to authorized group members.",
  },
];

export function LandingPage({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div id="home" className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
      {/* SECTION A — NAVIGATION BAR */}
      <header className="sticky top-0 z-40 border-b border-[#DED8D0] bg-[#FFFFFF]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center">
            <HisabSetuLogo height={40} />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-stone-600 md:flex">
            <a href="#home" className="hover:text-[#800020]">
              Home
            </a>
            <a href="#features" className="hover:text-[#800020]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#800020]">
              How It Works
            </a>
            <a href="#about" className="hover:text-[#800020]">
              About
            </a>
            <a href="#faq" className="hover:text-[#800020]">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <Link
                to="/app/dashboard"
                className="rounded-xl bg-[#800020] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#600018]"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-[#EAE5DE]"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="rounded-xl bg-[#800020] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#600018]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3 text-sm font-medium text-slate-700">
              <a href="#home" onClick={() => setMobileMenuOpen(false)}>
                Home
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
                How It Works
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)}>
                About
              </a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)}>
                FAQ
              </a>
              <div className="flex gap-3 pt-2">
                {isAuthenticated ? (
                  <Link
                    to="/app/dashboard"
                    className="flex-1 rounded-xl bg-[#059669] py-2 text-center font-semibold text-white"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="flex-1 rounded-xl border border-slate-300 py-2 text-center font-semibold text-slate-700"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/signup"
                      className="flex-1 rounded-xl bg-[#059669] py-2 text-center font-semibold text-white"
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

      {/* SECTION B — HERO SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DED8D0] bg-[#F3E6EA] px-3 py-1 text-xs font-semibold text-[#800020]">
              Personal Finance &amp; Group Expense Platform
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
              Take Control of Your Money. Together.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-stone-600 sm:text-lg">
              Track your income, manage daily expenses, plan your budget, and split bills with
              friends — all in one smart financial platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-[#800020] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#600018]"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-[#DED8D0] bg-[#FFFFFF] px-6 py-3 text-sm font-semibold text-stone-800 transition hover:bg-[#EAE5DE]/60"
              >
                Explore Features
              </a>
            </div>
          </div>

          {/* Designed Dashboard Preview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Illustrative Preview</p>
                <p className="text-sm font-bold text-slate-900">HisabSetu Overview</p>
              </div>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                INR (₹)
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#800020] p-4 text-white">
                <p className="text-[11px] text-[#F3E6EA]">Wallet Balance</p>
                <p className="tabular-nums mt-1 text-xl font-bold">₹14,250.00</p>
              </div>
              <div className="rounded-xl border border-[#DED8D0] bg-[#EAE5DE]/50 p-4">
                <p className="text-[11px] text-stone-500">Monthly Spending</p>
                <p className="tabular-nums mt-1 text-xl font-bold text-stone-900">₹5,750.00</p>
              </div>
            </div>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-slate-700">Pocket Money from Home</span>
                <span className="font-semibold text-[#059669]">+₹10,000.00</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-slate-700">Group Dinner Split (UPI)</span>
                <span className="font-semibold text-rose-600">-₹300.00</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C — TRUST / VALUE SECTION */}
      <section id="about" className="border-y border-slate-200 bg-white py-12">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            "Manage your money",
            "Track every expense",
            "Split bills effortlessly",
            "Make smarter financial decisions",
          ].map((item) => (
            <div key={item} className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
              <span className="text-sm font-semibold text-slate-800">{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION D — CORE FEATURES */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-slate-900">Everything You Need to Manage Money</h2>
          <p className="mt-3 text-sm text-slate-600">
            Built for students, young professionals, and friend groups who want clarity over every
            rupee.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-emerald-200"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{f.title}</h3>
                <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION E — HOW IT WORKS */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-slate-900">How It Works</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: "01", title: "Create your account", desc: "Sign up in seconds with your email." },
              {
                step: "02",
                title: "Track your income and expenses",
                desc: "Log pocket money, UPI, cash, and card spending.",
              },
              {
                step: "03",
                title: "Create groups and split bills",
                desc: "Add friends and record single or multi-payer bills.",
              },
              {
                step: "04",
                title: "Understand your financial position",
                desc: "View analytics, budgets, and exportable reports.",
              },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
                <span className="text-xs font-bold text-[#059669]">STEP {item.step}</span>
                <h3 className="mt-2 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION F & G — PERSONAL FINANCE & GROUP EXPENSE PREVIEWS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Section F */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Personal Finance Preview</h3>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                Illustrative Preview Data
              </span>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Balance</p>
                <p className="mt-1 text-sm font-bold text-slate-900">₹14,250</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-[11px] text-[#059669]">Income</p>
                <p className="mt-1 text-sm font-bold text-[#059669]">₹20,000</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3">
                <p className="text-[11px] text-rose-600">Expenses</p>
                <p className="mt-1 text-sm font-bold text-rose-600">₹5,750</p>
              </div>
            </div>
            <div className="mt-5 space-y-2.5 text-xs">
              {[
                { label: "Food & Dining", pct: 45, amount: "₹2,587" },
                { label: "Transport", pct: 30, amount: "₹1,725" },
                { label: "Education", pct: 25, amount: "₹1,438" },
              ].map((cat) => (
                <div key={cat.label}>
                  <div className="flex justify-between font-medium text-slate-700">
                    <span>{cat.label}</span>
                    <span>{cat.amount}</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#059669]"
                      style={{ width: `${cat.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section G */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Multi-Payer Group Split Example</h3>
              <TrendingUp className="h-5 w-5 text-[#059669]" />
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Total bill: <span className="font-bold text-slate-900">₹300</span> (Equal share: ₹100
              each)
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-semibold text-slate-900">Daksh</p>
                <p className="mt-1 text-slate-500">Paid: ₹200</p>
                <p className="mt-1 font-semibold text-[#059669]">Receives ₹100</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-semibold text-slate-900">Rahul</p>
                <p className="mt-1 text-slate-500">Paid: ₹100</p>
                <p className="mt-1 font-semibold text-slate-600">Owes ₹0</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-semibold text-slate-900">Meet</p>
                <p className="mt-1 text-slate-500">Paid: ₹0</p>
                <p className="mt-1 font-semibold text-rose-600">Owes ₹100</p>
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[#064E3B]">
              Settlement: Meet pays ₹100 to Daksh — settled in 1 transfer.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION H — SECURITY */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#059669]">
                <ShieldCheck className="h-4 w-4" />
                Privacy &amp; Access Control
              </div>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                Built for Private Financial Records
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Every personal wallet and transaction is scoped to your authenticated account. Group
                expenses are visible only to authorized group members.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                "Secure Argon2id authentication",
                "Private personal financial records",
                "User-level access control",
                "Protected group information",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-slate-700"
                >
                  <Lock className="h-4 w-4 text-[#059669]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION I — FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold text-slate-900">Frequently Asked Questions</h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={faq.q} className="rounded-2xl border border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open && <p className="px-5 pb-4 text-sm text-slate-600">{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION J — FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#800020] px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Your Money Deserves Better Management.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#F3E6EA]">
            Start tracking your personal wallet, daily expenses, budgets, and shared bills today.
          </p>
          <Link
            to="/signup"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FFFFFF] px-6 py-3 text-sm font-semibold text-[#800020] transition hover:bg-[#F3E6EA]"
          >
            Start Using HisabSetu
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* SECTION K — FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-sm text-slate-600 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center">
            <HisabSetuLogo height={36} />
          </div>
          <div className="flex flex-wrap justify-center gap-6 text-xs font-medium">
            <a href="#features" className="hover:text-[#059669]">
              Features
            </a>
            <a href="#about" className="hover:text-[#059669]">
              About
            </a>
            <a href="#faq" className="hover:text-[#059669]">
              Privacy Policy
            </a>
            <a href="#faq" className="hover:text-[#059669]">
              Terms of Service
            </a>
          </div>
          <p className="text-xs text-slate-500">
            &copy; {new Date().getFullYear()} HisabSetu. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
