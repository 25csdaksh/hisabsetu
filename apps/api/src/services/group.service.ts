import crypto from "node:crypto";
import { computeSettlements } from "@pocketwise/calculations";
import {
  EmailDeliveryStatus,
  GroupRole,
  InvitationStatus,
  prisma,
  SettlementStatus,
  SplitType,
} from "@pocketwise/database";
import { env } from "../config/env.js";
import { sendGroupInvitationEmail } from "./email.service.js";
import type {
  CreateGroupExpenseRequestInput,
  CreateGroupRequestInput,
  CreateSettlementRequestInput,
} from "@pocketwise/validation";
import { generateOpaqueToken } from "../utils/crypto.js";
import { AppError } from "../utils/errors.js";

function computeSplitAmounts(input: CreateGroupExpenseRequestInput): Array<{
  userId: string;
  amountOwed: number;
  percentage: number | null;
  shares: number | null;
}> {
  const { totalAmount, splitType, splits } = input;

  if (splitType === "EQUAL") {
    const count = splits.length;
    const base = Math.floor(totalAmount / count);
    let remainder = totalAmount - base * count;
    return splits.map((s) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder--;
      return {
        userId: s.userId,
        amountOwed: base + extra,
        percentage: null,
        shares: null,
      };
    });
  }

  if (splitType === "EXACT") {
    const sum = splits.reduce((acc, s) => acc + (s.amountOwed ?? 0), 0);
    if (sum !== totalAmount) {
      throw new AppError(
        400,
        "INVALID_SPLIT_TOTAL",
        `Exact split total (${sum}) must equal expense total (${totalAmount})`
      );
    }
    return splits.map((s) => ({
      userId: s.userId,
      amountOwed: s.amountOwed ?? 0,
      percentage: null,
      shares: null,
    }));
  }

  if (splitType === "PERCENTAGE") {
    const totalPct = splits.reduce((acc, s) => acc + (s.percentage ?? 0), 0);
    if (totalPct !== 10000) {
      throw new AppError(
        400,
        "INVALID_SPLIT_PERCENTAGE",
        "Percentages must sum to 100% (10000 basis points)"
      );
    }
    let allocated = 0;
    const result = splits.map((s, idx) => {
      const pct = s.percentage ?? 0;
      const amt =
        idx === splits.length - 1
          ? totalAmount - allocated
          : Math.round((totalAmount * pct) / 10000);
      allocated += amt;
      return {
        userId: s.userId,
        amountOwed: amt,
        percentage: pct,
        shares: null,
      };
    });
    return result;
  }

  // SHARES
  const totalShares = splits.reduce((acc, s) => acc + (s.shares ?? 0), 0);
  if (totalShares <= 0) {
    throw new AppError(400, "INVALID_SPLIT_SHARES", "Total shares must be greater than zero");
  }
  let allocated = 0;
  return splits.map((s, idx) => {
    const sh = s.shares ?? 1;
    const amt =
      idx === splits.length - 1
        ? totalAmount - allocated
        : Math.round((totalAmount * sh) / totalShares);
    allocated += amt;
    return {
      userId: s.userId,
      amountOwed: amt,
      percentage: null,
      shares: sh,
    };
  });
}

