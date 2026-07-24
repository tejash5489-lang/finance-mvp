import crypto from "node:crypto";
import { readAuth, writeAuth } from "./store.js";

const COOKIE_NAME = "fm_session";
const SESSION_DAYS = 30;

function hashPin(pin, salt) {
  return crypto.scryptSync(pin, salt, 64).toString("hex");
}

export async function isSetUp() {
  return (await readAuth()) !== null;
}

export async function setPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPin(pin, salt);
  const cookieSecret = crypto.randomBytes(32).toString("hex");
  await writeAuth({ salt, hash, cookieSecret, createdAt: new Date().toISOString() });
}

export async function verifyPin(pin) {
  const auth = await readAuth();
  if (!auth) return false;
  const candidate = hashPin(pin, auth.salt);
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(auth.hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sign(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verify(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (payload.exp && payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function issueSessionCookie(res) {
  const auth = await readAuth();
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const token = sign({ exp }, auth.cookieSecret);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME);
}

export async function requireAuth(req, res, next) {
  const setUp = await isSetUp();
  if (!setUp) {
    if (req.path === "/setup") return next();
    return res.redirect("/setup");
  }
  if (req.path === "/setup") return res.redirect("/login");
  if (req.path === "/login" || req.path === "/logout") return next();

  const auth = await readAuth();
  const token = req.cookies?.[COOKIE_NAME];
  const payload = verify(token, auth.cookieSecret);
  if (!payload) return res.redirect("/login");
  next();
}
