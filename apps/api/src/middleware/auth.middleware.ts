import type { NextFunction, Request, Response } from "express";
import { GroupRole, prisma } from "@pocketwise/database";
import { verifyAccessToken } from "../utils/crypto.js";
import { AppError } from "../utils/errors.js";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
    };
    return next();
  } catch {
    return next(new AppError(401, "INVALID_TOKEN", "Invalid or expired access token"));
  }
}

export function requireWalletOwnership(paramName = "walletId") {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      }
      const rawWalletId = req.params[paramName];
      const walletId = typeof rawWalletId === "string" ? rawWalletId : undefined;
      if (!walletId) {
        return next(new AppError(400, "BAD_REQUEST", "Wallet ID is required"));
      }

      const wallet = await prisma.wallet.findUnique({
        where: { id: walletId },
        select: { userId: true },
      });

      if (!wallet) {
        return next(new AppError(404, "NOT_FOUND", "Wallet not found"));
      }

      if (wallet.userId !== req.user.id) {
        return next(new AppError(403, "FORBIDDEN", "You do not have access to this wallet"));
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export function requireGroupMembership(paramName = "groupId") {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      }
      const rawGroupId = req.params[paramName];
      const groupId = typeof rawGroupId === "string" ? rawGroupId : undefined;
      if (!groupId) {
        return next(new AppError(400, "BAD_REQUEST", "Group ID is required"));
      }

      const membership = await prisma.groupMember.findUnique({
        where: {
          groupId_userId: {
            groupId,
            userId: req.user.id,
          },
        },
        select: { role: true },
      });

      if (!membership) {
        return next(new AppError(403, "FORBIDDEN", "You are not a member of this group"));
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export function requireGroupAdmin(paramName = "groupId") {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      }
      const rawGroupId = req.params[paramName];
      const groupId = typeof rawGroupId === "string" ? rawGroupId : undefined;
      if (!groupId) {
        return next(new AppError(400, "BAD_REQUEST", "Group ID is required"));
      }

      const membership = await prisma.groupMember.findUnique({
        where: {
          groupId_userId: {
            groupId,
            userId: req.user.id,
          },
        },
        select: { role: true },
      });

      if (!membership || membership.role !== GroupRole.ADMIN) {
        return next(new AppError(403, "FORBIDDEN", "Group admin privileges required"));
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
