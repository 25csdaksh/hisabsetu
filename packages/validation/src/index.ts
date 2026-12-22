import { z } from "zod";
import { CURRENCIES, SPLIT_TYPES, TRANSACTION_TYPES } from "@pocketwise/constants";

const currencyCodes = Object.keys(CURRENCIES) as [
  keyof typeof CURRENCIES,
  ...(keyof typeof CURRENCIES)[],
];

export const currencySchema = z.enum(currencyCodes);

export const createWalletSchema = z.object({
  name: z.string().trim().min(1, "Wallet name is required").max(80),
  balance: z.number().nonnegative("Initial balance cannot be negative").default(0),
  currency: currencySchema.default("INR"),
});

export const createTransactionSchema = z.object({
  walletId: z.string().min(1, "Wallet ID is required"),
  type: z.enum([TRANSACTION_TYPES.INCOME, TRANSACTION_TYPES.EXPENSE]),
  amount: z.number().positive("Amount must be greater than zero"),
  category: z.string().trim().min(1, "Category is required").max(60),
  description: z.string().trim().max(300).optional(),
  occurredAt: z.string().datetime().optional(),
});

export const createGroupSchema = z.object({
  name: z.string().trim().min(1, "Group name is required").max(100),
  description: z.string().trim().max(300).optional(),
  currency: currencySchema.default("INR"),
});

export const createSharedExpenseSchema = z.object({
  groupId: z.string().min(1, "Group ID is required"),
  title: z.string().trim().min(1, "Title is required").max(150),
  totalAmount: z.number().positive("Total amount must be positive"),
  splitType: z.enum([SPLIT_TYPES.EQUAL, SPLIT_TYPES.EXACT, SPLIT_TYPES.PERCENTAGE]),
  payers: z
    .array(
      z.object({
        userId: z.string().min(1),
        amountPaid: z.number().nonnegative(),
      })
    )
    .min(1, "At least one payer is required"),
  splits: z
    .array(
      z.object({
        userId: z.string().min(1),
        amountOwed: z.number().nonnegative(),
        percentage: z.number().min(0).max(100).optional(),
      })
    )
    .min(1, "At least one split participant is required"),
  occurredAt: z.string().datetime().optional(),
});

export type CreateWalletInput = z.infer<typeof createWalletSchema>;
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type CreateSharedExpenseInput = z.infer<typeof createSharedExpenseSchema>;

export const normalizedEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address")
  .max(255);

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^a-zA-Z0-9]/, "Password must contain at least one special character");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: normalizedEmailSchema,
  password: strongPasswordSchema,
  defaultCurrency: currencySchema.default("INR"),
});

export const loginSchema = z.object({
  email: normalizedEmailSchema,
  password: z.string().min(1, "Password is required").max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(10, "Verification token is required"),
});

export const resendVerificationSchema = z.object({
  email: normalizedEmailSchema,
});

export const forgotPasswordSchema = z.object({
  email: normalizedEmailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, "Reset token is required"),
  newPassword: strongPasswordSchema,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
  avatarUrl: z.string().url("Invalid avatar URL").optional().nullable(),
  timezone: z.string().trim().min(1).max(60).optional(),
  monthlyBudget: z.number().int().nonnegative().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: strongPasswordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const paymentMethodSchema = z.enum(["CASH", "UPI", "BANK_TRANSFER", "CARD", "OTHER"]);

export const createIncomeSchema = z.object({
  amount: z.number().int("Amount must be integer paise").positive("Amount must be greater than zero"),
  categoryId: z.string().min(1).optional(),
  source: z.string().trim().min(1, "Source is required").max(120),
  description: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: paymentMethodSchema.default("BANK_TRANSFER"),
  occurredAt: z.string().datetime().optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export const createExpenseSchema = z.object({
  amount: z.number().int("Amount must be integer paise").positive("Amount must be greater than zero"),
  categoryId: z.string().min(1).optional(),
  description: z.string().trim().min(1, "Description is required").max(300),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: paymentMethodSchema.default("UPI"),
  occurredAt: z.string().datetime().optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export const updateTransactionSchema = z.object({
  amount: z.number().int("Amount must be integer paise").positive("Amount must be greater than zero").optional(),
  categoryId: z.string().min(1).optional().nullable(),
  source: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  paymentMethod: paymentMethodSchema.optional(),
  occurredAt: z.string().datetime().optional(),
});

export const walletTransactionQuerySchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  categoryId: z.string().optional(),
  paymentMethod: paymentMethodSchema.optional(),
  search: z.string().trim().max(100).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type PaymentMethodInput = z.infer<typeof paymentMethodSchema>;
export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type WalletTransactionQueryInput = z.infer<typeof walletTransactionQuerySchema>;

export const groupSplitTypeSchema = z.enum(["EQUAL", "EXACT", "PERCENTAGE", "SHARES"]);

export const createGroupRequestSchema = z.object({
  name: z.string().trim().min(1, "Group name is required").max(100),
  description: z.string().trim().max(300).optional(),
  currency: currencySchema.default("INR"),
});

export const inviteMemberSchema = z.object({
  email: normalizedEmailSchema,
});

export const createGroupExpenseRequestSchema = z.object({
  title: z.string().trim().min(1, "Expense title is required").max(150),
  notes: z.string().trim().max(500).optional(),
  categoryId: z.string().min(1).optional(),
  totalAmount: z.number().int("Amount must be integer paise").positive("Amount must be positive"),
  splitType: groupSplitTypeSchema,
  occurredAt: z.string().datetime().optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  payments: z
    .array(
      z.object({
        userId: z.string().min(1),
        amountPaid: z.number().int().nonnegative(),
      })
    )
    .min(1, "At least one payer is required"),
  splits: z
    .array(
      z.object({
        userId: z.string().min(1),
        amountOwed: z.number().int().nonnegative().optional(),
        percentage: z.number().int().min(0).max(10000).optional(), // basis points (10000 = 100%)
        shares: z.number().int().positive().optional(),
      })
    )
    .min(1, "At least one split participant is required"),
});

export const createSettlementRequestSchema = z.object({
  fromUserId: z.string().min(1),
  toUserId: z.string().min(1),
  amount: z.number().int("Amount must be integer paise").positive("Amount must be positive"),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export type CreateGroupRequestInput = z.infer<typeof createGroupRequestSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type CreateGroupExpenseRequestInput = z.infer<typeof createGroupExpenseRequestSchema>;
export type CreateSettlementRequestInput = z.infer<typeof createSettlementRequestSchema>;
