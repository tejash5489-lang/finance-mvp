import { Router } from "express";
import { readJSON, writeJSON, newId } from "../lib/store.js";

const router = Router();

async function loadFormData() {
  const [recurring, accounts, categories] = await Promise.all([
    readJSON("recurring"),
    readJSON("accounts"),
    readJSON("categories"),
  ]);
  return { recurring, accounts, categories };
}

function decorate(recurring, accounts, categories) {
  return recurring.map((r) => ({
    ...r,
    accountName: accounts.find((a) => a.id === r.accountId)?.name || "—",
    categoryName: categories.find((c) => c.id === r.categoryId)?.name || "—",
  }));
}

router.get("/", async (req, res) => {
  const { recurring, accounts, categories } = await loadFormData();
  res.render("recurring", { rows: decorate(recurring, accounts, categories), accounts, categories, error: null });
});

router.post("/", async (req, res) => {
  const { accountId, categoryId, type, amount, note, frequency, startDate } = req.body;
  const { recurring, accounts, categories } = await loadFormData();

  const amt = Number(amount);
  const validFrequency = ["weekly", "biweekly", "monthly"].includes(frequency);
  const valid =
    accountId && categoryId && (type === "income" || type === "expense") &&
    Number.isFinite(amt) && amt > 0 && validFrequency && startDate;

  if (!valid) {
    return res.render("recurring", {
      rows: decorate(recurring, accounts, categories),
      accounts,
      categories,
      error: "Fill in account, category, type, amount, frequency, and a start date.",
    });
  }

  recurring.push({
    id: newId(),
    accountId,
    categoryId,
    type,
    amount: amt,
    note: note || "",
    frequency,
    startDate,
    lastGeneratedDate: null,
    active: true,
    createdAt: new Date().toISOString(),
  });
  await writeJSON("recurring", recurring);
  res.redirect("/recurring");
});

router.post("/:id/toggle", async (req, res) => {
  const recurring = await readJSON("recurring");
  const rule = recurring.find((r) => r.id === req.params.id);
  if (rule) rule.active = !rule.active;
  await writeJSON("recurring", recurring);
  res.redirect("/recurring");
});

router.post("/:id/delete", async (req, res) => {
  const recurring = await readJSON("recurring");
  await writeJSON("recurring", recurring.filter((r) => r.id !== req.params.id));
  res.redirect("/recurring");
});

export default router;
