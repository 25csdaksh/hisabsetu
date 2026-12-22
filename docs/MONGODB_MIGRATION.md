# HisabSetu — PostgreSQL to MongoDB Migration Guide

## 1. Migration Impact Summary
- **Datasource**: `postgresql` -> `mongodb`
- **Primary Keys**: `String @id @default(cuid())` -> `String @id @default(auto()) @map("_id") @db.ObjectId`
- **Foreign Keys**: All relation scalar fields annotated with `@db.ObjectId`.
- **Transactions**: Prisma on MongoDB requires a **replica set** (MongoDB Atlas provides replica sets by default; local `mongod` must be started with `--replSet rs0`).
- **JSON Path Queries**: Replaced PostgreSQL `metadata: { path: ["groupId"], equals: groupId }` with `entityType` / `entityId` indexed queries.

## 2. Safe Data Migration Strategy (PostgreSQL -> MongoDB)
1. **Back up PostgreSQL**: `pg_dump -Fc "$PG_DATABASE_URL" > hisabsetu_pg_backup.dump`
2. **Create MongoDB Collections & Indexes**: `npm run db:push`
3. **Export & Map IDs**: Export each PostgreSQL table in dependency order (`User`, `UserProfile`, `Wallet`, `ExpenseCategory`, `WalletTransaction`, `Group`, `GroupMember`, `GroupInvitation`, `GroupExpense`, `ExpensePayment`, `ExpenseSplit`, `Settlement`, `SettlementConfirmation`, `RefreshSession`, `VerificationToken`, `Notification`, `DeviceToken`, `AuditLog`, `ReportExport`), generating a deterministic 24-hex-char `ObjectId` map (`oldCuid -> newObjectId`).
4. **Import & Verify**: Insert into MongoDB, then verify record counts, wallet balances (integer paise), group expense splits, and settlement totals.

## 3. MongoDB Atlas Deployment
1. Create a MongoDB Atlas cluster (M0 Free Tier or higher — replica set enabled by default).
2. Create a database user and configure IP Network Access.
3. Set `DATABASE_URL="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/hisabsetu?retryWrites=true&w=majority"` in `.env`.
4. Run `npm run db:generate && npm run db:push && npm run seed --workspace=@pocketwise/database`.
