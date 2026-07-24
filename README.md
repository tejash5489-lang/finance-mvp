# finance-mvp

Local-only personal finance dashboard. Node.js + Express, server-rendered
EJS, **no database** — everything lives in JSON files under `data/`
(gitignored, generated on first run).

## Run it

```
npm install
npm start
```

Opens on http://localhost:4173. First visit walks you through setting a
local PIN — that PIN is hashed and stored in `data/auth.json`, never
committed, never leaves the machine.

## What v1 does

- **Accounts** — cash / bank / credit card, tracked separately.
- **Categories** — fixed starter set (Food, Transport, Rent, Utilities,
  Entertainment, Health, Shopping, Other, Salary, Other Income). Not
  user-editable yet — see Known limitations.
- **Transactions** — manual entry: date, account, category, income/expense, amount, note.
- **Recurring** — templates (e.g. monthly rent) that auto-generate their
  due transactions whenever the dashboard loads.
- **Budgets** — per account × category, with a weekly / biweekly / monthly
  period anchored to a date you pick. Dashboard shows spend-vs-budget with
  a progress bar per budget, colored green/amber/red.

## Data model

Five JSON files in `data/`, each just an array of objects:
`accounts.json`, `categories.json`, `budgets.json`, `transactions.json`,
`recurring.json`. Plus `auth.json` for the PIN hash. All auto-created with
sensible defaults on first run — delete any file (app not running) to
reset that part of the data.

## Known limitations (deliberately out of v1 scope)

- No CSV/bank-statement import — manual entry only.
- Categories aren't editable through the UI yet.
- No account or transaction editing, only add/delete.
- Sessions are stateless-signed cookies with no server-side revoke list —
  logging out just deletes the cookie.
- Single process, single user, no concurrent-multi-device sync — it's a
  local tool, not a service.
