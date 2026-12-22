import { Router } from "express";
import type { NextFunction, Response } from "express";
import { changePasswordSchema, updateProfileSchema } from "@pocketwise/validation";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.middleware.js";
import * as userService from "../services/user.service.js";

export const userRouter = Router();

userRouter.use(requireAuth);

userRouter.get("/me", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await userService.getCurrentUser(req.user!.id);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

userRouter.patch("/me", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const input = updateProfileSchema.parse(req.body);
    const user = await userService.updateCurrentUser(req.user!.id, input);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

userRouter.patch(
  "/me/password",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const input = changePasswordSchema.parse(req.body);
      const result = await userService.changePassword(req.user!.id, input);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);