async function computeGroupBalances(groupId: string) {
  const [members, expenses, settlements] = await Promise.all([
    prisma.groupMember.findMany({
      where: { groupId },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    prisma.groupExpense.findMany({
      where: { groupId },
      include: { payments: true, splits: true },
    }),
    prisma.settlement.findMany({
      where: { groupId, status: { in: [SettlementStatus.PENDING, SettlementStatus.CONFIRMED] } },
    }),
  ]);

  const netPaise: Record<string, number> = {};
  for (const m of members) {
    netPaise[m.userId] = 0;
  }

  for (const exp of expenses) {
    for (const p of exp.payments) {
      netPaise[p.userId] = (netPaise[p.userId] ?? 0) + p.amountPaid;
    }
    for (const s of exp.splits) {
      netPaise[s.userId] = (netPaise[s.userId] ?? 0) - s.amountOwed;
    }
  }

  for (const st of settlements) {
    netPaise[st.fromUserId] = (netPaise[st.fromUserId] ?? 0) + st.amount;
    netPaise[st.toUserId] = (netPaise[st.toUserId] ?? 0) - st.amount;
  }

  // Convert paise to rupees for computeSettlements, then back to integer paise
  const netRupees: Record<string, number> = {};
  for (const [uid, p] of Object.entries(netPaise)) {
    netRupees[uid] = p / 100;
  }
  const suggestedTransfers = computeSettlements(netRupees).map((t) => ({
    fromUserId: t.fromUserId,
    toUserId: t.toUserId,
    amount: Math.round(t.amount * 100),
  }));

  const memberBalances = members.map((m) => ({
    userId: m.userId,
    name: m.user.name,
    email: m.user.email,
    role: m.role,
    netBalance: netPaise[m.userId] ?? 0,
  }));

  return { memberBalances, suggestedTransfers, netPaise };
}

export async function listUserGroups(userId: string) {
  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    include: {
      group: {
        include: {
          _count: { select: { members: true, expenses: true } },
          expenses: {
            select: { totalAmount: true, occurredAt: true },
            orderBy: { occurredAt: "desc" },
          },
        },
      },
    },
    orderBy: { joinedAt: "desc" },
  });

  const groupIds = memberships.map((m) => m.groupId);
  const [allExpenses, allSettlements, pendingInvitations] = await Promise.all([
    groupIds.length > 0
      ? prisma.groupExpense.findMany({
          where: { groupId: { in: groupIds } },
          include: { payments: true, splits: true },
        })
      : Promise.resolve([]),
    groupIds.length > 0
      ? prisma.settlement.findMany({
          where: {
            groupId: { in: groupIds },
            status: { in: [SettlementStatus.PENDING, SettlementStatus.CONFIRMED] },
          },
        })
      : Promise.resolve([]),
    prisma.groupInvitation.findMany({
      where: {
        status: InvitationStatus.PENDING,
        expiresAt: { gt: new Date() },
        OR: [{ inviteeId: userId }, { invitee: { id: userId } }],
      },
      include: {
        group: { select: { id: true, name: true } },
        invitedBy: { select: { name: true, email: true } },
      },
    }),
  ]);

  let totalGroupExpenses = 0;
  let youOwe = 0;
  let youAreOwed = 0;

  const groups = memberships.map((m) => {
    const totalSpending = m.group.expenses.reduce((sum, e) => sum + e.totalAmount, 0);
    totalGroupExpenses += totalSpending;

    let myNetBalance = 0;
    for (const exp of allExpenses) {
      if (exp.groupId !== m.groupId) continue;
      for (const p of exp.payments) {
        if (p.userId === userId) myNetBalance += p.amountPaid;
      }
      for (const s of exp.splits) {
        if (s.userId === userId) myNetBalance -= s.amountOwed;
      }
    }
    for (const st of allSettlements) {
      if (st.groupId !== m.groupId) continue;
      if (st.fromUserId === userId) myNetBalance += st.amount;
      if (st.toUserId === userId) myNetBalance -= st.amount;
    }

    if (myNetBalance < 0) youOwe += Math.abs(myNetBalance);
    else if (myNetBalance > 0) youAreOwed += myNetBalance;

    return {
      id: m.group.id,
      name: m.group.name,
      description: m.group.description,
      currency: m.group.currency,
      role: m.role,
      memberCount: m.group._count.members,
      expenseCount: m.group._count.expenses,
      totalSpending,
      myNetBalance,
      lastActivityAt: m.group.expenses[0]?.occurredAt ?? m.group.updatedAt,
    };
  });

  return {
    summary: {
      totalGroups: groups.length,
      totalGroupExpenses,
      youOwe,
      youAreOwed,
    },
    groups,
    pendingInvitations,
  };
}

