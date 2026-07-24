import express from "express";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { requireAuth } from "./src/lib/auth.js";
import authRoutes from "./src/routes/auth.js";
import dashboardRoutes from "./src/routes/dashboard.js";
import transactionsRoutes from "./src/routes/transactions.js";
import recurringRoutes from "./src/routes/recurring.js";
import accountsRoutes from "./src/routes/accounts.js";
import budgetsRoutes from "./src/routes/budgets.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

app.use(requireAuth);

app.use(authRoutes);
app.use("/", dashboardRoutes);
app.use("/transactions", transactionsRoutes);
app.use("/recurring", recurringRoutes);
app.use("/accounts", accountsRoutes);
app.use("/budgets", budgetsRoutes);

const PORT = process.env.PORT || 4173;
app.listen(PORT, () => {
  console.log(`finance-mvp running at http://localhost:${PORT}`);
});
