import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { GroupRole, PrismaClient, SplitType, TransactionType } from "@prisma/client";

const prisma = new PrismaClient();
const TEST_RUN_ID = `test_${Date.now()}`;

describe("PocketWise Database Integration Tests", () => {
  const createdUserIds: string[] = [];
  const createdGroupIds: string[] = [];

  before(async () => {
    await prisma.$connect();
  });

  after(async () => {
    // Clean up test records in reverse dependency order
    if (createdGroupIds.length > 0) {
      await prisma.group.deleteMany({ where: { id: { in: createdGroupIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it("creates a user, profile, wallet, and wallet transaction in paise", async () => {
    const user = await prisma.user.create({
      data: {
        email: `${TEST_RUN_ID}_daksh@example.com`,
        name: "Daksh",
        passwordHash: "hashed_secret_placeholder",
        profile: {
          create: {
            monthlyBudget: 500000, // ₹5,000.00 in paise
          },
        },
      },
      include: { profile: true },
    });
    createdUserIds.push(user.id);

    assert.equal(user.profile?.monthlyBudget, 500000);

    const wallet = await prisma.wallet.create({
      data: {
        userId: user.id,
        name: "Pocket Cash",
        balance: 10000, // ₹100.00 in paise
        currency: "INR",
        isDefault: true,
      },
    });

    assert.equal(wallet.balance, 10000);

    const tx = await prisma.walletTransaction.create({
      data: {
        userId: user.id,
        walletId: wallet.id,
        type: TransactionType.EXPENSE,
        amount: 2550, // ₹25.50 in paise
        description: "Coffee",
        idempotencyKey: `${TEST_RUN_ID}_tx_1`,
      },
    });

    assert.equal(tx.amount, 2550);
  });

  it("prevents duplicate transactions via idempotencyKey", async () => {
    const user = await prisma.user.create({
      data: {
        email: `${TEST_RUN_ID}_dup@example.com`,
        name: "Dup Tester",
        passwordHash: "hashed_secret_placeholder",
      },
    });
    createdUserIds.push(user.id);

    const wallet = await prisma.wallet.create({
      data: {
        userId: user.id,
        name: "Main Wallet",
        balance: 50000,
      },
    });

    const key = `${TEST_RUN_ID}_idem_key`;
    await prisma.walletTransaction.create({
      data: {
        userId: user.id,
        walletId: wallet.id,
        type: TransactionType.INCOME,
        amount: 10000,
        idempotencyKey: key,
      },
    });

    await assert.rejects(
      async () => {
        await prisma.walletTransaction.create({
          data: {
            userId: user.id,
            walletId: wallet.id,
            type: TransactionType.INCOME,
            amount: 10000,
            idempotencyKey: key,
          },
        });
      },
      (err: unknown) => {
        return typeof err === "object" && err !== null && "code" in err && err.code === "P2002";
      }
    );
  });

  it("validates ObjectId format on foreign key fields", async () => {
    await assert.rejects(async () => {
      await prisma.wallet.create({
        data: {
          userId: "not_a_valid_object_id",
          name: "Orphan Wallet",
          balance: 0,
        },
      });
    });
  });

  it("supports multi-payer group expenses and equal splits (₹300 scenario)", async () => {
    const [daksh, rahul, meet] = await Promise.all([
      prisma.user.create({
        data: {
          email: `${TEST_RUN_ID}_daksh_grp@example.com`,
          name: "Daksh",
          passwordHash: "hash",
        },
      }),
      prisma.user.create({
        data: {
          email: `${TEST_RUN_ID}_rahul_grp@example.com`,
          name: "Rahul",
          passwordHash: "hash",
        },
      }),
      prisma.user.create({
        data: {
          email: `${TEST_RUN_ID}_meet_grp@example.com`,
          name: "Meet",
          passwordHash: "hash",
        },
      }),
    ]);
    createdUserIds.push(daksh.id, rahul.id, meet.id);

    const group = await prisma.group.create({
      data: {
        name: "Weekend Trip",
        currency: "INR",
        createdById: daksh.id,
        members: {
          create: [
            { userId: daksh.id, role: GroupRole.ADMIN },
            { userId: rahul.id, role: GroupRole.MEMBER },
            { userId: meet.id, role: GroupRole.MEMBER },
          ],
        },
      },
    });
    createdGroupIds.push(group.id);

    const expense = await prisma.groupExpense.create({
      data: {
        groupId: group.id,
        createdById: daksh.id,
        title: "Dinner",
        totalAmount: 30000, // ₹300.00 in paise
        splitType: SplitType.EQUAL,
        payments: {
          create: [
            { userId: daksh.id, amountPaid: 20000 }, // ₹200.00
            { userId: rahul.id, amountPaid: 10000 }, // ₹100.00
            { userId: meet.id, amountPaid: 0 }, // ₹0.00
          ],
        },
        splits: {
          create: [
            { userId: daksh.id, amountOwed: 10000 }, // ₹100.00
            { userId: rahul.id, amountOwed: 10000 }, // ₹100.00
            { userId: meet.id, amountOwed: 10000 }, // ₹100.00
          ],
        },
      },
      include: { payments: true, splits: true },
    });

    assert.equal(expense.totalAmount, 30000);
    assert.equal(expense.payments.length, 3);
    assert.equal(expense.splits.length, 3);

    const totalPaid = expense.payments.reduce((sum, p) => sum + p.amountPaid, 0);
    const totalOwed = expense.splits.reduce((sum, s) => sum + s.amountOwed, 0);
    assert.equal(totalPaid, 30000);
    assert.equal(totalOwed, 30000);
  });

  it("rolls back multi-record database transactions on failure", async () => {
    const user = await prisma.user.create({
      data: {
        email: `${TEST_RUN_ID}_rollback@example.com`,
        name: "Rollback Tester",
        passwordHash: "hash",
      },
    });
    createdUserIds.push(user.id);

    const wallet = await prisma.wallet.create({
      data: {
        userId: user.id,
        name: "Rollback Wallet",
        balance: 10000,
      },
    });

    await assert.rejects(async () => {
      await prisma.$transaction(async (tx) => {
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: 5000 },
        });
        throw new Error("Simulated failure inside transaction");
      });
    });

    const refreshed = await prisma.wallet.findUniqueOrThrow({ where: { id: wallet.id } });
    assert.equal(refreshed.balance, 10000);
  });
});
