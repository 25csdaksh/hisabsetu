import crypto from "node:crypto";
import { prisma, TokenType } from "@pocketwise/database";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResendVerificationInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from "@pocketwise/validation";
import { env } from "../config/env.js";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  signAccessToken,
  verifyPassword,
} from "../utils/crypto.js";
import { AppError } from "../utils/errors.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "./email.service.js";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour

export interface RequestContext {
  ipAddress?: string;
  userAgent?: string;
}

export async function registerUser(input: RegisterInput, ctx: RequestContext) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError(409, "EMAIL_EXISTS", "An account with this email already exists");
  }

  const passwordHash = await hashPassword(input.password);
  const rawToken = generateOpaqueToken();
  const tokenHash = hashToken(rawToken);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        defaultCurrency: input.defaultCurrency,
        emailVerified: env.NODE_ENV !== "production" && !env.RESEND_API_KEY,
        emailVerifiedAt: env.NODE_ENV !== "production" && !env.RESEND_API_KEY ? new Date() : null,
        profile: {
          create: {},
        },
        wallets: {
          create: {
            name: "Pocket Cash",
            balance: 0,
            currency: input.defaultCurrency,
            isDefault: true,
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        defaultCurrency: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    await tx.verificationToken.create({
      data: {
        userId: created.id,
        type: TokenType.EMAIL_VERIFICATION,
        tokenHash,
        expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
      },
    });

    await tx.auditLog.create({
      data: {
        userId: created.id,
        action: "USER_REGISTERED",
        entityType: "User",
        entityId: created.id,
        ipAddress: ctx.ipAddress,
      },
    });

    return created;
  });

  await sendVerificationEmail(user.email, rawToken);

  return {
    user,
    message: "Registration successful. Please verify your email address.",
  };
}

export async function verifyEmail(input: VerifyEmailInput, ctx: RequestContext) {
  const tokenHash = hashToken(input.token);
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
  });

  if (!record || record.type !== TokenType.EMAIL_VERIFICATION) {
    throw new AppError(400, "INVALID_TOKEN", "Invalid or expired verification token");
  }

  if (record.usedAt || record.expiresAt < new Date()) {
    throw new AppError(400, "INVALID_TOKEN", "Invalid or expired verification token");
  }

  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });

    await tx.user.update({
      where: { id: record.userId },
      data: {
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });

    await tx.auditLog.create({
      data: {
        userId: record.userId,
        action: "EMAIL_VERIFIED",
        entityType: "User",
        entityId: record.userId,
        ipAddress: ctx.ipAddress,
      },
    });
  });

  return { message: "Email verified successfully." };
}

export async function resendVerification(input: ResendVerificationInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || user.emailVerified) {
    // Generic response to prevent account enumeration
    return { message: "If the account exists and is unverified, a verification email has been sent." };
  }

  const rawToken = generateOpaqueToken();
  const tokenHash = hashToken(rawToken);

  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      type: TokenType.EMAIL_VERIFICATION,
      tokenHash,
      expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
    },
  });

  await sendVerificationEmail(user.email, rawToken);

  return { message: "If the account exists and is unverified, a verification email has been sent." };
}

export async function loginUser(input: LoginInput, ctx: RequestContext) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const valid = await verifyPassword(user.passwordHash, input.password);
  if (!valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  if (!user.isActive) {
    throw new AppError(403, "ACCOUNT_DISABLED", "Account is disabled");
  }

  if (!user.emailVerified) {
    throw new AppError(403, "EMAIL_NOT_VERIFIED", "Please verify your email before logging in");
  }

  const accessToken = signAccessToken(user.id, user.email);
  const refreshToken = generateOpaqueToken(48);
  const refreshTokenHash = hashToken(refreshToken);
  const familyId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await tx.refreshSession.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: refreshTokenHash,
        expiresAt,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "USER_LOGIN",
        entityType: "User",
        entityId: user.id,
        ipAddress: ctx.ipAddress,
      },
    });
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      defaultCurrency: user.defaultCurrency,
      emailVerified: user.emailVerified,
    },
  };
}

export async function refreshSession(rawRefreshToken: string, ctx: RequestContext) {
  const tokenHash = hashToken(rawRefreshToken);
  const existing = await prisma.refreshSession.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!existing) {
    throw new AppError(401, "INVALID_REFRESH_TOKEN", "Invalid refresh token");
  }

  // Reuse detection: if token was already revoked/rotated, revoke the entire token family
  if (existing.revokedAt) {
    await prisma.refreshSession.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new AppError(401, "REFRESH_TOKEN_REUSE", "Refresh token reuse detected; all sessions revoked");
  }

  if (existing.expiresAt < new Date() || !existing.user.isActive) {
    await prisma.refreshSession.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });
    throw new AppError(401, "REFRESH_TOKEN_EXPIRED", "Refresh token expired");
  }

  const newRefreshToken = generateOpaqueToken(48);
  const newTokenHash = hashToken(newRefreshToken);
  const newExpiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await tx.refreshSession.update({
      where: { id: existing.id },
      data: {
        revokedAt: new Date(),
        replacedByHash: newTokenHash,
      },
    });

    await tx.refreshSession.create({
      data: {
        userId: existing.userId,
        familyId: existing.familyId,
        tokenHash: newTokenHash,
        expiresAt: newExpiresAt,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });
  });

  const accessToken = signAccessToken(existing.user.id, existing.user.email);

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logoutSession(rawRefreshToken: string | undefined) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshSession.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function logoutAllSessions(userId: string, ctx: RequestContext) {
  await prisma.$transaction(async (tx) => {
    await tx.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        userId,
        action: "LOGOUT_ALL_DEVICES",
        entityType: "User",
        entityId: userId,
        ipAddress: ctx.ipAddress,
      },
    });
  });
}

export async function forgotPassword(input: ForgotPasswordInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (user && user.isActive) {
    const rawToken = generateOpaqueToken();
    const tokenHash = hashToken(rawToken);

    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        type: TokenType.PASSWORD_RESET,
        tokenHash,
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      },
    });

    await sendPasswordResetEmail(user.email, rawToken);
  }

  return {
    message: "If an account with that email exists, a password reset link has been sent.",
  };
}

export async function resetPassword(input: ResetPasswordInput, ctx: RequestContext) {
  const tokenHash = hashToken(input.token);
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
  });

  if (!record || record.type !== TokenType.PASSWORD_RESET) {
    throw new AppError(400, "INVALID_TOKEN", "Invalid or expired reset token");
  }

  if (record.usedAt || record.expiresAt < new Date()) {
    throw new AppError(400, "INVALID_TOKEN", "Invalid or expired reset token");
  }

  const newPasswordHash = await hashPassword(input.newPassword);

  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });

    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash: newPasswordHash },
    });

    // Revoke all existing sessions after password reset
    await tx.refreshSession.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        userId: record.userId,
        action: "PASSWORD_RESET",
        entityType: "User",
        entityId: record.userId,
        ipAddress: ctx.ipAddress,
      },
    });
  });

  return { message: "Password has been reset successfully." };
}
