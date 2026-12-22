import { CategoryType, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: "Food & Dining", icon: "utensils", color: "#F97316" },
  { name: "Groceries", icon: "shopping-cart", color: "#22C55E" },
  { name: "Transport", icon: "car", color: "#3B82F6" },
  { name: "Utilities & Bills", icon: "zap", color: "#EAB308" },
  { name: "Entertainment", icon: "film", color: "#A855F7" },
  { name: "Shopping", icon: "shopping-bag", color: "#EC4899" },
  { name: "Health & Medical", icon: "heart-pulse", color: "#EF4444" },
  { name: "Education", icon: "book-open", color: "#06B6D4" },
  { name: "Rent & Housing", icon: "home", color: "#6366F1" },
  { name: "Other Expense", icon: "circle-dot", color: "#64748B" },
];

const DEFAULT_INCOME_CATEGORIES = [
  { name: "Pocket Money", icon: "wallet", color: "#10B981" },
  { name: "Salary", icon: "briefcase", color: "#0EA5E9" },
  { name: "Freelance", icon: "laptop", color: "#8B5CF6" },
  { name: "Gift", icon: "gift", color: "#F43F5E" },
  { name: "Other Income", icon: "plus-circle", color: "#64748B" },
];

async function seedCategories() {
  for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
    const existing = await prisma.expenseCategory.findFirst({
      where: { userId: null, name: cat.name, type: CategoryType.EXPENSE },
    });
    if (!existing) {
      await prisma.expenseCategory.create({
        data: {
          userId: null,
          name: cat.name,
          type: CategoryType.EXPENSE,
          icon: cat.icon,
          color: cat.color,
          isSystem: true,
        },
      });
    }
  }

  for (const cat of DEFAULT_INCOME_CATEGORIES) {
    const existing = await prisma.expenseCategory.findFirst({
      where: { userId: null, name: cat.name, type: CategoryType.INCOME },
    });
    if (!existing) {
      await prisma.expenseCategory.create({
        data: {
          userId: null,
          name: cat.name,
          type: CategoryType.INCOME,
          icon: cat.icon,
          color: cat.color,
          isSystem: true,
        },
      });
    }
  }
}

async function main() {
  console.log("Seeding PocketWise default categories...");
  await seedCategories();
  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
