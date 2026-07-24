import { readJSON, writeJSON, newId } from "./store.js";
import { parseLocalDate, startOfLocalDay, toDateStr } from "./dates.js";

function addInterval(date, frequency) {
  const d = new Date(date);
  if (frequency === "weekly") {
    d.setDate(d.getDate() + 7);
    return d;
  }
  if (frequency === "biweekly") {
    d.setDate(d.getDate() + 14);
    return d;
  }
  // monthly — keep day-of-month, clamp to shortest month
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, daysInMonth));
  return d;
}

/** Insert any transactions that are due from active recurring rules, up to today. */
export async function generateDueTransactions(referenceDate = new Date()) {
  const today = startOfLocalDay(referenceDate);
  const recurring = await readJSON("recurring");
  const transactions = await readJSON("transactions");

  let changed = false;
  let occurrenceGuard = 0;

  for (const rule of recurring) {
    if (!rule.active) continue;

    let occurrence = rule.lastGeneratedDate
      ? addInterval(parseLocalDate(rule.lastGeneratedDate), rule.frequency)
      : parseLocalDate(rule.startDate);

    while (occurrence <= today && occurrenceGuard < 500) {
      occurrenceGuard += 1;
      const dateStr = toDateStr(occurrence);
      transactions.push({
        id: newId(),
        date: dateStr,
        accountId: rule.accountId,
        categoryId: rule.categoryId,
        type: rule.type,
        amount: rule.amount,
        note: rule.note,
        recurringId: rule.id,
        createdAt: new Date().toISOString(),
      });
      rule.lastGeneratedDate = dateStr;
      changed = true;
      occurrence = addInterval(occurrence, rule.frequency);
    }
  }

  if (changed) {
    await writeJSON("transactions", transactions);
    await writeJSON("recurring", recurring);
  }
}
