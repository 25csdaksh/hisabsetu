import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  CreditCard,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  Settings,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { AuthUser } from "./AuthScreen.js";
import { HisabSetuLogo } from "./HisabSetuLogo.js";

interface LayoutProps {
  user: AuthUser;
  title: string;
  onLogout: () => void;
  onOpenModal: (type: "income" | "expense") => void;
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: "/app/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/app/wallet", label: "My Wallet", icon: Wallet },
  { to: "/app/transactions", label: "Transactions", icon: CreditCard },
  { to: "/app/groups", label: "Groups", icon: Users },
  { to: "/app/settlements", label: "Settlements", icon: Handshake },
  { to: "/app/reports", label: "Reports & Analytics", icon: BarChart3 },
  { to: "/app/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export function Layout({ user, title, onLogout, onOpenModal, children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F8F6F2] text-[#1C1917]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar (Warm Stone 30%) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#DED8D0] bg-[#EAE5DE] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#DED8D0] px-6 py-5">
          <HisabSetuLogo height={36} />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-stone-500 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#F3E6EA] font-semibold text-[#800020]"
                      : "text-stone-700 hover:bg-[#DED8D0]/60 hover:text-stone-900"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#DED8D0] p-4">
          <div className="flex items-center justify-between rounded-xl border border-[#DED8D0] bg-[#FFFFFF] p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-stone-900">{user.name}</p>
              <p className="truncate text-xs text-stone-500">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-stone-400 transition hover:bg-[#F3E6EA] hover:text-[#800020]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content (Pearl White 60%) */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 border-b border-[#DED8D0] bg-[#FFFFFF]/95 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-3.5 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-stone-600 hover:bg-[#EAE5DE] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-stone-900">{title}</h1>
                <p className="flex items-center gap-1.5 text-xs text-stone-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date().toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenModal("income")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#800020] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#600018] sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                Add Income
              </button>
              <button
                type="button"
                onClick={() => onOpenModal("expense")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED8D0] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-stone-800 transition hover:bg-[#EAE5DE]/50 sm:text-sm"
              >
                <ArrowUpRight className="h-4 w-4 text-[#800020]" />
                Add Expense
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#DED8D0] bg-[#FFFFFF] py-2 lg:hidden">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                  isActive ? "text-[#800020]" : "text-stone-500"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label.split(" ")[0]}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
