import crypto from "node:crypto";
import { PaymentMethod, Prisma, prisma, TransactionType } from "@pocketwise/database";
import type {
  CreateExpenseInput,
  CreateIncomeInput,
  UpdateTransactionInput,
  WalletTransactionQueryInput,
} from "@pocketwise/validation";
import { AppError } from "../utils/errors.js";

export async function getOrCreateDefaultWallet(userId: string) {
  const existing = await prisma.wallet.findFirst({
    where: { userId, isDefault: true },
  });
  if (existing) return existing;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { defaultCurrency: true },
  });
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }

  return prisma.wallet.create({
    data: {
      userId,
      name: "Pocket Cash",
      balance: 0,
      currency: user.defaultCurrency,
      isDefault: true,
    },
  });
}

export async function getWalletSummary(userId: string) {
  const wallet = await getOrCreateDefaultWallet(userId);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [incomeAgg, expenseAgg, monthlyExpenseAgg, recentTransactions] = await Promise.all([
    prisma.walletTransaction.aggregate({
      where: { walletId: wallet.id, type: TransactionType.INCOME },
      _sum: { amount: true },
    }),
    prisma.walletTransaction.aggregate({
      where: { walletId: wallet.id, type: TransactionType.EXPENSE },
      _sum: { amount: true },
    }),
    prisma.walletTransaction.aggregate({
      where: {
        walletId: wallet.id,
        type: TransactionType.EXPENSE,
        occurredAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    }),
    prisma.walletTransaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { occurredAt: "desc" },
      take: 5,
      include: {
        category: {
          select: { id: true, name: true, icon: true, color: true, type: true },
        },
      },
    }),
  ]);

  const totalIncome = incomeAgg._sum.amount ?? 0;
  const totalExpenses = expenseAgg._sum.amount ?? 0;
  const monthlySpending = monthlyExpenseAgg._sum.amount ?? 0;
  const openingBalance = wallet.balance - totalIncome + totalExpenses;

  return {
    wallet,
    currentBalance: wallet.balance,
    openingBalance,
    totalIncome,
    totalExpenses,
    monthlySpending,
    recentTransactions,
  };
}

export async function listTransactions(userId: string, query: WalletTransactionQueryInput) {
  const wallet = await getOrCreateDefaultWallet(userId);

  const where: Prisma.WalletTransactionWhereInput = {
    walletId: wallet.id,
    userId,
    ...(query.type ? { type: query.type as TransactionType } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.paymentMethod ? { paymentMethod: query.paymentMethod as PaymentMethod } : {}),
    ...(query.search
      ? {
          OR: [
            { description: { contains: query.search, mode: "insensitive" } },
            { source: { contains: query.search, mode: "insensitive" } },
            { notes: { contains: query.search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...((query.startDate || query.endDate) && {
      occurredAt: {
        ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
        ...(query.endDate ? { lte: new Date(query.endDate) } : {}),
      },
    }),
  };

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    prisma.walletTransaction.findMany({
      where,
      orderBy: { occurredAt: "desc" },
      skip,
      take: query.limit,
      include: {
        category: {
          select: { id: true, name: true, icon: true, color: true, type: true },
        },
      },
    }),
    prisma.walletTransaction.count({ where }),
  ]);

  return {
    items,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function recordIncome(userId: string, input: CreateIncomeInput) {
  const wallet = await getOrCreateDefaultWallet(userId);

  if (input.idempotencyKey) {
    const existing = await prisma.walletTransaction.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { category: true },
    });
    if (existing) {
      if (existing.userId !== userId) {
        throw new AppError(409, "IDEMPOTENCY_CONFLICT", "Idempotency key already used");
      }
      return { transaction: existing, wallet };
    }
  }

  return prisma.$transaction(async (tx) => {
    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: input.amount } },
    });

    const transaction = await tx.walletTransaction.create({
      data: {
        userId,
        walletId: wallet.id,
        categoryId: input.categoryId ?? null,
        type: TransactionType.INCOME,
        amount: input.amount,
        paymentMethod: input.paymentMethod as PaymentMethod,
        source: input.source,
        description: input.description ?? null,
        notes: input.notes ?? null,
        idempotencyKey: input.idempotencyKey ?? crypto.randomUUID(),
        occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
      },
      include: { category: true },
    });

    return { transaction, wallet: updatedWallet };
  });
}

