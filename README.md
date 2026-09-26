# FlowSpending

A small React demo for building a spending and savings plan. It uses the calculations from the first two weeks of the user's money management course and keeps the educational explanations optional.

## Run it in VS Code

1. Open the `flowspending` folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Run `npm install` and then `npm run dev`.
4. Open the local address Vite prints (usually `http://localhost:5173`).

The form starts with **example numbers**. Click **Clear sample data** to create your own plan. Entries are saved only in that browser's local storage. There is no account, server, bank connection, or data upload in this demo. Avoid entering private numbers on a shared device.

## Calculations in this version

- Average monthly take-home income: weekly pay × 52 ÷ 12, every-two-weeks pay × 26 ÷ 12, monthly pay unchanged, annual pay ÷ 12. This is an average; actual pay dates vary by month.
- Annual costs: yearly amount ÷ 12 for a monthly set-aside.
- Monthly cash flow, from the class notes: income − planned costs = surplus or shortfall.
- Goal target: goal amount ÷ number of months. Suggested deposit is capped at the nonnegative amount remaining after expenses. This is a planning suggestion, not a guarantee that the timeline is achievable.

The class notes also cover net worth, liquidity, debt-payment and savings ratios, and time value of money. They are not yet implemented. The debt ratio notes give inconsistent denominators, so that formula needs confirmation before it goes into a published calculator.

## Where to edit

| File | Purpose |
| --- | --- |
| `src/App.jsx` | Form, results, optional Learn screen, and sample entries |
| `src/calculations.js` | Monthly conversions and plan calculations |
| `src/style.css` | Layout, colours, and mobile styling |

The easiest first exercise is to change the example expenses in `src/App.jsx`, then add one new Learn card. Keep formulas in `src/calculations.js` so they can be checked separately.

## Publish to a new GitHub repository

Create an empty repository called `flowspending` on GitHub. In this folder's VS Code terminal:

```bash
git init
git add .
git commit -m "Build FlowSpending planning demo"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/flowspending.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username. If Git asks you to sign in, follow the browser prompt in VS Code. Future changes can be committed in small, meaningful steps.

## Next features

- Edit pay dates and show an actual pay calendar alongside the monthly average.
- Handle irregular income and larger one-off costs.
- Add goal progress and multiple savings goals.
- Verify each class ratio before adding it to the Learn screen or calculations.
- Add a backend and account security only when the product genuinely needs cross-device saving.

## Accounts, debt and spending room

- `src/AccountApp.jsx` contains sign in, create account, password recovery and account plan loading.
- `src/supabase.js` reads the two public connection settings. Follow [Supabase setup](supabase/SETUP.md) to enable accounts and cloud saving.
- `src/PlanningExtras.jsx` contains debt payoff inputs, available fun/buffer money and optional savings education.
- Debt estimates use balance divided by months, starting next month through the chosen month, with the minimum payment as a floor. Interest, fees and future borrowing are excluded. Do not also enter that same payment in the expense list.
- Fun/buffer money is the nonnegative amount remaining after entered expenses, debt payments and suggested goal savings. It is extra room beyond any fun expenses already listed.
- The 20% comparison uses take-home income and is an educational reference, not a savings limit or the course's gross-income savings ratio.
- Account saving is explicit via Save plan; guest saving stays automatic in this browser.

Use a Node version supported by Vite (20.19+ or 22.12+). Run `npm test` for calculation checks and `npm run build` for the production build. A live Supabase project is required to verify email delivery and account isolation end to end.

## Savings tracking and gross income

`src/SavingsTracker.jsx` records a starting balance plus dated deposits and withdrawals for the current single goal. These are self-reported records, not bank transfers or assets held by FlowSpending. Record a deposit only after setting money aside. The balance reduces the remaining goal; it is not deducted again from planned cash flow. Account Save plan includes this history, guest history stays in localStorage, and demo history is temporary. Renaming the goal renames the same goal/history; separate goals are not yet supported.

Savings suggestions now use (goal target − recorded savings) ÷ months remaining, capped by surplus after the chosen fun/buffer preference. The projected duration assumes no returns and a constant future deposit.

`src/IncomeFields.jsx` offers net or gross employment income. Existing saved plans default to net, so they are never unexpectedly taxed. `src/taxes.js` implements an **Ontario-only 2026 annual planning estimate** for full-year residents/employees age 18–64, one regular job, standard credits and CPP/EI participation. Unsupported provinces block the estimate; they never use Ontario as a silent fallback. Use actual net pay for other situations.

The estimate includes federal/provincial brackets, basic personal credits (including the federal phaseout), Canada employment credit, base CPP credits, enhanced CPP deductions, CPP2, EI, Ontario surtax, basic Ontario tax reduction and health premium. It excludes extra deductions/credits, workplace deductions, refundable benefits, self-employment and payroll timing/YTD adjustments. It is not a tax-return calculation. Rates are explicitly fixed to 2026 and must be reviewed before adding another year.

Sources checked September 25, 2026:
- [CRA T4127 January 2026](https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html)
- [CRA July update: Ontario unchanged](https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jul/t4127-jul-payroll-deductions-formulas.html)
- [Ontario payroll tables and health premium](https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4032-payroll-deductions-tables/t4032on-jan/t4032on-january-general-information.html)
- [2026 EI rates](https://www.canada.ca/en/employment-social-development/programs/ei/ei-list/ei-employers/premium-reduction-program/2026-maximum-insurable-earnings.html)

## Actual activity and progress

The Activity tab records dated take-home income and spending with descriptions and categories. Users can edit/remove entries, select a month, and inspect cumulative spending or recorded savings using a day slider. The plan remains separate: logged payments do not automatically change debt balances or expense inputs.

- `src/Activity.jsx`: activity form, month selector, graphs, feedback and history.
- `src/activity.js`: date validation, monthly aggregation and chart series (money summed in cents).
- Savings shown here use the existing `savingsEntries` ledger. Recording via either screen creates one record, not a duplicate.
- Monthly feedback compares logs with the **current** plan; historical budget snapshots and automatic bank imports are not implemented. Missing logs are not assumed to be zero actual spending. No daily pacing forecast is made for uneven bills or paydays.
- Cash change includes savings transfers, while spending excludes them. Annual bills are compared to monthly set-asides with an explicit explanation.
- Activity is stored inside the existing plan JSON: account users click Save plan, guests save locally, demo entries are temporary. No database migration is needed.
