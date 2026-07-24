import { Router } from "express";
import { readJSON, writeJSON, newId } from "../lib/store.js";
import { withBudgetStatus } from "../lib/budgets.js";

const router = Router();

async function loadFormData() {
  const [budgets, accounts, categories, transactions] = await Promise.all([
    readJSON("budgets"),
    readJSON("accounts"),
    readJSON("categories"),
    readJSON("transactions"),
  ]);
  return { budgets, accounts, categories, transactions };
}

function decorate(budgets, accounts, categories) {
  return budgets.map((b) => ({
    ...b,
    accountName: accounts.find((a) => a.id === b.accountId)?.name || "—",
    categoryName: categories.find((c) => c.id === b.categoryId)?.name || "—",
  }));
}

router.get("/", async (req, res) => {
  const { budgets, accounts, categories, transactions } = await loadFormData();
  const rows = decorate(withBudgetStatus(budgets, transactions), accounts, categories);
  const expenseCategories = categories.filter((c) => c.kind === "expense");
  res.render("budgets", { rows, accounts, categories: expenseCategories, error: null });
});

router.post("/", async (req, res) => {
  const { accountId, categoryId, amount, periodType, anchorDate } = req.body;
  const { budgets, accounts, categories, transactions } = await loadFormData();
  const expenseCategories = categories.filter((c) => c.kind === "expense");

  const amt = Number(amount);
  const validPeriod = ["weekly", "biweekly", "monthly"].includes(periodType);
  const valid = accountId && categoryId && Number.isFinite(amt) && amt > 0 && validPeriod && anchorDate;

  if (!valid) {
    const rows = decorate(withBudgetStatus(budgets, transactions), accounts, categories);
    return res.render("budgets", {
      rows,
      accounts,
      categories: expenseCategories,
      error: "Fill in account, category, amount, period, and an anchor date.",
    });
  }

  budgets.push({ id: newId(), accountId, categoryId, amount: amt, periodType, anchorDate, createdAt: new Date().toISOString() });
  await writeJSON("budgets", budgets);
  res.redirect("/budgets");
});

router.post("/:id/delete", async (req, res) => {
  const budgets = await readJSON("budgets");
  await writeJSON("budgets", budgets.filter((b) => b.id !== req.params.id));
  res.redirect("/budgets");
});

export default router;
