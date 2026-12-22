import type { CurrencyCode, GroupRole, SplitType, TransactionType } from "@pocketwise/constants";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface UserDTO {
  id: string;
  email: string;
  name: string;
  defaultCurrency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
}

export interface PocketWalletDTO {
  id: string;
  userId: string;
  name: string;
  balance: number;
  currency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionDTO {
  id: string;
  userId: string;
  walletId: string;
  type: TransactionType;
  amount: number;
  category: string;
  description?: string;
  occurredAt: string;
  createdAt: string;
}

export interface GroupDTO {
  id: string;
  name: string;
  description?: string;
  currency: CurrencyCode;
  createdById: string;
  createdAt: string;
}

export interface GroupMemberDTO {
  id: string;
  groupId: string;
  userId: string;
  role: GroupRole;
  joinedAt: string;
}

export interface ExpensePayerInput {
  userId: string;
  amountPaid: number;
}

export interface ExpenseSplitInput {
  userId: string;
  amountOwed: number;
  percentage?: number;
}

export interface SharedExpenseDTO {
  id: string;
  groupId: string;
  title: string;
  totalAmount: number;
  splitType: SplitType;
  payers: ExpensePayerInput[];
  splits: ExpenseSplitInput[];
  occurredAt: string;
  createdAt: string;
}

export interface SettlementTransfer {
  fromUserId: string;
  toUserId: string;
  amount: number;
}
