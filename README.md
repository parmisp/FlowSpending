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