export async function recordExpense(userId: string, input: CreateExpenseInput) {
  const wallet = await getOrCreateDefaultWallet(userId);

  if (input.idempotencyKey) {
    const existing = await prisma.walletTransaction.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { category: true },
    });
    if (existing) {
      if (existing.userId !== userId) {
        throw new AppError(409, "IDEMPOTENCY_CONFLICT", "Idempotency key already used");
      }
      return { transaction: existing, wallet };
    }
  }

  return prisma.$transaction(async (tx) => {
    // Atomic conditional update prevents race conditions & negative balances
    const result = await tx.wallet.updateMany({
      where: {
        id: wallet.id,
        balance: { gte: input.amount },
      },
      data: {
        balance: { decrement: input.amount },
      },
    });

    if (result.count === 0) {
      throw new AppError(400, "INSUFFICIENT_BALANCE", "Insufficient wallet balance for this expense");
    }

    const updatedWallet = await tx.wallet.findUniqueOrThrow({ where: { id: wallet.id } });

    const transaction = await tx.walletTransaction.create({
      data: {
        userId,
        walletId: wallet.id,
        categoryId: input.categoryId ?? null,
        type: TransactionType.EXPENSE,
        amount: input.amount,
        paymentMethod: input.paymentMethod as PaymentMethod,
        description: input.description,
        notes: input.notes ?? null,
        idempotencyKey: input.idempotencyKey ?? crypto.randomUUID(),
        occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
      },
      include: { category: true },
    });

    return { transaction, wallet: updatedWallet };
  });
}

export async function getTransactionById(userId: string, transactionId: string) {
  const tx = await prisma.walletTransaction.findUnique({
    where: { id: transactionId },
    include: { category: true },
  });

  if (!tx) {
    throw new AppError(404, "NOT_FOUND", "Transaction not found");
  }

  if (tx.userId !== userId) {
    throw new AppError(403, "FORBIDDEN", "You do not have access to this transaction");
  }

  return tx;
}

export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: UpdateTransactionInput
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.walletTransaction.findUnique({
      where: { id: transactionId },
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Transaction not found");
    }
    if (existing.userId !== userId) {
      throw new AppError(403, "FORBIDDEN", "You do not have access to this transaction");
    }

    if (input.amount !== undefined && input.amount !== existing.amount) {
      const diff = input.amount - existing.amount;
      if (existing.type === TransactionType.INCOME) {
        if (diff < 0) {
          const res = await tx.wallet.updateMany({
            where: { id: existing.walletId, balance: { gte: Math.abs(diff) } },
            data: { balance: { decrement: Math.abs(diff) } },
          });
          if (res.count === 0) {
            throw new AppError(400, "INSUFFICIENT_BALANCE", "Cannot reduce income below current balance");
          }
        } else {
          await tx.wallet.update({
            where: { id: existing.walletId },
            data: { balance: { increment: diff } },
          });
        }
      } else if (existing.type === TransactionType.EXPENSE) {
        if (diff > 0) {
          const res = await tx.wallet.updateMany({
            where: { id: existing.walletId, balance: { gte: diff } },
            data: { balance: { decrement: diff } },
          });
          if (res.count === 0) {
            throw new AppError(400, "INSUFFICIENT_BALANCE", "Insufficient balance for updated expense");
          }
        } else {
          await tx.wallet.update({
            where: { id: existing.walletId },
            data: { balance: { increment: Math.abs(diff) } },
          });
        }
      }
    }

    const updated = await tx.walletTransaction.update({
      where: { id: transactionId },
      data: {
        ...(input.amount !== undefined ? { amount: input.amount } : {}),
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.source !== undefined ? { source: input.source } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.paymentMethod !== undefined
          ? { paymentMethod: input.paymentMethod as PaymentMethod }
          : {}),
        ...(input.occurredAt !== undefined ? { occurredAt: new Date(input.occurredAt) } : {}),
      },
      include: { category: true },
    });

    const wallet = await tx.wallet.findUniqueOrThrow({ where: { id: existing.walletId } });
    return { transaction: updated, wallet };
  });
}

export async function deleteTransaction(userId: string, transactionId: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.walletTransaction.findUnique({
      where: { id: transactionId },
    });

    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Transaction not found");
    }
    if (existing.userId !== userId) {
      throw new AppError(403, "FORBIDDEN", "You do not have access to this transaction");
    }

    // Reverse ledger effect
    if (existing.type === TransactionType.EXPENSE) {
      await tx.wallet.update({
        where: { id: existing.walletId },
        data: { balance: { increment: existing.amount } },
      });
    } else if (existing.type === TransactionType.INCOME) {
      const res = await tx.wallet.updateMany({
        where: { id: existing.walletId, balance: { gte: existing.amount } },
        data: { balance: { decrement: existing.amount } },
      });
      if (res.count === 0) {
        throw new AppError(
          400,
          "INSUFFICIENT_BALANCE",
          "Cannot delete income because funds have already been spent"
        );
      }
    }

    await tx.walletTransaction.delete({ where: { id: transactionId } });
    const wallet = await tx.wallet.findUniqueOrThrow({ where: { id: existing.walletId } });
    return { deletedId: transactionId, wallet };
  });
}

