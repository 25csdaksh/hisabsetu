import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@pocketwise/validation";
import { env } from "../config/env.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { authRateLimiter, strictAuthRateLimiter } from "../middleware/rateLimit.middleware.js";
import * as authService from "../services/auth.service.js";
import { AppError } from "../utils/errors.js";

const REFRESH_COOKIE_NAME = "pw_refresh_token";

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "strict" : "lax",
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    path: "/api/v1/auth",
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "strict" : "lax",
    path: "/api/v1/auth",
  });
}

function getContext(req: Request) {
  return {
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  };
}

export const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = registerSchema.parse(req.body);
      const result = await authService.registerUser(input, getContext(req));
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  "/verify-email",
  authRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = verifyEmailSchema.parse(req.body);
      const result = await authService.verifyEmail(input, getContext(req));
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  "/resend-verification",
  strictAuthRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = resendVerificationSchema.parse(req.body);
      const result = await authService.resendVerification(input);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post("/login", authRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await authService.loginUser(input, getContext(req));
    setRefreshCookie(res, result.refreshToken);
    res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken, // Also returned for mobile clients using SecureStore
        user: result.user,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  "/refresh",
  authRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token =
        (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ??
        (req.body?.refreshToken as string | undefined);

      if (!token) {
        throw new AppError(401, "MISSING_REFRESH_TOKEN", "Refresh token is required");
      }

      const result = await authService.refreshSession(token, getContext(req));
      setRefreshCookie(res, result.refreshToken);
      res.status(200).json({
        success: true,
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post("/logout", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token =
      (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ??
      (req.body?.refreshToken as string | undefined);
    await authService.logoutSession(token);
    clearRefreshCookie(res);
    res.status(200).json({ success: true, data: { message: "Logged out successfully" } });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  "/logout-all",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await authService.logoutAllSessions(req.user!.id, getContext(req));
      clearRefreshCookie(res);
      res.status(200).json({
        success: true,
        data: { message: "Logged out from all devices" },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  "/forgot-password",
  strictAuthRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = forgotPasswordSchema.parse(req.body);
      const result = await authService.forgotPassword(input);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  "/reset-password",
  strictAuthRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = resetPasswordSchema.parse(req.body);
      const result = await authService.resetPassword(input, getContext(req));
      clearRefreshCookie(res);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);
