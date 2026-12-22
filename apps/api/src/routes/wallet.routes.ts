import { Router } from "express";
import type { NextFunction, Response } from "express";
import {
  createExpenseSchema,
  createIncomeSchema,
  updateTransactionSchema,
  walletTransactionQuerySchema,
} from "@pocketwise/validation";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.middleware.js";
import * as walletService from "../services/wallet.service.js";
import { AppError } from "../utils/errors.js";

export const walletRouter = Router();

walletRouter.use(requireAuth);

walletRouter.get("/", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const wallet = await walletService.getOrCreateDefaultWallet(req.user!.id);
    res.status(200).json({ success: true, data: wallet });
  } catch (err) {
    next(err);
  }
});

walletRouter.get(
  "/summary",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const summary = await walletService.getWalletSummary(req.user!.id);
      res.status(200).json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.get(
  "/analytics",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const analytics = await walletService.getAnalyticsSummary(req.user!.id);
      res.status(200).json({ success: true, data: analytics });
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.get(
  "/reports",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const period = (req.query.period as "weekly" | "monthly" | "yearly" | "custom") || "monthly";
      const report = await walletService.getFinancialReport(req.user!.id, {
        period,
        date: typeof req.query.date === "string" ? req.query.date : undefined,
        startDate: typeof req.query.startDate === "string" ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === "string" ? req.query.endDate : undefined,
      });
      res.status(200).json({ success: true, data: report });
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.get(
  "/export/csv",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const query = walletTransactionQuerySchema.parse(req.query);
      const csv = await walletService.exportTransactionsCsv(req.user!.id, query);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="hisabsetu-transactions.csv"');
      res.status(200).send(csv);
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.get(
  "/transactions",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const query = walletTransactionQuerySchema.parse(req.query);
      const result = await walletService.listTransactions(req.user!.id, query);
      res.status(200).json({ success: true, data: result.items, meta: result.meta });
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.post(
  "/income",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const input = createIncomeSchema.parse(req.body);
      const result = await walletService.recordIncome(req.user!.id, input);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.post(
  "/expenses",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const input = createExpenseSchema.parse(req.body);
      const result = await walletService.recordExpense(req.user!.id, input);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.get(
  "/transactions/:id",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = typeof req.params.id === "string" ? req.params.id : undefined;
      if (!id) throw new AppError(400, "BAD_REQUEST", "Transaction ID is required");
      const tx = await walletService.getTransactionById(req.user!.id, id);
      res.status(200).json({ success: true, data: tx });
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.patch(
  "/transactions/:id",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = typeof req.params.id === "string" ? req.params.id : undefined;
      if (!id) throw new AppError(400, "BAD_REQUEST", "Transaction ID is required");
      const input = updateTransactionSchema.parse(req.body);
      const result = await walletService.updateTransaction(req.user!.id, id, input);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

walletRouter.delete(
  "/transactions/:id",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = typeof req.params.id === "string" ? req.params.id : undefined;
      if (!id) throw new AppError(400, "BAD_REQUEST", "Transaction ID is required");
      const result = await walletService.deleteTransaction(req.user!.id, id);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);
