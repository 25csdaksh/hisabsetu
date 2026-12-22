import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { prisma } from "@pocketwise/database";
import { createApp } from "../src/app.js";
import { signAccessToken } from "../src/utils/crypto.js";

const TEST_PREFIX = `wallettest_${Date.now()}`;

describe("PocketWise Wallet & Daily Expense Tracker", () => {
  let server: Server;
  let baseUrl: string;
  let user1Token: string;
  let user2Token: string;
  const createdEmails: string[] = [];

  before(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === "object") {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    const email1 = `${TEST_PREFIX}_u1@example.com`;
    const email2 = `${TEST_PREFIX}_u2@example.com`;
    createdEmails.push(email1, email2);

    const [u1, u2] = await Promise.all([
      prisma.user.create({
        data: { email: email1, name: "User 1", passwordHash: "hash", emailVerified: true },
      }),
      prisma.user.create({
        data: { email: email2, name: "User 2", passwordHash: "hash", emailVerified: true },
      }),
    ]);

    user1Token = signAccessToken(u1.id, u1.email);
    user2Token = signAccessToken(u2.id, u2.email);
  });

  after(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    }
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await prisma.$disconnect();
  });

  it("rejects unauthorized wallet access", async () => {
    const res = await fetch(`${baseUrl}/api/v1/wallet`);
    assert.equal(res.status, 401);
  });

  it("retrieves wallet, records income & expense, edits, and deletes with safe reversal", async () => {
    // 1. Initial wallet
    const walletRes = await fetch(`${baseUrl}/api/v1/wallet`, {
      headers: { Authorization: `Bearer ${user1Token}` },
    });
    assert.equal(walletRes.status, 200);
    const walletBody = (await walletRes.json()) as { data: { balance: number } };
    assert.equal(walletBody.data.balance, 0);

    // 2. Record ₹500.00 (50000 paise) income
    const incRes = await fetch(`${baseUrl}/api/v1/wallet/income`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${user1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: 50000,
        source: "Pocket money from home",
        paymentMethod: "BANK_TRANSFER",
        idempotencyKey: `${TEST_PREFIX}_inc_1`,
      }),
    });
    assert.equal(incRes.status, 201);

    // Duplicate idempotency key returns same result without double-crediting
    const dupIncRes = await fetch(`${baseUrl}/api/v1/wallet/income`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${user1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: 50000,
        source: "Pocket money from home",
        paymentMethod: "BANK_TRANSFER",
        idempotencyKey: `${TEST_PREFIX}_inc_1`,
      }),
    });
    assert.equal(dupIncRes.status, 201);

    // 3. Record ₹125.50 (12550 paise) expense
    const expRes = await fetch(`${baseUrl}/api/v1/wallet/expenses`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${user1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: 12550,
        description: "Lunch",
        paymentMethod: "UPI",
      }),
    });
    assert.equal(expRes.status, 201);
    const expBody = (await expRes.json()) as {
      data: { transaction: { id: string }; wallet: { balance: number } };
    };
    assert.equal(expBody.data.wallet.balance, 37450);

    // 4. Cross-user transaction access prevented
    const crossRes = await fetch(
      `${baseUrl}/api/v1/wallet/transactions/${expBody.data.transaction.id}`,
      { headers: { Authorization: `Bearer ${user2Token}` } }
    );
    assert.equal(crossRes.status, 403);

    // 5. Edit expense to ₹150.00 (15000 paise) -> balance becomes 35000
    const editRes = await fetch(
      `${baseUrl}/api/v1/wallet/transactions/${expBody.data.transaction.id}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${user1Token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount: 15000 }),
      }
    );
    assert.equal(editRes.status, 200);
    const editBody = (await editRes.json()) as { data: { wallet: { balance: number } } };
    assert.equal(editBody.data.wallet.balance, 35000);

    // 6. Delete expense -> balance restored to 50000
    const delRes = await fetch(
      `${baseUrl}/api/v1/wallet/transactions/${expBody.data.transaction.id}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user1Token}` },
      }
    );
    assert.equal(delRes.status, 200);
    const delBody = (await delRes.json()) as { data: { wallet: { balance: number } } };
    assert.equal(delBody.data.wallet.balance, 50000);
  });

  it("rejects insufficient balance and prevents concurrent overdraft", async () => {
    // Current balance of user1 is 50000 paise; try two concurrent 30000 paise expenses
    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/wallet/expenses`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${user1Token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount: 30000, description: "Concurrent 1", paymentMethod: "CARD" }),
      }),
      fetch(`${baseUrl}/api/v1/wallet/expenses`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${user1Token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount: 30000, description: "Concurrent 2", paymentMethod: "CARD" }),
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 400]);

    const summaryRes = await fetch(`${baseUrl}/api/v1/wallet/summary`, {
      headers: { Authorization: `Bearer ${user1Token}` },
    });
    assert.equal(summaryRes.status, 200);
    const summaryBody = (await summaryRes.json()) as { data: { currentBalance: number } };
    assert.equal(summaryBody.data.currentBalance, 20000);
  });
});
