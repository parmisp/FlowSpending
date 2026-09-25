// Monthly averages follow the pay-frequency conversions discussed in class.
export function monthlyAmount(amount, frequency) {
  const value = Number(amount) || 0
  const multipliers = { weekly: 52 / 12, biweekly: 26 / 12, monthly: 1, yearly: 1 / 12 }
  return value * (multipliers[frequency] ?? 1)
}

export function calculatePlan(data) {
  const income = monthlyAmount(data.income, data.frequency)
  const totals = { fixed: 0, variable: 0, debt: 0, annual: 0 }
  for (const item of data.expenses) {
    if (item.type in totals) totals[item.type] += monthlyAmount(item.amount, item.type === 'annual' ? 'yearly' : 'monthly')
  }
  const expenses = Object.values(totals).reduce((sum, amount) => sum + amount, 0)
  // From the course notes: money received - money spent = cash surplus/shortfall.
  const beforeGoal = income - expenses
  const months = Number(data.goalMonths) || 0
  const targetDeposit = months > 0 ? (Number(data.goalAmount) || 0) / months : 0
  const goalDeposit = Math.min(Math.max(0, beforeGoal), targetDeposit)
  return { income, totals, expenses, beforeGoal, targetDeposit, goalDeposit, leftOver: beforeGoal - goalDeposit }
}
