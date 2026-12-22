import { Router } from "express";
import type { NextFunction, Response } from "express";
import {
  createGroupExpenseRequestSchema,
  createGroupRequestSchema,
  createSettlementRequestSchema,
  inviteMemberSchema,
} from "@pocketwise/validation";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth.middleware.js";
import * as groupService from "../services/group.service.js";
import { AppError } from "../utils/errors.js";

export const groupRouter = Router();

// Public endpoint so logged-out users can preview /join/:token
groupRouter.get(
  "/invitations/:token",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const token = typeof req.params.token === "string" ? req.params.token : "";
      const data = await groupService.getInvitationByToken(token);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.use(requireAuth);

groupRouter.get("/", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = await groupService.listUserGroups(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

groupRouter.post("/", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const input = createGroupRequestSchema.parse(req.body);
    const group = await groupService.createGroup(req.user!.id, input);
    res.status(201).json({ success: true, data: group });
  } catch (err) {
    next(err);
  }
});

groupRouter.post(
  "/invitations/accept",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const token = typeof req.body?.token === "string" ? req.body.token : undefined;
      if (!token) throw new AppError(400, "BAD_REQUEST", "Invitation token is required");
      const result = await groupService.acceptInvitation(req.user!.id, token);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.get(
  "/:groupId",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const groupId = typeof req.params.groupId === "string" ? req.params.groupId : "";
      const data = await groupService.getGroupDetails(req.user!.id, groupId);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.post(
  "/:groupId/invitations",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const groupId = typeof req.params.groupId === "string" ? req.params.groupId : "";
      const { email } = inviteMemberSchema.parse(req.body);
      const inv = await groupService.inviteMember(req.user!.id, groupId, email);
      res.status(201).json({ success: true, data: inv });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.post(
  "/:groupId/invitations/:invitationId/resend",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const groupId = typeof req.params.groupId === "string" ? req.params.groupId : "";
      const invitationId =
        typeof req.params.invitationId === "string" ? req.params.invitationId : "";
      const result = await groupService.resendInvitation(req.user!.id, groupId, invitationId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.delete(
  "/:groupId/invitations/:invitationId",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const groupId = typeof req.params.groupId === "string" ? req.params.groupId : "";
      const invitationId =
        typeof req.params.invitationId === "string" ? req.params.invitationId : "";
      const result = await groupService.revokeInvitation(req.user!.id, groupId, invitationId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.delete(
  "/:groupId/members/:userId",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const groupId = typeof req.params.groupId === "string" ? req.params.groupId : "";
      const targetUserId = typeof req.params.userId === "string" ? req.params.userId : "";
      const result = await groupService.removeMember(req.user!.id, groupId, targetUserId);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.post(
  "/:groupId/expenses",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const groupId = typeof req.params.groupId === "string" ? req.params.groupId : "";
      const input = createGroupExpenseRequestSchema.parse(req.body);
      const expense = await groupService.addGroupExpense(req.user!.id, groupId, input);
      res.status(201).json({ success: true, data: expense });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.post(
  "/:groupId/settlements",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const groupId = typeof req.params.groupId === "string" ? req.params.groupId : "";
      const input = createSettlementRequestSchema.parse(req.body);
      const settlement = await groupService.recordSettlement(req.user!.id, groupId, input);
      res.status(201).json({ success: true, data: settlement });
    } catch (err) {
      next(err);
    }
  }
);

groupRouter.post(
  "/:groupId/settlements/:settlementId/confirm",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const groupId = typeof req.params.groupId === "string" ? req.params.groupId : "";
      const settlementId =
        typeof req.params.settlementId === "string" ? req.params.settlementId : "";
      const updated = await groupService.confirmSettlement(req.user!.id, groupId, settlementId);
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export const settlementRouter = Router();
settlementRouter.use(requireAuth);

settlementRouter.get("/", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const data = await groupService.listUserSettlements(req.user!.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});
