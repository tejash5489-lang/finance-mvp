// JS parses "YYYY-MM-DD" as UTC midnight, which drifts against local "today"
// for any timezone ahead of UTC (e.g. IST, UTC+5:30) during the early hours
// of a calendar day. Everything here works in local calendar days instead.

export function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
