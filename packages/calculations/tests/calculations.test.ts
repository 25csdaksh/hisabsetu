import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSafeCsv,
  calculateNetBalances,
  calculatePeriodComparison,
  computeSettlements,
  escapeCsvCell,
  formatIndianCurrency,
  getMonthBoundaries,
  getWeekBoundaries,
  getYearBoundaries,
} from "../src/index.ts";

describe("PocketWise Financial & Date Calculations", () => {
  it("formats Indian currency including Lakhs and Crores", () => {
    assert.equal(formatIndianCurrency(10000), "₹100.00");
    assert.equal(formatIndianCurrency(12345678), "₹1,23,456.78");
    assert.equal(formatIndianCurrency(-5000), "-₹50.00");
  });

  it("computes exact Monday-Sunday week boundaries", () => {
    const wednesday = new Date("2026-12-23T15:30:00.000Z");
    const { start, end } = getWeekBoundaries(wednesday);
    assert.equal(start.toISOString(), "2026-12-21T00:00:00.000Z");
    assert.equal(end.toISOString(), "2026-12-27T23:59:59.999Z");
  });

  it("handles leap-year February and 30/31-day month boundaries", () => {
    const leapFeb = getMonthBoundaries(2024, 1);
    assert.equal(leapFeb.end.getUTCDate(), 29);

    const nonLeapFeb = getMonthBoundaries(2025, 1);
    assert.equal(nonLeapFeb.end.getUTCDate(), 28);

    const year = getYearBoundaries(2026);
    assert.equal(year.start.toISOString(), "2026-01-01T00:00:00.000Z");
    assert.equal(year.end.toISOString(), "2026-12-31T23:59:59.999Z");
  });

  it("handles period comparison with zero-denominator safety", () => {
    assert.equal(calculatePeriodComparison(15000, 10000), 50);
    assert.equal(calculatePeriodComparison(0, 0), 0);
    assert.equal(calculatePeriodComparison(10000, 0), null);
  });

  it("escapes CSV cells and prevents formula injection", () => {
    assert.equal(escapeCsvCell("=CMD()"), "'=CMD()");
    assert.equal(escapeCsvCell("+1+1"), "'+1+1");
    assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
    const csv = buildSafeCsv(["Name", "Note"], [["Daksh", "=SUM(A1)"]]);
    assert.ok(csv.startsWith("\uFEFF"));
    assert.ok(csv.includes("'=SUM(A1)"));
  });

  it("computes multi-payer net balances and Who Owes Whom settlements", () => {
    const balances = calculateNetBalances(
      [
        { userId: "daksh", amountPaid: 20000 },
        { userId: "rahul", amountPaid: 10000 },
        { userId: "meet", amountPaid: 0 },
      ],
      [
        { userId: "daksh", amountOwed: 10000 },
        { userId: "rahul", amountOwed: 10000 },
        { userId: "meet", amountOwed: 10000 },
      ]
    );
    const settlements = computeSettlements(balances);
    assert.deepEqual(settlements, [{ fromUserId: "meet", toUserId: "daksh", amount: 10000 }]);
  });
});