export async function createGroup(userId: string, input: CreateGroupRequestInput) {
  return prisma.$transaction(async (tx) => {
    const group = await tx.group.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        currency: input.currency,
        createdById: userId,
        members: {
          create: {
            userId,
            role: GroupRole.ADMIN,
          },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        userId,
        action: "GROUP_CREATED",
        entityType: "Group",
        entityId: group.id,
        metadata: { name: group.name },
      },
    });

    return group;
  });
}

export async function getGroupDetails(userId: string, groupId: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership) {
    throw new AppError(403, "FORBIDDEN", "You are not a member of this group");
  }

  const [group, expenses, settlements, invitations, activity, balances] = await Promise.all([
    prisma.group.findUniqueOrThrow({ where: { id: groupId } }),
    prisma.groupExpense.findMany({
      where: { groupId },
      include: {
        category: { select: { id: true, name: true } },
        payments: { include: { user: { select: { id: true, name: true } } } },
        splits: { include: { user: { select: { id: true, name: true } } } },
      },
      orderBy: { occurredAt: "desc" },
    }),
    prisma.settlement.findMany({
      where: { groupId },
      include: {
        fromUser: { select: { id: true, name: true } },
        toUser: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.groupInvitation.findMany({
      where: { groupId, status: InvitationStatus.PENDING },
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.findMany({
      where: {
        entityType: "Group",
        entityId: groupId,
      },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    computeGroupBalances(groupId),
  ]);

  const totalSpending = expenses.reduce((sum, e) => sum + e.totalAmount, 0);

  return {
    group,
    myRole: membership.role,
    totalSpending,
    expenseCount: expenses.length,
    memberCount: balances.memberBalances.length,
    myNetBalance: balances.netPaise[userId] ?? 0,
    members: balances.memberBalances,
    suggestedSettlements: balances.suggestedTransfers,
    expenses,
    settlements,
    invitations,
    activity,
  };
}

export async function inviteMember(userId: string, groupId: string, email: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership || membership.role !== GroupRole.ADMIN) {
    throw new AppError(403, "FORBIDDEN", "Only group admins can invite members");
  }

  const invitee = await prisma.user.findUnique({ where: { email } });
  if (invitee) {
    const alreadyMember = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: invitee.id } },
    });
    if (alreadyMember) {
      throw new AppError(409, "ALREADY_MEMBER", "User is already a member of this group");
    }
  }

  const [group, inviter] = await Promise.all([
    prisma.group.findUniqueOrThrow({ where: { id: groupId }, select: { name: true } }),
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true } }),
  ]);

  const token = generateOpaqueToken(24);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const inviteUrl = `${env.APP_URL.replace(/\/$/, "")}/join/${token}`;

  const inv = await prisma.groupInvitation.create({
    data: {
      groupId,
      invitedById: userId,
      inviteeId: invitee?.id ?? null,
      email,
      token,
      expiresAt,
    },
  });

  const emailResult = await sendGroupInvitationEmail({
    to: email,
    groupName: group.name,
    inviterName: inviter.name,
    inviteUrl,
    expiresAt,
  });

  return prisma.groupInvitation.update({
    where: { id: inv.id },
    data: {
      emailStatus: emailResult.status as EmailDeliveryStatus,
      emailError: emailResult.error ?? null,
      emailProviderId: emailResult.providerId ?? null,
    },
  });
}

