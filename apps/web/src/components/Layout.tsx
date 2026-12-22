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
  { to: "/app/wallet", label: "Wallet", icon: Wallet },
  { to: "/app/transactions", label: "Transactions", icon: CreditCard },
  { to: "/app/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/app/groups", label: "Groups", icon: Users },
  { to: "/app/settlements", label: "Settlements", icon: Handshake },
  { to: "/app/reports", label: "Reports", icon: BarChart3 },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export function Layout({ user, title, onLogout, onOpenModal, children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F7F3ED] text-[#24211F]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Royal Burgundy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#421321] text-[#F7F3ED] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="rounded-lg bg-[#FFFFFF] px-2.5 py-1">
            <HisabSetuLogo height={30} />
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-white/70 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "border-l-2 border-[#B89452] bg-[#681D32] font-semibold text-white"
                      : "text-white/75 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 text-[#D9C18B]" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#681D32]/60 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-xs text-white/65">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-[#D9C18B]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 border-b border-[#E9E2D8] bg-[#FFFFFF]/95 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-3.5 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-[#24211F] hover:bg-[#F7F3ED] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-editorial text-2xl font-bold text-[#24211F]">{title}</h1>
                <p className="flex items-center gap-1.5 text-xs text-[#77716B]">
                  <Calendar className="h-3.5 w-3.5 text-[#B89452]" />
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#B89452]/40 bg-[#681D32] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#421321] sm:text-sm"
              >
                <Plus className="h-4 w-4 text-[#D9C18B]" />
                Add Income
              </button>
              <button
                type="button"
                onClick={() => onOpenModal("expense")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9E2D8] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#24211F] transition hover:border-[#B89452] sm:text-sm"
              >
                <ArrowUpRight className="h-4 w-4 text-[#681D32]" />
                Add Expense
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#E9E2D8] bg-[#FFFFFF] py-2 lg:hidden">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                  isActive ? "text-[#681D32]" : "text-[#77716B]"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
