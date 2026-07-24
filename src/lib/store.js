import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.join(process.cwd(), "data");

const DEFAULTS = {
  categories: () => [
    { id: crypto.randomUUID(), name: "Food", kind: "expense" },
    { id: crypto.randomUUID(), name: "Transport", kind: "expense" },
    { id: crypto.randomUUID(), name: "Rent", kind: "expense" },
    { id: crypto.randomUUID(), name: "Utilities", kind: "expense" },
    { id: crypto.randomUUID(), name: "Entertainment", kind: "expense" },
    { id: crypto.randomUUID(), name: "Health", kind: "expense" },
    { id: crypto.randomUUID(), name: "Shopping", kind: "expense" },
    { id: crypto.randomUUID(), name: "Other", kind: "expense" },
    { id: crypto.randomUUID(), name: "Salary", kind: "income" },
    { id: crypto.randomUUID(), name: "Other Income", kind: "income" },
  ],
  accounts: () => [],
  budgets: () => [],
  transactions: () => [],
  recurring: () => [],
};

// Serialize writes per-file so two near-simultaneous requests can't corrupt a file.
const writeQueues = new Map();
function queueFor(file) {
  const prev = writeQueues.get(file) || Promise.resolve();
  let release;
  const next = new Promise((resolve) => (release = resolve));
  writeQueues.set(file, prev.then(() => next));
  return { wait: prev, release };
}

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

function filePath(name) {
  return path.join(DATA_DIR, `${name}.json`);
}

export async function readJSON(name) {
  await ensureDataDir();
  const file = filePath(name);
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
    const seed = DEFAULTS[name] ? DEFAULTS[name]() : [];
    await writeJSON(name, seed);
    return seed;
  }
}

export async function writeJSON(name, value) {
  await ensureDataDir();
  const file = filePath(name);
  const { wait, release } = queueFor(name);
  await wait;
  try {
    const tmp = `${file}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(value, null, 2), "utf8");
    await fs.rename(tmp, file);
  } finally {
    release();
  }
}

export async function readAuth() {
  try {
    const raw = await fs.readFile(filePath("auth"), "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

export async function writeAuth(value) {
  await ensureDataDir();
  await fs.writeFile(filePath("auth"), JSON.stringify(value, null, 2), "utf8");
}

export function newId() {
  return crypto.randomUUID();
}