const categoryCache = new Map<string, { data: unknown[]; expiresAt: number }>();
const CATEGORY_CACHE_TTL_MS = 5 * 60 * 1000;

export async function listCategories(userId: string) {
  const cached = categoryCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const data = await prisma.expenseCategory.findMany({
    where: {
      OR: [{ isSystem: true, userId: null }, { userId }],
    },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });

  categoryCache.set(userId, { data, expiresAt: Date.now() + CATEGORY_CACHE_TTL_MS });
  return data;
}

export async function getAnalyticsSummary(userId: string) {
  const wallet = await getOrCreateDefaultWallet(userId);
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sevenDaysAgo = new Date(startOfDay);
  sevenDaysAgo.setDate(startOfDay.getDate() - 6);

  const [daily, weekly, monthly, byCategory, totals, profile, recent7Days, categories] =
    await Promise.all([
      prisma.walletTransaction.aggregate({
        where: { walletId: wallet.id, type: TransactionType.EXPENSE, occurredAt: { gte: startOfDay } },
        _sum: { amount: true },
      }),
      prisma.walletTransaction.aggregate({
        where: { walletId: wallet.id, type: TransactionType.EXPENSE, occurredAt: { gte: startOfWeek } },
        _sum: { amount: true },
      }),
      prisma.walletTransaction.aggregate({
        where: { walletId: wallet.id, type: TransactionType.EXPENSE, occurredAt: { gte: startOfMonth } },
        _sum: { amount: true },
      }),
      prisma.walletTransaction.groupBy({
        by: ["categoryId"],
        where: { walletId: wallet.id, type: TransactionType.EXPENSE },
        _sum: { amount: true },
      }),
      prisma.walletTransaction.groupBy({
        by: ["type"],
        where: { walletId: wallet.id },
        _sum: { amount: true },
      }),
      prisma.userProfile.findUnique({
        where: { userId },
        select: { monthlyBudget: true },
      }),
      prisma.walletTransaction.findMany({
        where: { walletId: wallet.id, occurredAt: { gte: sevenDaysAgo } },
        select: { type: true, amount: true, occurredAt: true },
      }),
      prisma.expenseCategory.findMany({
        where: { OR: [{ isSystem: true, userId: null }, { userId }] },
        select: { id: true, name: true, color: true },
      }),
    ]);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const trendMap = new Map<string, { date: string; income: number; expense: number }>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    trendMap.set(key, { date: key, income: 0, expense: 0 });
  }
  for (const tx of recent7Days) {
    const key = tx.occurredAt.toISOString().slice(0, 10);
    const entry = trendMap.get(key);
    if (entry) {
      if (tx.type === TransactionType.INCOME) entry.income += tx.amount;
      else if (tx.type === TransactionType.EXPENSE) entry.expense += tx.amount;
    }
  }

  return {
    dailyExpenses: daily._sum.amount ?? 0,
    weeklyExpenses: weekly._sum.amount ?? 0,
    monthlyExpenses: monthly._sum.amount ?? 0,
    monthlyBudget: profile?.monthlyBudget ?? 0,
    categoryBreakdown: byCategory.map((c) => {
      const cat = c.categoryId ? catMap.get(c.categoryId) : undefined;
      return {
        categoryId: c.categoryId,
        categoryName: cat?.name ?? "Uncategorized",
        categoryColor: cat?.color ?? "#64748B",
        totalAmount: c._sum.amount ?? 0,
      };
    }),
    incomeVsExpense: totals.map((t) => ({
      type: t.type,
      totalAmount: t._sum.amount ?? 0,
    })),
    dailyTrend: Array.from(trendMap.values()),
  };
}

import {
  buildSafeCsv,
  calculatePeriodComparison,
  formatIndianCurrency,
  getMonthBoundaries,
  getWeekBoundaries,
  getYearBoundaries,
} from "@pocketwise/calculations";

export interface ReportQuery {
  period: "weekly" | "monthly" | "yearly" | "custom";
  date?: string;
  startDate?: string;
  endDate?: string;
}

