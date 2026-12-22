import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { GroupRole, prisma } from "@pocketwise/database";
import { createApp } from "../src/app.js";
import { requireGroupAdmin, requireGroupMembership, requireAuth, requireWalletOwnership } from "../src/middleware/auth.middleware.js";
import { signAccessToken } from "../src/utils/crypto.js";

const TEST_PREFIX = `authtest_${Date.now()}`;

describe("PocketWise Authentication & Authorization", () => {
  let server: Server;
  let baseUrl: string;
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

  it("rejects invalid email and weak passwords on registration", async () => {
    const badEmailRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test", email: "not-an-email", password: "Strong@123Password" }),
    });
    assert.equal(badEmailRes.status, 400);

    const weakPassRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test", email: `${TEST_PREFIX}_weak@example.com`, password: "weak" }),
    });
    assert.equal(weakPassRes.status, 400);
  });

  it("registers user, rejects duplicate email, blocks unverified login, then verifies & logs in", async () => {
    const email = `${TEST_PREFIX}_user1@example.com`;
    createdEmails.push(email);

    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Daksh", email, password: "Strong@123Password" }),
    });
    assert.equal(regRes.status, 201);
    const regBody = (await regRes.json()) as { success: boolean; data: { user: { id: string } } };
    assert.equal(regBody.success, true);

    // Duplicate email rejected
    const dupRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Daksh", email, password: "Strong@123Password" }),
    });
    assert.equal(dupRes.status, 409);

    // Unverified login blocked
    const unverifiedRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "Strong@123Password" }),
    });
    assert.equal(unverifiedRes.status, 403);

    // Mark email verified in DB (simulating clicking verification link)
    await prisma.user.update({
      where: { email },
      data: { emailVerified: true, emailVerifiedAt: new Date() },
    });

    // Wrong password rejected
    const wrongPassRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "Wrong@123Password" }),
    });
    assert.equal(wrongPassRes.status, 401);

    // Login success
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "Strong@123Password" }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as {
      data: { accessToken: string; refreshToken: string; user: { id: string } };
    };
    assert.ok(loginBody.data.accessToken);
    assert.ok(loginBody.data.refreshToken);

    // Refresh token rotation
    const refreshRes = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: loginBody.data.refreshToken }),
    });
    assert.equal(refreshRes.status, 200);
    const refreshBody = (await refreshRes.json()) as {
      data: { accessToken: string; refreshToken: string };
    };
    assert.notEqual(refreshBody.data.refreshToken, loginBody.data.refreshToken);

    // Reuse detection: reusing old refresh token must fail with 401 and revoke family
    const reuseRes = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: loginBody.data.refreshToken }),
    });
    assert.equal(reuseRes.status, 401);

    // New token should now also be revoked due to family revocation
    const revokedRes = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: refreshBody.data.refreshToken }),
    });
    assert.equal(revokedRes.status, 401);
  });

  it("enforces user profile access and logout-all", async () => {
    const email = `${TEST_PREFIX}_profile@example.com`;
    createdEmails.push(email);

    await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Profile User", email, password: "Strong@123Password" }),
    });
    await prisma.user.update({ where: { email }, data: { emailVerified: true } });

    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "Strong@123Password" }),
    });
    const { data: loginData } = (await loginRes.json()) as {
      data: { accessToken: string; refreshToken: string };
    };

    const meRes = await fetch(`${baseUrl}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${loginData.accessToken}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = (await meRes.json()) as { data: Record<string, unknown> };
    assert.equal(meBody.data.email, email);
    assert.equal("passwordHash" in meBody.data, false);

    // Logout all
    const logoutAllRes = await fetch(`${baseUrl}/api/v1/auth/logout-all`, {
      method: "POST",
      headers: { Authorization: `Bearer ${loginData.accessToken}` },
    });
    assert.equal(logoutAllRes.status, 200);

    const refreshAfterLogout = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: loginData.refreshToken }),
    });
    assert.equal(refreshAfterLogout.status, 401);
  });

  it("enforces wallet ownership and group role authorization", async () => {
    const email1 = `${TEST_PREFIX}_owner@example.com`;
    const email2 = `${TEST_PREFIX}_other@example.com`;
    createdEmails.push(email1, email2);

    const [u1, u2] = await Promise.all([
      prisma.user.create({
        data: {
          email: email1,
          name: "Owner",
          passwordHash: "hash",
          emailVerified: true,
          wallets: { create: { name: "Owner Wallet", balance: 1000 } },
        },
        include: { wallets: true },
      }),
      prisma.user.create({
        data: { email: email2, name: "Other", passwordHash: "hash", emailVerified: true },
      }),
    ]);

    const group = await prisma.group.create({
      data: {
        name: "Authz Group",
        createdById: u1.id,
        members: {
          create: [
            { userId: u1.id, role: GroupRole.ADMIN },
            { userId: u2.id, role: GroupRole.MEMBER },
          ],
        },
      },
    });

    const express = (await import("express")).default;
    const { errorHandler } = await import("../src/middleware/error.middleware.js");
    const authzApp = express();
    authzApp.get("/api/v1/test/wallets/:walletId", requireAuth, requireWalletOwnership("walletId"), (_req, res) => {
      res.json({ success: true });
    });
    authzApp.get("/api/v1/test/groups/:groupId", requireAuth, requireGroupMembership("groupId"), (_req, res) => {
      res.json({ success: true });
    });
    authzApp.delete("/api/v1/test/groups/:groupId", requireAuth, requireGroupAdmin("groupId"), (_req, res) => {
      res.json({ success: true });
    });
    authzApp.use(errorHandler);

    const authzServer = await new Promise<Server>((resolve) => {
      const s = authzApp.listen(0, () => resolve(s));
    });
    const addr = authzServer.address();
    const authzUrl = addr && typeof addr === "object" ? `http://127.0.0.1:${addr.port}` : "";

    const token1 = signAccessToken(u1.id, u1.email);
    const token2 = signAccessToken(u2.id, u2.email);
    const walletId = u1.wallets[0]!.id;

    // Owner can access own wallet; other user gets 403
    const ownWalletRes = await fetch(`${authzUrl}/api/v1/test/wallets/${walletId}`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(ownWalletRes.status, 200);

    const otherWalletRes = await fetch(`${authzUrl}/api/v1/test/wallets/${walletId}`, {
      headers: { Authorization: `Bearer ${token2}` },
    });
    assert.equal(otherWalletRes.status, 403);

    // Member can read group; only admin can delete group
    const memberGroupRes = await fetch(`${authzUrl}/api/v1/test/groups/${group.id}`, {
      headers: { Authorization: `Bearer ${token2}` },
    });
    assert.equal(memberGroupRes.status, 200);

    const memberDeleteRes = await fetch(`${authzUrl}/api/v1/test/groups/${group.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token2}` },
    });
    assert.equal(memberDeleteRes.status, 403);

    const adminDeleteRes = await fetch(`${authzUrl}/api/v1/test/groups/${group.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(adminDeleteRes.status, 200);

    await new Promise<void>((resolve, reject) => authzServer.close((err) => (err ? reject(err) : resolve())));
    await prisma.group.delete({ where: { id: group.id } });
  });
});
