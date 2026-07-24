import { parseLocalDate, startOfLocalDay } from "./dates.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export function getPeriodWindow(budget, referenceDate = new Date()) {
  const today = startOfLocalDay(referenceDate);

  if (budget.periodType === "monthly") {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    return { start, end };
  }

  const lengthDays = budget.periodType === "biweekly" ? 14 : 7;
  const anchor = parseLocalDate(budget.anchorDate);
  const diffDays = Math.floor((today.getTime() - anchor.getTime()) / DAY_MS);
  const periodsElapsed = Math.floor(diffDays / lengthDays);
  const start = new Date(anchor.getTime() + periodsElapsed * lengthDays * DAY_MS);
  const end = new Date(start.getTime() + lengthDays * DAY_MS);
  return { start, end };
}

export function withBudgetStatus(budgets, transactions, referenceDate = new Date()) {
  return budgets.map((budget) => {
    const { start, end } = getPeriodWindow(budget, referenceDate);
    const spent = transactions
      .filter(
        (t) =>
          t.type === "expense" &&
          t.accountId === budget.accountId &&
          t.categoryId === budget.categoryId &&
          parseLocalDate(t.date) >= start &&
          parseLocalDate(t.date) < end
      )
      .reduce((sum, t) => sum + t.amount, 0);

    const remaining = budget.amount - spent;
    const percent = budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;

    return { ...budget, periodStart: start, periodEnd: end, spent, remaining, percent };
  });
}