export async function resendInvitation(userId: string, groupId: string, invitationId: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership || membership.role !== GroupRole.ADMIN) {
    throw new AppError(403, "FORBIDDEN", "Only group admins can resend invitations");
  }

  const inv = await prisma.groupInvitation.findUnique({
    where: { id: invitationId },
    include: {
      group: { select: { name: true } },
      invitedBy: { select: { name: true } },
    },
  });

  if (!inv || inv.groupId !== groupId) {
    throw new AppError(404, "NOT_FOUND", "Invitation not found");
  }
  if (inv.status !== InvitationStatus.PENDING) {
    throw new AppError(400, "INVALID_INVITATION", "Only pending invitations can be resent");
  }

  const inviteUrl = `${env.APP_URL.replace(/\/$/, "")}/join/${inv.token}`;
  const emailResult = await sendGroupInvitationEmail({
    to: inv.email,
    groupName: inv.group.name,
    inviterName: inv.invitedBy.name,
    inviteUrl,
    expiresAt: inv.expiresAt,
  });

  return prisma.groupInvitation.update({
    where: { id: inv.id },
    data: {
      emailStatus: emailResult.status as EmailDeliveryStatus,
      emailError: emailResult.error ?? null,
      emailProviderId: emailResult.providerId ?? null,
    },
  });
}

export async function acceptInvitation(userId: string, token: string) {
  const inv = await prisma.groupInvitation.findUnique({ where: { token } });
  if (!inv || inv.status !== InvitationStatus.PENDING || inv.expiresAt < new Date()) {
    throw new AppError(400, "INVALID_INVITATION", "Invalid or expired invitation");
  }

  return prisma.$transaction(async (tx) => {
    await tx.groupInvitation.update({
      where: { id: inv.id },
      data: { status: InvitationStatus.ACCEPTED, inviteeId: userId },
    });

    await tx.groupMember.upsert({
      where: { groupId_userId: { groupId: inv.groupId, userId } },
      create: { groupId: inv.groupId, userId, role: GroupRole.MEMBER },
      update: {},
    });

    await tx.auditLog.create({
      data: {
        userId,
        action: "MEMBER_JOINED",
        entityType: "Group",
        entityId: inv.groupId,
      },
    });

    return { groupId: inv.groupId };
  });
}

export async function removeMember(userId: string, groupId: string, targetUserId: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership || membership.role !== GroupRole.ADMIN) {
    throw new AppError(403, "FORBIDDEN", "Only group admins can remove members");
  }
  if (userId === targetUserId) {
    throw new AppError(400, "CANNOT_REMOVE_SELF", "Admin cannot remove themselves");
  }

  await prisma.groupMember.delete({
    where: { groupId_userId: { groupId, userId: targetUserId } },
  });

  return { removedUserId: targetUserId };
}

export async function addGroupExpense(
  userId: string,
  groupId: string,
  input: CreateGroupExpenseRequestInput
) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership) {
    throw new AppError(403, "FORBIDDEN", "You are not a member of this group");
  }

  if (input.idempotencyKey) {
    const existing = await prisma.groupExpense.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { payments: true, splits: true },
    });
    if (existing) return existing;
  }

  const totalPaid = input.payments.reduce((sum, p) => sum + p.amountPaid, 0);
  if (totalPaid !== input.totalAmount) {
    throw new AppError(
      400,
      "INVALID_PAYMENT_TOTAL",
      `Total paid (${totalPaid}) must equal expense total (${input.totalAmount})`
    );
  }

  const computedSplits = computeSplitAmounts(input);

  return prisma.$transaction(async (tx) => {
    const expense = await tx.groupExpense.create({
      data: {
        groupId,
        createdById: userId,
        categoryId: input.categoryId ?? null,
        title: input.title,
        notes: input.notes ?? null,
        totalAmount: input.totalAmount,
        splitType: input.splitType as SplitType,
        idempotencyKey: input.idempotencyKey ?? crypto.randomUUID(),
        occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
        payments: {
          create: input.payments.map((p) => ({
            userId: p.userId,
            amountPaid: p.amountPaid,
          })),
        },
        splits: {
          create: computedSplits.map((s) => ({
            userId: s.userId,
            amountOwed: s.amountOwed,
            percentage: s.percentage,
            shares: s.shares,
          })),
        },
      },
      include: { payments: true, splits: true },
    });

    await tx.auditLog.create({
      data: {
        userId,
        action: "EXPENSE_ADDED",
        entityType: "GroupExpense",
        entityId: expense.id,
        metadata: { groupId, title: expense.title, totalAmount: expense.totalAmount },
      },
    });

    return expense;
  });
}