export async function getFinancialReport(userId: string, query: ReportQuery) {
  const wallet = await getOrCreateDefaultWallet(userId);
  const refDate = query.date ? new Date(query.date) : new Date();

  let start: Date;
  let end: Date;
  let prevStart: Date;
  let prevEnd: Date;

  if (query.period === "weekly") {
    ({ start, end } = getWeekBoundaries(refDate));
    const prevRef = new Date(start);
    prevRef.setUTCDate(prevRef.getUTCDate() - 7);
    ({ start: prevStart, end: prevEnd } = getWeekBoundaries(prevRef));
  } else if (query.period === "yearly") {
    const year = refDate.getUTCFullYear();
    ({ start, end } = getYearBoundaries(year));
    ({ start: prevStart, end: prevEnd } = getYearBoundaries(year - 1));
  } else if (query.period === "custom" && query.startDate && query.endDate) {
    start = new Date(query.startDate);
    end = new Date(query.endDate);
    const durationMs = Math.max(1, end.getTime() - start.getTime());
    prevEnd = new Date(start.getTime() - 1);
    prevStart = new Date(prevEnd.getTime() - durationMs);
  } else {
    const year = refDate.getUTCFullYear();
    const month = refDate.getUTCMonth();
    ({ start, end } = getMonthBoundaries(year, month));
    const prevMonthDate = new Date(Date.UTC(year, month - 1, 1));
    ({ start: prevStart, end: prevEnd } = getMonthBoundaries(
      prevMonthDate.getUTCFullYear(),
      prevMonthDate.getUTCMonth()
    ));
  }

  const [transactions, prevExpenseAgg] = await Promise.all([
    prisma.walletTransaction.findMany({
      where: {
        walletId: wallet.id,
        occurredAt: { gte: start, lte: end },
      },
      include: { category: { select: { id: true, name: true, color: true } } },
      orderBy: { occurredAt: "asc" },
    }),
    prisma.walletTransaction.aggregate({
      where: {
        walletId: wallet.id,
        type: TransactionType.EXPENSE,
        occurredAt: { gte: prevStart, lte: prevEnd },
      },
      _sum: { amount: true },
    }),
  ]);

  let totalIncome = 0;
  let totalExpenditure = 0;
  const dayMap = new Map<string, { label: string; income: number; expense: number }>();
  const catMap = new Map<string, { name: string; color: string; amount: number }>();

  for (const tx of transactions) {
    const dayKey = tx.occurredAt.toISOString().slice(0, 10);
    const dayEntry = dayMap.get(dayKey) ?? { label: dayKey, income: 0, expense: 0 };
    if (tx.type === TransactionType.INCOME) {
      totalIncome += tx.amount;
      dayEntry.income += tx.amount;
    } else if (tx.type === TransactionType.EXPENSE) {
      totalExpenditure += tx.amount;
      dayEntry.expense += tx.amount;

      const catName = tx.category?.name ?? "Uncategorized";
      const catColor = tx.category?.color ?? "#64748B";
      const catEntry = catMap.get(catName) ?? { name: catName, color: catColor, amount: 0 };
      catEntry.amount += tx.amount;
      catMap.set(catName, catEntry);
    }
    dayMap.set(dayKey, dayEntry);
  }

  const daysCount = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const averageDailySpending = Math.round(totalExpenditure / daysCount);
  const averageTransactionAmount =
    transactions.length > 0 ? Math.round((totalExpenditure + totalIncome) / transactions.length) : 0;

  let highestSpendingDay: { date: string; amount: number } | null = null;
  for (const d of dayMap.values()) {
    if (!highestSpendingDay || d.expense > highestSpendingDay.amount) {
      highestSpendingDay = { date: d.label, amount: d.expense };
    }
  }

  const categorySpending = Array.from(catMap.values())
    .sort((a, b) => b.amount - a.amount)
    .map((c) => ({
      ...c,
      percentage: totalExpenditure > 0 ? Math.round((c.amount / totalExpenditure) * 10000) / 100 : 0,
    }));

  const topSpendingCategory = categorySpending[0] ?? null;
  const previousExpenditure = prevExpenseAgg._sum.amount ?? 0;
  const percentageChange = calculatePeriodComparison(totalExpenditure, previousExpenditure);

  return {
    period: query.period,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    totalIncome,
    totalExpenditure,
    netSavings: totalIncome - totalExpenditure,
    transactionCount: transactions.length,
    averageDailySpending,
    averageTransactionAmount,
    highestSpendingDay,
    topSpendingCategory,
    categorySpending,
    previousExpenditure,
    percentageChange,
    timeline: Array.from(dayMap.values()),
    transactions,
  };
}

export async function exportTransactionsCsv(userId: string, query: WalletTransactionQueryInput) {
  const { items } = await listTransactions(userId, { ...query, page: 1, limit: 100 });
  const headers = ["Date", "Type", "Description / Source", "Category", "Payment Method", "Amount (INR)", "Notes"];
  const rows = items.map((tx) => [
    new Date(tx.occurredAt).toISOString().slice(0, 10),
    tx.type,
    tx.description || tx.source || "",
    tx.category?.name ?? "Uncategorized",
    tx.paymentMethod,
    formatIndianCurrency(tx.amount),
    tx.notes ?? "",
  ]);
  return buildSafeCsv(headers, rows);
}
