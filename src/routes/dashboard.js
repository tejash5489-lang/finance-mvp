import { Router } from "express";
import { readJSON } from "../lib/store.js";
import { withBudgetStatus } from "../lib/budgets.js";
import { generateDueTransactions } from "../lib/recurring.js";

const router = Router();

router.get("/", async (req, res) => {
  await generateDueTransactions();

  const [accounts, categories, budgets, transactions] = await Promise.all([
    readJSON("accounts"),
    readJSON("categories"),
    readJSON("budgets"),
    readJSON("transactions"),
  ]);

  const statused = withBudgetStatus(budgets, transactions);

  const byAccount = accounts.map((account) => ({
    account,
    budgets: statused
      .filter((b) => b.accountId === account.id)
      .map((b) => ({ ...b, category: categories.find((c) => c.id === b.categoryId) })),
  }));

  const nameOf = (list, id) => list.find((x) => x.id === id)?.name || "—";

  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8)
    .map((t) => ({
      ...t,
      categoryName: nameOf(categories, t.categoryId),
      accountName: nameOf(accounts, t.accountId),
    }));

  res.render("dashboard", {
    byAccount,
    recentTransactions,
    hasAccounts: accounts.length > 0,
    hasBudgets: budgets.length > 0,
  });
});

export default router;
