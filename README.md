# HisabSetu

**Your Money. Your Hisab. Your Control.**

HisabSetu is a smart personal finance and shared expense management platform built as a TypeScript monorepo using npm workspaces.

## Tech Stack

- **Monorepo**: npm workspaces, TypeScript
- **Web**: React, Vite, React Router, Tailwind CSS
- **Mobile**: React Native, Expo, TypeScript
- **Backend**: Node.js, Express.js, TypeScript, REST API
- **Database**: PostgreSQL, Prisma ORM
- **Shared Packages**: TypeScript types, Zod validation, financial calculation utilities, constants

## Project Structure

```text
apps/
  api/          Express.js REST API
  web/          React + Vite web application
  mobile/       React Native + Expo mobile application
packages/
  calculations/ Financial & settlement calculation utilities
  constants/    Shared domain constants
  shared/       Shared TypeScript DTOs & API contracts
  validation/   Shared Zod schemas
database/
  prisma/       Prisma schema & migrations
docs/           Architecture and project documentation
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the root (and in `apps/api`, `apps/web`, `apps/mobile` if running independently):

```bash
cp .env.example .env
```

Update `DATABASE_URL` in `.env` with your PostgreSQL connection string.

### 3. Generate Prisma Client & Push Schema

```bash
npm run db:generate
npm run db:push
```

### 4. Build Shared Packages

```bash
npm run build
```

## Running Applications

Each application can be run independently from the root:

- **Backend API**:
  ```bash
  npm run dev:api
  ```
- **Web App**:
  ```bash
  npm run dev:web
  ```
- **Mobile App (Expo)**:
  ```bash
  npm run dev:mobile
  ```

## Scripts

- `npm run build` — Build all workspaces
- `npm run typecheck` — Run TypeScript type checking across all workspaces
- `npm run lint` — Run ESLint across the repository
- `npm run format:check` — Check formatting with Prettier
- `npm run test` — Run tests across workspaces
- `npm run db:generate` — Generate Prisma Client
- `npm run db:migrate` — Run Prisma migrations
- `npm run db:studio` — Open Prisma Studio
