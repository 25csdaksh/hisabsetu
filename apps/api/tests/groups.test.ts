import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { prisma } from "@pocketwise/database";
import { createApp } from "../src/app.js";
import { signAccessToken } from "../src/utils/crypto.js";

const PREFIX = `grptest_${Date.now()}`;

describe("HisabSetu Groups & Settlements Integration Tests", () => {
  let server: Server;
  let baseUrl: string;
  let dakshId: string;
  let rahulId: string;
  let meetId: string;
  let dakshToken: string;
  let rahulToken: string;
  let meetToken: string;
  let outsiderToken: string;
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

    const emails = ["daksh", "rahul", "meet", "outsider"].map((n) => `${PREFIX}_${n}@example.com`);
    createdEmails.push(...emails);

    const [daksh, rahul, meet, outsider] = await Promise.all(
      emails.map((email, i) =>
        prisma.user.create({
          data: { email, name: `User ${i}`, passwordHash: "hash", emailVerified: true },
        })
      )
    );

    dakshId = daksh.id;
    rahulId = rahul.id;
    meetId = meet.id;
    dakshToken = signAccessToken(daksh.id, daksh.email);
    rahulToken = signAccessToken(rahul.id, rahul.email);
    meetToken = signAccessToken(meet.id, meet.email);
    outsiderToken = signAccessToken(outsider.id, outsider.email);
  });

  after(async () => {
    if (createdEmails.length > 0) {
      await prisma.group.deleteMany({ where: { createdBy: { email: { in: createdEmails } } } });
      await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    }
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await prisma.$disconnect();
  });

  it("creates group, invites & accepts members, splits ₹300 multi-payer bill, settles & isolates", async () => {
    // 1. Create group
    const createRes = await fetch(`${baseUrl}/api/v1/groups`, {
      method: "POST",
      headers: { Authorization: `Bearer ${dakshToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Goa Trip", currency: "INR" }),
    });
    assert.equal(createRes.status, 201);
    const { data: group } = (await createRes.json()) as { data: { id: string } };

    // 2. Invite Rahul & Meet
    const inv1 = await fetch(`${baseUrl}/api/v1/groups/${group.id}/invitations`, {
      method: "POST",
      headers: { Authorization: `Bearer ${dakshToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email: `${PREFIX}_rahul@example.com` }),
    });
    assert.equal(inv1.status, 201);
    const { data: inv1Data } = (await inv1.json()) as { data: { token: string } };

    const inv2 = await fetch(`${baseUrl}/api/v1/groups/${group.id}/invitations`, {
      method: "POST",
      headers: { Authorization: `Bearer ${dakshToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email: `${PREFIX}_meet@example.com` }),
    });
    assert.equal(inv2.status, 201);
    const { data: inv2Data } = (await inv2.json()) as { data: { token: string } };

    // Accept invitations
    const acc1 = await fetch(`${baseUrl}/api/v1/groups/invitations/accept`, {
      method: "POST",
      headers: { Authorization: `Bearer ${rahulToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ token: inv1Data.token }),
    });
    assert.equal(acc1.status, 200);

    const acc2 = await fetch(`${baseUrl}/api/v1/groups/invitations/accept`, {
      method: "POST",
      headers: { Authorization: `Bearer ${meetToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ token: inv2Data.token }),
    });
    assert.equal(acc2.status, 200);

    // 3. Cross-group isolation: outsider cannot view group
    const outsiderRes = await fetch(`${baseUrl}/api/v1/groups/${group.id}`, {
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    assert.equal(outsiderRes.status, 403);

    // 4. Add ₹300 (30000 paise) multi-payer expense: Daksh 20000, Rahul 10000, Meet 0
    const expRes = await fetch(`${baseUrl}/api/v1/groups/${group.id}/expenses`, {
      method: "POST",
      headers: { Authorization: `Bearer ${dakshToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Dinner",
        totalAmount: 30000,
        splitType: "EQUAL",
        idempotencyKey: `${PREFIX}_exp_1`,
        payments: [
          { userId: dakshId, amountPaid: 20000 },
          { userId: rahulId, amountPaid: 10000 },
          { userId: meetId, amountPaid: 0 },
        ],
        splits: [{ userId: dakshId }, { userId: rahulId }, { userId: meetId }],
      }),
    });
    assert.equal(expRes.status, 201);

    // 5. Verify balances & suggested settlement (Meet owes Daksh 10000)
    const detailRes = await fetch(`${baseUrl}/api/v1/groups/${group.id}`, {
      headers: { Authorization: `Bearer ${dakshToken}` },
    });
    assert.equal(detailRes.status, 200);
    const detail = (await detailRes.json()) as {
      data: {
        suggestedSettlements: Array<{ fromUserId: string; toUserId: string; amount: number }>;
      };
    };
    assert.deepEqual(detail.data.suggestedSettlements, [
      { fromUserId: meetId, toUserId: dakshId, amount: 10000 },
    ]);

    // 6. Record & confirm settlement
    const settleRes = await fetch(`${baseUrl}/api/v1/groups/${group.id}/settlements`, {
      method: "POST",
      headers: { Authorization: `Bearer ${meetToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        fromUserId: meetId,
        toUserId: dakshId,
        amount: 10000,
        idempotencyKey: `${PREFIX}_settle_1`,
      }),
    });
    assert.equal(settleRes.status, 201);
    const { data: settlement } = (await settleRes.json()) as { data: { id: string } };

    const confirmRes = await fetch(
      `${baseUrl}/api/v1/groups/${group.id}/settlements/${settlement.id}/confirm`,
      { method: "POST", headers: { Authorization: `Bearer ${dakshToken}` } }
    );
    assert.equal(confirmRes.status, 200);

    // 7. Public invitation lookup & revoke test
    const inv3 = await fetch(`${baseUrl}/api/v1/groups/${group.id}/invitations`, {
      method: "POST",
      headers: { Authorization: `Bearer ${dakshToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email: `${PREFIX}_outsider@example.com` }),
    });
    assert.equal(inv3.status, 201);
    const { data: inv3Data } = (await inv3.json()) as { data: { id: string; token: string } };

    // Public lookup works without auth
    const pubRes = await fetch(`${baseUrl}/api/v1/groups/invitations/${inv3Data.token}`);
    assert.equal(pubRes.status, 200);

    // Revoke invitation
    const revRes = await fetch(`${baseUrl}/api/v1/groups/${group.id}/invitations/${inv3Data.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${dakshToken}` },
    });
    assert.equal(revRes.status, 200);

    // Accepting revoked invitation fails
    const accRevoked = await fetch(`${baseUrl}/api/v1/groups/invitations/accept`, {
      method: "POST",
      headers: { Authorization: `Bearer ${outsiderToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ token: inv3Data.token }),
    });
    assert.equal(accRevoked.status, 400);
  });
});
