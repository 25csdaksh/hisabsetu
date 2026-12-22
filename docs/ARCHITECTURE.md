# PocketWise Architecture

## Monorepo Layout

- `apps/api`: Express.js + TypeScript REST API
- `apps/web`: React + Vite + React Router + Tailwind CSS web application
- `apps/mobile`: React Native + Expo + TypeScript mobile application
- `packages/constants`: Shared domain constants and enums
- `packages/shared`: Shared TypeScript DTOs and API response contracts
- `packages/validation`: Shared Zod validation schemas
- `packages/calculations`: Pure financial and settlement calculation utilities
- `database`: Prisma ORM schema and PostgreSQL database tooling
