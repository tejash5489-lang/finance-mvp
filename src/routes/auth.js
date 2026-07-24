import { Router } from "express";
import { isSetUp, setPin, verifyPin, issueSessionCookie, clearSessionCookie } from "../lib/auth.js";

const router = Router();

router.get("/setup", async (req, res) => {
  if (await isSetUp()) return res.redirect("/login");
  res.render("setup", { error: null });
});

router.post("/setup", async (req, res) => {
  if (await isSetUp()) return res.redirect("/login");
  const { pin, confirmPin } = req.body;
  if (!pin || pin.length < 4) {
    return res.render("setup", { error: "PIN must be at least 4 characters." });
  }
  if (pin !== confirmPin) {
    return res.render("setup", { error: "PINs don't match." });
  }
  await setPin(pin);
  await issueSessionCookie(res);
  res.redirect("/");
});

router.get("/login", async (req, res) => {
  if (!(await isSetUp())) return res.redirect("/setup");
  res.render("login", { error: null });
});

router.post("/login", async (req, res) => {
  const ok = await verifyPin(req.body.pin || "");
  if (!ok) return res.render("login", { error: "Wrong PIN." });
  await issueSessionCookie(res);
  res.redirect("/");
});

router.post("/logout", (req, res) => {
  clearSessionCookie(res);
  res.redirect("/login");
});

export default router;
