import { estimateTakeHome } from './taxes.js'
export const nonnegative = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0

// Average monthly take-home pay, not an actual paycheque calendar.
export function monthlyAmount(amount, frequency) {
  const multipliers = { weekly: 52 / 12, biweekly: 26 / 12, monthly: 1, yearly: 1 / 12 }
  return nonnegative(amount) * (multipliers[frequency] ?? 1)
}

// App assumption: one deposit each month, starting next month, through the selected month.
export function debtPlan(debt, now = new Date()) {
  const match = /^(\d{4})-(\d{2})$/.exec(debt.payoffMonth || '')
  const months = match && Number(match[2]) >= 1 && Number(match[2]) <= 12
    ? (Number(match[1]) - now.getFullYear()) * 12 + Number(match[2]) - (now.getMonth() + 1) : 0
  const balance = nonnegative(debt.balance)
  const valid = months > 0
  const target = valid ? balance / months : 0
  return { ...debt, months, valid, target, payment: balance > 0 ? Math.max(nonnegative(debt.minimum), target) : 0 }
}

export function calculatePlan(data, now = new Date()) {
  const grossMode = data.incomeType === 'gross'
  const taxEstimate = grossMode ? estimateTakeHome(monthlyAmount(data.income, data.frequency) * 12, data.province) : null
  const incomeReady = !grossMode || taxEstimate !== null
  const income = grossMode ? (taxEstimate?.net ?? 0) / 12 : monthlyAmount(data.income, data.frequency)
  const totals = { fixed: 0, variable: 0, debt: 0, annual: 0 }
  const debts = (data.debts || []).map(debt => debtPlan(debt, now))
  for (const item of data.expenses) {
    if (Object.hasOwn(totals, item.type)) totals[item.type] += monthlyAmount(item.amount, item.type === 'annual' ? 'yearly' : 'monthly')
  }
  totals.debt += debts.reduce((sum, debt) => sum + debt.payment, 0)
  const expenses = Object.values(totals).reduce((sum, amount) => sum + amount, 0)
  const beforeGoal = income - expenses
  const months = nonnegative(data.goalMonths)
  const savedCents = Math.round(nonnegative(data.openingSavings) * 100) + (data.savingsEntries || []).reduce((sum, entry) => sum + Math.round(nonnegative(entry.amount) * 100) * (entry.kind === 'withdrawal' ? -1 : 1), 0)
  const savedAmount = Math.max(0, savedCents / 100)
  const remainingGoal = Math.max(0, nonnegative(data.goalAmount) - savedAmount)
  const goalProgress = nonnegative(data.goalAmount) > 0 ? Math.min(100, savedAmount / nonnegative(data.goalAmount) * 100) : 0
  const targetDeposit = months > 0 ? remainingGoal / months : 0
  const savingsBuffer = nonnegative(data.savingsBuffer)
  const bufferShortfall = Math.max(0, savingsBuffer - Math.max(0, beforeGoal))
  const goalDeposit = Math.min(Math.max(0, beforeGoal - savingsBuffer), targetDeposit)
  const leftOver = beforeGoal - goalDeposit
  return { taxEstimate, incomeReady, savedAmount, remainingGoal, goalProgress, bufferShortfall, income, totals, debts, expenses, beforeGoal, targetDeposit, goalDeposit, leftOver,
    funMoney: Math.max(0, leftOver), savingsBenchmark: income * 0.2,
    savingsPercent: income > 0 ? goalDeposit / income * 100 : null }
}
