import { Router } from "express";
import type { NextFunction, Response } from "express";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.middleware.js";
import * as walletService from "../services/wallet.service.js";

export const categoryRouter = Router();

categoryRouter.use(requireAuth);

categoryRouter.get("/", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const categories = await walletService.listCategories(req.user!.id);
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});
