import { prisma } from "@pocketwise/database";
import type { ChangePasswordInput, UpdateProfileInput } from "@pocketwise/validation";
import { hashPassword, verifyPassword } from "../utils/crypto.js";
import { AppError } from "../utils/errors.js";

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      defaultCurrency: true,
      isActive: true,
      emailVerified: true,
      emailVerifiedAt: true,
      createdAt: true,
      updatedAt: true,
      profile: {
        select: {
          phone: true,
          avatarUrl: true,
          timezone: true,
          monthlyBudget: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }

  return user;
}

export async function updateCurrentUser(userId: string, input: UpdateProfileInput) {
  const { name, phone, avatarUrl, timezone, monthlyBudget } = input;

  const updated = await prisma.$transaction(async (tx) => {
    if (name !== undefined) {
      await tx.user.update({
        where: { id: userId },
        data: { name },
      });
    }

    if (
      phone !== undefined ||
      avatarUrl !== undefined ||
      timezone !== undefined ||
      monthlyBudget !== undefined
    ) {
      await tx.userProfile.upsert({
        where: { userId },
        create: {
          userId,
          phone: phone ?? null,
          avatarUrl: avatarUrl ?? null,
          timezone: timezone ?? "Asia/Kolkata",
          monthlyBudget: monthlyBudget ?? 0,
        },
        update: {
          ...(phone !== undefined ? { phone } : {}),
          ...(avatarUrl !== undefined ? { avatarUrl } : {}),
          ...(timezone !== undefined ? { timezone } : {}),
          ...(monthlyBudget !== undefined ? { monthlyBudget } : {}),
        },
      });
    }

    return tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        defaultCurrency: true,
        emailVerified: true,
        profile: {
          select: {
            phone: true,
            avatarUrl: true,
            timezone: true,
            monthlyBudget: true,
          },
        },
      },
    });
  });

  return updated;
}

export async function changePassword(userId: string, input: ChangePasswordInput) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }

  const valid = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!valid) {
    throw new AppError(401, "INVALID_PASSWORD", "Current password is incorrect");
  }

  const newHash = await hashPassword(input.newPassword);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    await tx.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        userId,
        action: "PASSWORD_CHANGED",
        entityType: "User",
        entityId: userId,
      },
    });
  });

  return { message: "Password updated successfully." };
}
