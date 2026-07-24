import { Router } from "express";
import { readJSON, writeJSON, newId } from "../lib/store.js";

const router = Router();

router.get("/", async (req, res) => {
  const accounts = await readJSON("accounts");
  res.render("accounts", { accounts, error: null });
});

router.post("/", async (req, res) => {
  const { name, type } = req.body;
  const accounts = await readJSON("accounts");

  if (!name || !name.trim() || !["cash", "bank", "credit"].includes(type)) {
    return res.render("accounts", { accounts, error: "Enter a name and pick an account type." });
  }

  accounts.push({ id: newId(), name: name.trim(), type, createdAt: new Date().toISOString() });
  await writeJSON("accounts", accounts);
  res.redirect("/accounts");
});

export default router;