export async function recordSettlement(
  userId: string,
  groupId: string,
  input: CreateSettlementRequestInput
) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership) {
    throw new AppError(403, "FORBIDDEN", "You are not a member of this group");
  }

  if (input.idempotencyKey) {
    const existing = await prisma.settlement.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) return existing;
  }

  return prisma.$transaction(async (tx) => {
    const settlement = await tx.settlement.create({
      data: {
        groupId,
        fromUserId: input.fromUserId,
        toUserId: input.toUserId,
        amount: input.amount,
        status: SettlementStatus.PENDING,
        idempotencyKey: input.idempotencyKey ?? crypto.randomUUID(),
      },
    });

    await tx.auditLog.create({
      data: {
        userId,
        action: "SETTLEMENT_RECORDED",
        entityType: "Settlement",
        entityId: settlement.id,
        metadata: { groupId, amount: settlement.amount },
      },
    });

    return settlement;
  });
}

export async function confirmSettlement(userId: string, groupId: string, settlementId: string) {
  const settlement = await prisma.settlement.findUnique({ where: { id: settlementId } });
  if (!settlement || settlement.groupId !== groupId) {
    throw new AppError(404, "NOT_FOUND", "Settlement not found");
  }
  if (settlement.toUserId !== userId && settlement.fromUserId !== userId) {
    throw new AppError(403, "FORBIDDEN", "Only involved parties can confirm settlement");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.settlement.update({
      where: { id: settlementId },
      data: { status: SettlementStatus.CONFIRMED, settledAt: new Date() },
    });

    await tx.settlementConfirmation.upsert({
      where: { settlementId_userId: { settlementId, userId } },
      create: { settlementId, userId, status: SettlementStatus.CONFIRMED },
      update: { status: SettlementStatus.CONFIRMED },
    });

    await tx.auditLog.create({
      data: {
        userId,
        action: "SETTLEMENT_CONFIRMED",
        entityType: "Settlement",
        entityId: settlementId,
        metadata: { groupId },
      },
    });

    return updated;
  });
}

export async function listUserSettlements(userId: string) {
  return prisma.settlement.findMany({
    where: {
      OR: [{ fromUserId: userId }, { toUserId: userId }],
    },
    include: {
      group: { select: { id: true, name: true } },
      fromUser: { select: { id: true, name: true } },
      toUser: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getInvitationByToken(token: string) {
  const inv = await prisma.groupInvitation.findUnique({
    where: { token },
    include: {
      group: { select: { id: true, name: true, description: true } },
      invitedBy: { select: { name: true } },
    },
  });

  if (!inv) {
    throw new AppError(404, "INVALID_INVITATION", "Invitation not found");
  }

  const isExpired = inv.status === InvitationStatus.PENDING && inv.expiresAt < new Date();
  return {
    id: inv.id,
    email: inv.email,
    status: isExpired ? InvitationStatus.EXPIRED : inv.status,
    expiresAt: inv.expiresAt,
    group: inv.group,
    invitedBy: inv.invitedBy,
  };
}

export async function revokeInvitation(userId: string, groupId: string, invitationId: string) {
  const membership = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!membership || membership.role !== GroupRole.ADMIN) {
    throw new AppError(403, "FORBIDDEN", "Only group admins can revoke invitations");
  }

  const inv = await prisma.groupInvitation.findUnique({ where: { id: invitationId } });
  if (!inv || inv.groupId !== groupId) {
    throw new AppError(404, "NOT_FOUND", "Invitation not found");
  }

  return prisma.groupInvitation.update({
    where: { id: invitationId },
    data: { status: InvitationStatus.DECLINED },
  });
}
