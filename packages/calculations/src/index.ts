import type { ExpensePayerInput, ExpenseSplitInput, SettlementTransfer } from "@pocketwise/shared";

/**
 * Round a monetary value to 2 decimal places using standard half-up rounding.
 */
export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Compute net balances per user from a list of payers and splits.
 * Positive balance = user is owed money; negative balance = user owes money.
 */
export function calculateNetBalances(
  payers: ExpensePayerInput[],
  splits: ExpenseSplitInput[]
): Record<string, number> {
  const balances: Record<string, number> = {};

  for (const payer of payers) {
    balances[payer.userId] = roundCurrency((balances[payer.userId] ?? 0) + payer.amountPaid);
  }

  for (const split of splits) {
    balances[split.userId] = roundCurrency((balances[split.userId] ?? 0) - split.amountOwed);
  }

  return balances;
}

/**
 * Compute minimal settlement transfers ("Who Owes Whom") from net balances.
 */
export function computeSettlements(netBalances: Record<string, number>): SettlementTransfer[] {
  const debtors: Array<{ userId: string; amount: number }> = [];
  const creditors: Array<{ userId: string; amount: number }> = [];

  for (const [userId, balance] of Object.entries(netBalances)) {
    const rounded = roundCurrency(balance);
    if (rounded < -0.01) {
      debtors.push({ userId, amount: Math.abs(rounded) });
    } else if (rounded > 0.01) {
      creditors.push({ userId, amount: rounded });
    }
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    if (!debtor || !creditor) break;

    const settledAmount = roundCurrency(Math.min(debtor.amount, creditor.amount));
    if (settledAmount > 0) {
      transfers.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amount: settledAmount,
      });
    }

    debtor.amount = roundCurrency(debtor.amount - settledAmount);
    creditor.amount = roundCurrency(creditor.amount - settledAmount);

    if (debtor.amount <= 0.01) i++;
    if (creditor.amount <= 0.01) j++;
  }

  return transfers;
}

/**
 * Format integer paise into Indian Rupee notation (e.g., ₹1,23,456.78).
 */
export function formatIndianCurrency(paise: number): string {
  const isNegative = paise < 0;
  const absRupees = Math.abs(paise) / 100;
  const formatted = absRupees.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${isNegative ? "-" : ""}₹${formatted}`;
}

/**
 * Compute percentage change between current and previous period with zero-denominator safety.
 */
export function calculatePeriodComparison(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return Math.round(((current - previous) / previous) * 10000) / 100;
}

/**
 * Get exact Monday 00:00:00.000Z to Sunday 23:59:59.999Z boundaries for a given date.
 */
export function getWeekBoundaries(date: Date): { start: Date; end: Date } {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(d);
  start.setUTCDate(d.getUTCDate() + diffToMonday);
  start.setUTCHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return { start, end };
}

/**
 * Get exact calendar month boundaries handling 28, 29 (leap year), 30, and 31 days.
 */
export function getMonthBoundaries(year: number, monthIndex: number): { start: Date; end: Date } {
  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));
  return { start, end };
}

/**
 * Get exact calendar year boundaries (Jan 1 to Dec 31).
 */
export function getYearBoundaries(year: number): { start: Date; end: Date } {
  const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
  return { start, end };
}

/**
 * Escape a CSV cell according to RFC-4180 and prevent spreadsheet formula injection.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  // Prevent formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Build a UTF-8 BOM prefixed CSV string from headers and rows.
 */
export function buildSafeCsv(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const BOM = "\uFEFF";
  const headerLine = headers.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return BOM + [headerLine, ...dataLines].join("\r\n");
}
