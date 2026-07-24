import { Router } from "express";
import { readJSON, writeJSON, newId } from "../lib/store.js";

const router = Router();

async function loadFormData() {
  const [transactions, accounts, categories] = await Promise.all([
    readJSON("transactions"),
    readJSON("accounts"),
    readJSON("categories"),
  ]);
  return { transactions, accounts, categories };
}

function decorate(transactions, accounts, categories) {
  return [...transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map((t) => ({
      ...t,
      accountName: accounts.find((a) => a.id === t.accountId)?.name || "—",
      categoryName: categories.find((c) => c.id === t.categoryId)?.name || "—",
    }));
}

router.get("/", async (req, res) => {
  const { transactions, accounts, categories } = await loadFormData();
  res.render("transactions", {
    rows: decorate(transactions, accounts, categories),
    accounts,
    categories,
    error: null,
  });
});

router.post("/", async (req, res) => {
  const { date, accountId, categoryId, type, amount, note } = req.body;
  const { transactions, accounts, categories } = await loadFormData();

  const amt = Number(amount);
  const valid = date && accountId && categoryId && (type === "income" || type === "expense") && Number.isFinite(amt) && amt > 0;

  if (!valid) {
    return res.render("transactions", {
      rows: decorate(transactions, accounts, categories),
      accounts,
      categories,
      error: "Fill in date, account, category, type, and a positive amount.",
    });
  }

  transactions.push({
    id: newId(),
    date,
    accountId,
    categoryId,
    type,
    amount: amt,
    note: note || "",
    recurringId: null,
    createdAt: new Date().toISOString(),
  });
  await writeJSON("transactions", transactions);
  res.redirect("/transactions");
});

router.post("/:id/delete", async (req, res) => {
  const transactions = await readJSON("transactions");
  await writeJSON("transactions", transactions.filter((t) => t.id !== req.params.id));
  res.redirect("/transactions");
});

export default router;
